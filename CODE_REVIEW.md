# MeetingAI — Bug & Lưu ý Code

> Tài liệu gom các bug, rủi ro bảo mật, và điểm cần lưu ý trong codebase.  
> Cập nhật: 2026-07-15

---

## Mục lục

1. [P0 — Sửa ngay (bug / security)](#p0--sửa-ngay-bug--security)
2. [P1 — Quan trọng](#p1--quan-trọng)
3. [P2 — Cải thiện / tech debt](#p2--cải-thiện--tech-debt)
4. [UI placeholder / chưa implement](#ui-placeholder--chưa-implement)
5. [Theo module](#theo-module)

---

## P0 — Sửa ngay (bug / security)

### SEC-01: JWT secret fallback không khớp giữa REST và Socket.IO

| | |
|---|---|
| **File** | `backend/src/middlewares/auth.js`, `backend/src/socket/gateway.js` |
| **Mức độ** | Critical |

REST dùng fallback `'super_secret_jwt_key_for_meeting_companion'`, Socket.IO dùng `'your-secret-key'`. Nếu thiếu env `JWT_SECRET`, token login qua HTTP sẽ **fail** khi connect WebSocket.

**Fix:** Dùng chung một constant hoặc bắt buộc `JWT_SECRET` khi start server (throw nếu thiếu).

---

### SEC-02: File audio upload public, không cần auth

| | |
|---|---|
| **File** | `backend/src/server.js` (line ~73) |
| **Mức độ** | Critical |

```js
app.use('/uploads', express.static(uploadPath));
```

Ai biết URL (`/uploads/1739xxx-meeting.mp3`) đều tải được ghi âm cuộc họp.

**Fix:** Serve qua route có auth, hoặc signed URL / proxy endpoint.

---

### SEC-03: PDF export mở tab mới không gửi token

| | |
|---|---|
| **File** | `web/src/app/meetings/[id]/page.tsx`, `web/src/lib/api.ts` |
| **Mức độ** | High |

```tsx
<a href={api.getPDFDownloadUrl(meetingId)} target="_blank">
```

Browser không gửi `Authorization: Bearer ...` → request 401 hoặc cần workaround.

**Fix:** `fetch` + blob download với header token, hoặc cookie-based session.

---

### SEC-04: `getWorkspaceDetails` không kiểm tra membership

| | |
|---|---|
| **File** | `backend/src/controllers/workspaceController.js` |
| **Mức độ** | High |

User đã login có thể gọi `GET /api/workspaces/:id` với bất kỳ ID nào → lộ tên, email owner và members.

**Fix:** Kiểm tra `req.user.id` có trong workspace (owner hoặc members) trước khi trả data.

---

### BUG-01: Project chat — pagination response bị parse sai

| | |
|---|---|
| **File** | `backend/src/controllers/projectController.js`, `web/src/app/projects/[id]/page.tsx` |
| **Mức độ** | Critical (runtime) |

Backend trả:

```json
{ "messages": [...], "hasMore": true, "oldestId": "..." }
```

Frontend gán thẳng object vào state:

```ts
const logs = await api.getProjectMessages(projectId);
setMessages(logs); // ❌ phải là logs.messages
```

→ `messages.map()` crash hoặc render sai.

**Fix:**

```ts
const data = await api.getProjectMessages(projectId);
setMessages(data.messages ?? data); // backward compat
```

---

### BUG-02: Mobile thiếu header `X-Workspace-Id`

| | |
|---|---|
| **File** | `mobile/src/lib/api.ts` |
| **Mức độ** | Critical (mobile không dùng được) |

Backend meetings/tasks/chat/projects đều require `workspaceMiddleware`. Mobile chỉ gửi `Authorization`, không gửi workspace header → **400 Workspace ID is required**.

**Fix:** Thêm workspace flow trên mobile (chọn workspace, lưu AsyncStorage, gửi header).

---

### SEC-05: JWT secret mặc định hardcoded

| | |
|---|---|
| **File** | `backend/src/middlewares/auth.js`, `backend/src/controllers/authController.js` |
| **Mức độ** | High (production) |

Fallback secret trong source code → dễ bị forge token nếu deploy quên env.

**Fix:** `if (!process.env.JWT_SECRET) process.exit(1)` khi khởi động.

---

## P1 — Quan trọng

### BUG-03: Socket.IO đã code nhưng web không dùng

| | |
|---|---|
| **File** | `web/src/lib/socket.ts`, `web/src/app/projects/[id]/page.tsx` |
| **Mức độ** | Medium |

- `getSocket()` không được import ở file nào khác.
- Project chat poll API **mỗi 2 giây** thay vì listen `new-message`.

**Hậu quả:** Tốn bandwidth, latency cao, backend load không cần thiết; backend gateway (`send-message` event) bị bỏ qua.

**Fix:** Connect socket sau login, `join-workspace` + `join-channel`, listen `new-message`, bỏ polling.

---

### BUG-04: Upload meeting blocking — dễ timeout

| | |
|---|---|
| **File** | `backend/src/controllers/meetingController.js` |
| **Mức độ** | Medium |

Request chờ Gemini phân tích xong mới response. File lớn (limit 50MB) → client/proxy timeout.

**Fix:** Queue job (Bull/BullMQ), trả 202 + `meetingId` status `processing`, poll hoặc webhook khi xong.

---

### BUG-05: AuthProvider — `loading` không reset sau login/register thành công

| | |
|---|---|
| **File** | `web/src/components/AuthProvider.tsx` |
| **Mức độ** | Medium |

```ts
const login = async (...) => {
  setLoading(true);
  try {
    // ...
    router.push('/dashboard');
  } catch (err) {
    setLoading(false); // chỉ reset khi lỗi
    throw err;
  }
};
```

Login thành công → `loading` vẫn `true` cho đến khi `checkAuth` chạy lại.

**Fix:** `setLoading(false)` trong `finally` hoặc sau redirect.

---

### BUG-06: Active meeting — cleanup stream stale closure

| | |
|---|---|
| **File** | `web/src/app/meetings/active/page.tsx` |
| **Mức độ** | Medium |

```ts
useEffect(() => {
  startMedia();
  return () => {
    if (stream) { // stream luôn null — closure ban đầu
      stream.getTracks().forEach(...)
    }
  };
}, []);
```

Camera/mic có thể **không tắt** khi rời trang.

**Fix:** Lưu stream vào `useRef`, cleanup từ ref.

---

### BUG-07: Live recording — MIME type sai

| | |
|---|---|
| **File** | `web/src/app/meetings/active/page.tsx` |
| **Mức độ** | Medium |

```ts
const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/mp3' });
formData.append('audio', audioBlob, 'live_meeting.mp3');
```

`MediaRecorder` thường output `video/webm` hoặc `audio/webm`, không phải mp3. Gemini có thể reject hoặc phân tích sai.

**Fix:** Dùng `mediaRecorder.mimeType` thực tế, hoặc chỉ record audio track.

---

### SEC-06: CORS REST mở toàn bộ

| | |
|---|---|
| **File** | `backend/src/server.js` |
| **Mức độ** | Medium |

`app.use(cors())` allow all origins, trong khi Socket.IO giới hạn `FRONTEND_URL`.

**Fix:** CORS whitelist giống Socket.IO config.

---

### SEC-07: Invite code 6 ký tự — brute-force được

| | |
|---|---|
| **File** | `backend/src/controllers/workspaceController.js` |
| **Mức độ** | Medium |

~2 tỷ combinations, không rate limit trên `/workspaces/join`.

**Fix:** Rate limit + tăng độ dài code + lock sau N lần thử.

---

### SEC-08: Không validate input đăng ký

| | |
|---|---|
| **File** | `backend/src/controllers/authController.js` |
| **Mức độ** | Medium |

- Không validate email format
- Không yêu cầu độ mạnh password
- Không sanitize

---

### BUG-08: Hardcode URL backend

| | |
|---|---|
| **File** | `web/src/lib/api.ts`, `mobile/src/lib/api.ts` |
| **Mức độ** | Medium |

```ts
// web
return `http://localhost:5001${path}`;

// mobile
const BASE_URL = 'http://10.0.2.2:5001/api';
```

Production / device thật sẽ break.

**Fix:** Env variable (`NEXT_PUBLIC_API_URL`, `EXPO_PUBLIC_API_URL`).

---

### BUG-09: Migration chạy full scan mỗi lần startup

| | |
|---|---|
| **File** | `backend/src/server.js` — `runDataMigration()` |
| **Mức độ** | Medium (scale) |

```js
const users = await User.find(); // load ALL users every restart
```

**Fix:** Chạy một lần (migration script), hoặc flag `migrationVersion` trong DB.

---

## P2 — Cải thiện / tech debt

### ARCH-01: RAG chat không thực sự là RAG

| | |
|---|---|
| **File** | `backend/src/services/gemini.js` — `chatWithMeetingContext` |

Dump **toàn bộ transcript** mọi meeting vào prompt. Nhiều cuộc họp dài → vượt context window, tốn token, chậm.

**Fix:** Embedding + vector search (Pinecone, MongoDB Atlas Vector, pgvector).

---

### ARCH-02: Redis `KEYS` pattern — blocking

| | |
|---|---|
| **File** | `backend/src/utils/cache.js` — `delPattern()` |

`redis.keys(pattern)` block Redis trên dataset lớn.

**Fix:** Dùng `SCAN` iterator.

---

### ARCH-03: Phân quyền không đồng nhất

| Hành động | Guest | Manager (owner) |
|-----------|-------|-----------------|
| Xóa meeting | ❌ (chỉ organizer/manager) | ✅ |
| Xóa task | ✅ | ✅ |
| Upload meeting | ✅ | ✅ |
| Tạo channel | ❌ (chỉ owner) | ✅ (owner only, không phải member role manager) |
| Chat RAG | ✅ | ✅ |

Member có `role: 'manager'` trong schema nhưng logic chỉ check `workspace.owner`.

---

### ARCH-04: `assignedTo` là string tự do

| | |
|---|---|
| **File** | `backend/src/models/Task.js` |

Không link `User` ObjectId → không validate assignee, không filter task theo user thật.

---

### ARCH-05: Thiếu DB indexes

Đã có index cho `ProjectMessage`, `Project`, `Workspace.members`. **Thiếu:**

- `Meeting`: `{ workspace: 1, date: -1 }`
- `Task`: `{ workspace: 1, status: 1 }`
- `ChatHistory`: `{ workspace: 1, createdAt: -1 }`

---

### ARCH-06: Error message leak ra client

| | |
|---|---|
| **File** | Hầu hết controllers |

```js
res.status(500).json({ error: error.message });
```

Có thể lộ stack trace / internal details từ MongoDB, Gemini API.

**Fix:** Generic message cho client, log chi tiết server-side.

---

### ARCH-07: Không có test

Không thấy unit test / integration test cho auth, workspace middleware, gemini mock, pagination.

---

### UX-01: `window.location.reload()` khi đổi workspace

| | |
|---|---|
| **File** | `web/src/components/DashboardLayout.tsx` |

Mất toàn bộ client state không cần thiết. Nên dùng React state / refetch context.

---

### UX-02: Dashboard chart là mock data

| | |
|---|---|
| **File** | `web/src/app/dashboard/page.tsx` |

6/7 điểm chart hardcoded; chỉ ngày cuối dùng `totalMeetings` / `totalTasks` thật.

---

### TYPE-01: Nhiều `any` trên frontend

| | |
|---|---|
| **File** | `web/src/lib/api.ts`, `DashboardLayout.tsx`, `projects/[id]/page.tsx` |

Không có shared types giữa backend ↔ frontend.

---

## UI placeholder / chưa implement

Các phần **có UI nhưng không có logic thật** — cần label rõ hoặc implement:

| Vị trí | Mô tả |
|--------|-------|
| `web/src/app/page.tsx` | Nút social login (Globe, Cpu, GitBranch) — decorative |
| `web/src/components/DashboardLayout.tsx` | Search sidebar → `alert('sẽ ra mắt sớm')` |
| `web/src/app/projects/[id]/page.tsx` | Markdown toolbar, emoji reaction, reply — UI only |
| `web/src/app/projects/[id]/page.tsx` | Search trong channel — `disabled` |
| `web/src/app/chat/page.tsx` | Nút đính kèm file → alert |
| `web/src/app/meetings/[id]/page.tsx` | Webcam participants hardcoded (Angel, Corey, Julia...) |
| `web/src/app/meetings/[id]/page.tsx` | Fake chat seed ("hello (am)", Ruben Dias, Catherine) |
| `web/src/app/meetings/[id]/page.tsx` | Play button simulate caption, không phát `audioUrl` thật |
| `web/src/app/meetings/[id]/page.tsx` | Pending join request (Admit/Deny) → alert |
| `web/src/app/meetings/[id]/page.tsx` | Link `virtufit.co/join/...` — fake domain |
| `web/src/app/meetings/active/page.tsx` | Mock participants list (Allan, Julia, Corey) |
| `web/src/app/meetings/active/page.tsx` | "Huddles" — chỉ ghi local webcam, không multi-user |
| `mobile/src/app/record.tsx` | Fallback mock URI khi mic fail trên emulator |

---

## Theo module

### Backend (`backend/src/`)

| ID | File | Vấn đề |
|----|------|--------|
| SEC-01 | `middlewares/auth.js`, `socket/gateway.js` | JWT secret mismatch |
| SEC-02 | `server.js` | Public static uploads |
| SEC-05 | `auth.js`, `authController.js` | Hardcoded JWT fallback |
| SEC-06 | `server.js` | CORS open |
| SEC-04 | `workspaceController.js` | Workspace details no authz |
| SEC-07 | `workspaceController.js` | Weak invite code |
| SEC-08 | `authController.js` | No input validation |
| BUG-04 | `meetingController.js` | Sync AI processing |
| BUG-09 | `server.js` | Migration on every boot |
| ARCH-01 | `services/gemini.js` | Fake RAG (full dump) |
| ARCH-02 | `utils/cache.js` | Redis KEYS |
| ARCH-03 | Controllers | Inconsistent RBAC |
| ARCH-04 | `models/Task.js` | assignedTo string |
| ARCH-05 | Models | Missing indexes |
| ARCH-06 | Controllers | Error leak |

### Web (`web/src/`)

| ID | File | Vấn đề |
|----|------|--------|
| BUG-01 | `projects/[id]/page.tsx` | Pagination parse |
| BUG-03 | `lib/socket.ts`, `projects/[id]/page.tsx` | Socket unused, polling 2s |
| BUG-05 | `AuthProvider.tsx` | loading stuck |
| BUG-06 | `meetings/active/page.tsx` | Stream cleanup |
| BUG-07 | `meetings/active/page.tsx` | Wrong MIME |
| SEC-03 | `meetings/[id]/page.tsx` | PDF no auth |
| BUG-08 | `lib/api.ts` | Hardcode localhost |
| UX-01 | `DashboardLayout.tsx` | Full page reload |
| UX-02 | `dashboard/page.tsx` | Mock chart |

### Mobile (`mobile/src/`)

| ID | File | Vấn đề |
|----|------|--------|
| BUG-02 | `lib/api.ts` | No workspace header |
| BUG-08 | `lib/api.ts` | Hardcode 10.0.2.2 |
| — | `context/AuthContext.tsx` | Chỉ lưu token, không user/workspace |
| — | Toàn app | Chưa sync kiến trúc workspace mới |

---

## Checklist fix nhanh

```
[ ] SEC-01  Thống nhất JWT_SECRET
[ ] SEC-02  Bảo vệ /uploads
[ ] SEC-03  PDF download với token
[ ] SEC-04  Authz getWorkspaceDetails
[ ] BUG-01  Fix setMessages(logs.messages)
[ ] BUG-02  Mobile workspace header
[ ] BUG-03  Wire Socket.IO, bỏ polling
[ ] BUG-05  AuthProvider loading reset
[ ] BUG-06  Active meeting stream cleanup
[ ] BUG-08  Env-based API URLs
```

---

## Ghi chú đánh giá tổng thể

| Tiêu chí | Điểm (1–10) |
|----------|-------------|
| Kiến trúc | 7 |
| Bảo mật | 4 |
| Code quality | 6 |
| UI/UX | 8 |
| Hoàn thiện tính năng | 5 |
| Production-ready | 3 |

**Kết luận:** MVP/demo tốt về UI và flow chính (upload → AI → kanban → chat). Chưa sẵn sàng production do lỗ hổng bảo mật, bug pagination chat, Socket.IO chưa dùng, mobile chưa có workspace.

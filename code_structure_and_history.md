# CẤU TRÚC VÀ LỊCH SỬ THAY ĐỔI DỰ ÁN (PROJECT STRUCTURE & HISTORY)

> [!IMPORTANT]
> **LƯU Ý QUAN TRỌNG: Luôn tìm đọc file này trước khi làm bất kỳ việc gì và luôn cập nhật nó sau khi hoàn thành.**

## 📂 Các File Quan Trọng ở Frontend (`/web`)
* **[DashboardLayout.tsx](file:///c:/Users/NHU%20HUU/Downloads/meetingAI/web/src/components/DashboardLayout.tsx)**: Layout khung sườn chính — click thành viên → navigate `/dm/[userId]`, unread DM badge.
* **[page.tsx (Kênh Chat)](file:///c:/Users/NHU%20HUU/Downloads/meetingAI/web/src/app/projects/%5Bid%5D/page.tsx)**: Khung chat kênh chính, Thread Sidebar, Text-to-Speech (AI), Emoji & GIF.
* **[page.tsx (DM)](file:///c:/Users/NHU%20HUU/Downloads/meetingAI/web/src/app/dm/%5BuserId%5D/page.tsx)**: **[NEW]** Trang chat riêng 1-1 với route `/dm/[userId]`, iMessage-style bubbles, real-time socket.
* **[AuthProvider.tsx](file:///c:/Users/NHU%20HUU/Downloads/meetingAI/web/src/components/AuthProvider.tsx)**: Quản lý Authentication và thông tin Workspace.
* **[api.ts](file:///c:/Users/NHU%20HUU/Downloads/meetingAI/web/src/lib/api.ts)**: Client API wrappers — bao gồm `getDmConversations`, `getDmMessages`, `sendDm`.

## 📂 Các File Quan Trọng ở Backend (`/backend`)
* **[server.js](file:///c:/Users/NHU%20HUU/Downloads/meetingAI/backend/src/server.js)**: Khởi chạy Express & Socket.IO. Mount `/api/dm` route.
* **[User.js](file:///c:/Users/NHU%20HUU/Downloads/meetingAI/backend/src/models/User.js)**: Mongoose Schema User (`statusText`, `statusEmoji`, `isAway`).
* **[DirectMessage.js](file:///c:/Users/NHU%20HUU/Downloads/meetingAI/backend/src/models/DirectMessage.js)**: **[NEW]** Model DM 1-1 (`conversationId`, `sender`, `receiver`, `workspaceId`, `message`, `read`).
* **[dmController.js](file:///c:/Users/NHU%20HUU/Downloads/meetingAI/backend/src/controllers/dmController.js)**: **[NEW]** `getConversations`, `getMessages`, `sendMessage` + emit `dm-message` socket.
* **[dmRoutes.js](file:///c:/Users/NHU%20HUU/Downloads/meetingAI/backend/src/routes/dmRoutes.js)**: **[NEW]** Routes `/api/dm/conversations`, `/api/dm/:otherUserId`.
* **[authController.js](file:///c:/Users/NHU%20HUU/Downloads/meetingAI/backend/src/controllers/authController.js)**: API cập nhật hồ sơ + socket `user-status-updated`.
* **[gateway.js](file:///c:/Users/NHU%20HUU/Downloads/meetingAI/backend/src/socket/gateway.js)**: Socket gateway — `user:{userId}` room dùng để nhận DM.

## 🕒 Lịch sử nâng cấp gần đây
1. **Slack-style Profile Menu**: Dropdown nổi trên avatar góc trái dưới.
2. **Right Side Drawer**: Chuyển các Modal sang kiểu trượt phải.
3. **Custom Status Overlays**: Emoji status ở góc trên Avatar trong Sidebar members — dùng `user` context cho bản thân để update ngay lập tức.
4. **Fix Infinite Rendering**: Đổi dependency `activeWorkspace` thành `activeWorkspace?._id`.
5. **Fix Status Persistence**: Backend không tự restart → status không lưu. Đã fix bằng cách restart lại server thủ công sau khi sửa code.
6. **Direct Messages (DM)**: Click vào thành viên trong sidebar → slide-in DM panel bên phải, gửi/nhận real-time qua socket `dm-message`, unread badge trên tên thành viên.

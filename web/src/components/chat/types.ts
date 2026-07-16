// Shared types for channel chat — imported by page.tsx, ChatMessage, ThreadPanel, etc.

export interface ProjectMessage {
  _id: string;
  sender: string;
  senderName: string;
  message: string;
  createdAt: string;
  isEdited?: boolean;
  editedAt?: string;
  replyCount?: number;
  parentId?: string | null;
  reactions?: Array<{ emoji: string; users: string[] }>;
  attachments?: Array<{ url: string; fileType: 'image' | 'video' | 'file'; name: string }>;
  isPinned?: boolean;
  pinnedAt?: string;
}

export interface MemberStatus {
  emoji: string;
  text: string;
}

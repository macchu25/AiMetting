'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/components/DashboardLayout';
import { api } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import { getSocket } from '@/lib/socket';

import { 
  Hash, 
  Users, 
  MagnifyingGlass, 
  X, 
  GearSix, 
  Lock, 
  Globe, 
  PushPin, 
  Paperclip
} from '@phosphor-icons/react';

// Subcomponents
import { ProjectMessage } from '@/components/chat/types';
import { ChatMessage } from '@/components/chat/ChatMessage';
import { ChatInput } from '@/components/chat/ChatInput';
import { ThreadPanel } from '@/components/chat/ThreadPanel';
import { PinnedPanel } from '@/components/chat/PinnedPanel';
import { ChannelSettings } from '@/components/chat/ChannelSettings';
import { getAvatarGradient } from '@/components/shared/AvatarWithStatus';

export default function PremiumSlackChat() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const { user, activeWorkspace } = useAuth();

  // Chat states
  const [project, setProject] = useState<any>(null);
  const [messages, setMessages] = useState<ProjectMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [isConnected, setIsConnected] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [oldestId, setOldestId] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  // Members Custom Status mapping
  const [membersStatus, setMembersStatus] = useState<Record<string, { emoji: string, text: string }>>({});

  useEffect(() => {
    if (activeWorkspace?.members) {
      const initialMap: Record<string, { emoji: string, text: string }> = {};
      activeWorkspace.members.forEach((m: any) => {
        if (!m) return;
        if (m.user && typeof m.user === 'object') {
          const id = m.user._id || m.user.id || m.user;
          initialMap[id] = { emoji: m.user.statusEmoji || '', text: m.user.statusText || '' };
        } else if (typeof m === 'object') {
          const id = m._id || m.id;
          if (id) {
            initialMap[id] = { emoji: m.statusEmoji || '', text: m.statusText || '' };
          }
        }
      });
      setMembersStatus(initialMap);
    }
  }, [activeWorkspace?._id]);

  // Thread states
  const [activeThreadParent, setActiveThreadParent] = useState<ProjectMessage | null>(null);
  const [threadReplies, setThreadReplies] = useState<ProjectMessage[]>([]);
  const [threadInput, setThreadInput] = useState('');
  const [threadSending, setThreadSending] = useState(false);
  const threadEditorRef = useRef<HTMLDivElement>(null);
  const threadFileInputRef = useRef<HTMLInputElement>(null);
  const [threadSelectedFiles, setThreadSelectedFiles] = useState<any[]>([]);
  const [threadActiveFormats, setThreadActiveFormats] = useState({
    bold: false,
    italic: false,
    code: false
  });

  // File Upload states
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<any[]>([]); // { file: File, preview: string, uploading: boolean, uploadedUrl?: string, fileType: 'image'|'video'|'file', name: string }[]
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    list: false,
    code: false
  });
  // GearSix modal states
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'general' | 'members'>('general');
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPrivate, setEditPrivate] = useState(false);
  const [editMembers, setEditMembers] = useState<string[]>([]);
  const [workspaceMembers, setWorkspaceMembers] = useState<any[]>([]);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [settingsSuccess, setSettingsSuccess] = useState('');

  // Hover states for reactions
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);
  const [emojiPickerForMessage, setEmojiPickerForMessage] = useState<string | null>(null);

  // Pin states
  const [pinnedMessages, setPinnedMessages] = useState<ProjectMessage[]>([]);
  const [showPinnedPanel, setShowPinnedPanel] = useState(false);
  const [pinningMessageId, setPinningMessageId] = useState<string | null>(null);

  // Emoji / Sticker Picker states
  const [pickerTab, setPickerTab] = useState<'emojis' | 'stickers'>('emojis');
  const [emojiCategory, setEmojiCategory] = useState('Smileys');

  // @Mention states
  const [mentionQuery, setMentionQuery] = useState('');
  const [showMentionPopup, setShowMentionPopup] = useState(false);
  const [mentionSelectedIndex, setMentionSelectedIndex] = useState(0);

  // Generate mention suggestions list dynamically (members + @all option)
  const getMentionSuggestions = () => {
    const rawSuggestions = [
      { id: 'all', name: 'all (Cả kênh)' },
      ...workspaceMembers
    ];
    return rawSuggestions.filter(m =>
      m.name?.toLowerCase().includes(mentionQuery.toLowerCase()) && m.id !== user?.id
    ).slice(0, 6);
  };

  const mentionSuggestions = getMentionSuggestions();

  // Search local channel messages state
  const [messageSearchQuery, setMessageSearchQuery] = useState('');

  // Edit / Delete states
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [deletingMessageId, setDeletingMessageId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isInitialLoad = useRef(true);

  // Check if current user is workspace owner
  const isOwner = activeWorkspace && (
    (activeWorkspace.owner?._id === user?.id) || (activeWorkspace.owner === user?.id)
  );

  // Load project details
  const loadProjectDetails = async () => {
    if (!activeWorkspace || !projectId) return;
    try {
      const projectsList = await api.getProjects();
      const currentProj = projectsList.find((p: any) => p._id === projectId);
      if (!currentProj) {
        setError('Kênh không tồn tại.');
        setLoading(false);
        return;
      }
      setProject(currentProj);
    } catch (err) {
      console.error(err);
      setError('Lỗi khi tải thông tin kênh.');
    }
  };

  // Load project messages
  const loadMessages = async (silent = false) => {
    if (!projectId) return;
    try {
      const res = await api.getProjectMessages(projectId);
      const msgs = Array.isArray(res) ? res : (res.messages || []);
      const more = Array.isArray(res) ? false : !!res.hasMore;
      const oldest = Array.isArray(res) ? (res[0]?._id || null) : (res.oldestId || null);

      setMessages(msgs);
      setHasMore(more);
      setOldestId(oldest);
      setError('');
      if (silent) setIsConnected(true);
    } catch (err: any) {
      if (silent) {
        setIsConnected(false);
        return;
      }
      console.error(err);
      setError('Lỗi khi tải lịch sử kênh.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Load more messages on scroll
  const loadMoreMessages = async () => {
    if (loadingMore || !hasMore || !oldestId || !projectId) return;
    try {
      setLoadingMore(true);
      const res = await api.getProjectMessages(projectId, oldestId);
      const msgs = Array.isArray(res) ? res : (res.messages || []);
      const more = Array.isArray(res) ? false : !!res.hasMore;
      const oldest = Array.isArray(res) ? (res[0]?._id || null) : (res.oldestId || null);

      setMessages(prev => [...msgs, ...prev]);
      setHasMore(more);
      setOldestId(oldest);
    } catch (err) {
      console.error('Lỗi khi tải thêm tin nhắn:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  const loadThreadReplies = async (messageId: string) => {
    try {
      const replies = await api.getThreadReplies(projectId, messageId);
      setThreadReplies(replies);
    } catch (err) {
      console.error('Lỗi khi tải phản hồi:', err);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const editor = threadEditorRef.current;
    const messageText = editor ? editor.innerHTML : '';
    const textOnly = editor ? (editor.textContent || '').trim() : '';
    const currentFiles = [...threadSelectedFiles];

    if (!textOnly && messageText.replace(/<[^>]*>/g, '').trim() === '' && currentFiles.length === 0) return;
    if (threadSending || !projectId || !activeThreadParent) return;

    if (editor) editor.innerHTML = '';
    setThreadInput('');
    setThreadSelectedFiles([]);
    setThreadSending(true);

    const attachmentPayload = currentFiles
      .filter(f => !f.uploading && f.uploadedUrl)
      .map(f => ({
        url: f.uploadedUrl,
        fileType: f.fileType,
        name: f.name
      }));

    const tempReply: ProjectMessage = {
      _id: 'temp-reply-' + Date.now(),
      sender: user?.id || '',
      senderName: user?.name || 'Bạn',
      message: messageText,
      attachments: attachmentPayload,
      createdAt: new Date().toISOString()
    };
    setThreadReplies(prev => [...prev, tempReply]);

    try {
      const res = await api.sendProjectMessage(
        projectId,
        messageText,
        activeThreadParent._id,
        attachmentPayload
      );
      setThreadReplies(prev => prev.map(msg => msg._id.startsWith('temp-reply-') ? res : msg));
      setMessages(prev => prev.map(m => m._id === activeThreadParent._id ? { ...m, replyCount: (m.replyCount || 0) + 1 } : m));
    } catch (err) {
      console.error(err);
      setThreadReplies(prev => prev.filter(msg => !msg._id.startsWith('temp-reply-')));
    } finally {
      setThreadSending(false);
    }
  };

  const handleToggleReaction = async (messageId: string, emoji: string) => {
    if (!projectId) return;
    try {
      setMessages(prev => prev.map(m => {
        if (m._id !== messageId) return m;
        const currentReactions = m.reactions || [];
        let reaction = currentReactions.find(r => r.emoji === emoji);
        let updatedReactions;
        if (reaction) {
          const hasUser = reaction.users.includes(user?.id || '');
          if (hasUser) {
            const users = reaction.users.filter(u => u !== (user?.id || ''));
            if (users.length === 0) {
              updatedReactions = currentReactions.filter(r => r.emoji !== emoji);
            } else {
              updatedReactions = currentReactions.map(r => r.emoji === emoji ? { ...r, users } : r);
            }
          } else {
            const users = [...reaction.users, user?.id || ''];
            updatedReactions = currentReactions.map(r => r.emoji === emoji ? { ...r, users } : r);
          }
        } else {
          updatedReactions = [...currentReactions, { emoji, users: [user?.id || ''] }];
        }
        return { ...m, reactions: updatedReactions };
      }));

      if (activeThreadParent && activeThreadParent._id === messageId) {
        setActiveThreadParent(prev => {
          if (!prev) return null;
          const currentReactions = prev.reactions || [];
          let reaction = currentReactions.find(r => r.emoji === emoji);
          let updatedReactions;
          if (reaction) {
            const hasUser = reaction.users.includes(user?.id || '');
            if (hasUser) {
              const users = reaction.users.filter(u => u !== (user?.id || ''));
              if (users.length === 0) {
                updatedReactions = currentReactions.filter(r => r.emoji !== emoji);
              } else {
                updatedReactions = currentReactions.map(r => r.emoji === emoji ? { ...r, users } : r);
              }
            } else {
              const users = [...reaction.users, user?.id || ''];
              updatedReactions = currentReactions.map(r => r.emoji === emoji ? { ...r, users } : r);
            }
          } else {
            updatedReactions = [...currentReactions, { emoji, users: [user?.id || ''] }];
          }
          return { ...prev, reactions: updatedReactions };
        });
      }

      setThreadReplies(prev => prev.map(m => {
        if (m._id !== messageId) return m;
        const currentReactions = m.reactions || [];
        let reaction = currentReactions.find(r => r.emoji === emoji);
        let updatedReactions;
        if (reaction) {
          const hasUser = reaction.users.includes(user?.id || '');
          if (hasUser) {
            const users = reaction.users.filter(u => u !== (user?.id || ''));
            if (users.length === 0) {
              updatedReactions = currentReactions.filter(r => r.emoji !== emoji);
            } else {
              updatedReactions = currentReactions.map(r => r.emoji === emoji ? { ...r, users } : r);
            }
          } else {
            const users = [...reaction.users, user?.id || ''];
            updatedReactions = currentReactions.map(r => r.emoji === emoji ? { ...r, users } : r);
          }
        } else {
          updatedReactions = [...currentReactions, { emoji, users: [user?.id || ''] }];
        }
        return { ...m, reactions: updatedReactions };
      }));

      await api.toggleMessageReaction(projectId, messageId, emoji);
    } catch (err) {
      console.error('Lỗi khi thả cảm xúc:', err);
    }
  };

  const handleEditMessage = async (messageId: string) => {
    if (!editingText.trim() || !projectId) return;
    try {
      setMessages(prev => prev.map(m => m._id === messageId ? { ...m, message: editingText.trim(), isEdited: true } : m));
      setThreadReplies(prev => prev.map(r => r._id === messageId ? { ...r, message: editingText.trim(), isEdited: true } : r));
      setEditingMessageId(null);
      setEditingText('');
      await api.editMessage(projectId, messageId, editingText.trim());
    } catch (err) {
      console.error('Lỗi khi chỉnh sửa tin nhắn:', err);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!projectId) return;
    setDeletingMessageId(messageId);
    try {
      await api.deleteMessage(projectId, messageId);
      setMessages(prev => prev.filter(m => m._id !== messageId));
      if (activeThreadParent?._id === messageId) {
        setActiveThreadParent(null);
        setThreadReplies([]);
      }
    } catch (err) {
      console.error('Lỗi khi xóa tin nhắn:', err);
    } finally {
      setDeletingMessageId(null);
    }
  };

  const loadPinnedMessages = async () => {
    if (!projectId) return;
    try {
      const pinned = await api.getPinnedMessages(projectId);
      setPinnedMessages(pinned);
    } catch (err) {
      console.error('Lỗi khi tải tin nhắn đã ghim:', err);
    }
  };

  const handlePinMessage = async (messageId: string) => {
    if (!projectId) return;
    setPinningMessageId(messageId);
    try {
      const result = await api.pinMessage(projectId, messageId);
      setMessages(prev => prev.map(m => 
        m._id === messageId ? { ...m, isPinned: result.isPinned } : m
      ));
      await loadPinnedMessages();
    } catch (err) {
      console.error('Lỗi khi ghim tin nhắn:', err);
    } finally {
      setPinningMessageId(null);
    }
  };

  const insertMention = (targetUser: any) => {
    const editor = editorRef.current;
    if (!editor) return;

    editor.focus();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    const textNode = range.startContainer;
    const offset = range.startOffset;
    const text = textNode.textContent || '';
    
    const atIndex = text.lastIndexOf('@', offset - 1);
    if (atIndex !== -1) {
      range.setStart(textNode, atIndex);
    }

    range.deleteContents();

    const mentionSpan = document.createElement('span');
    mentionSpan.className = 'mention-badge bg-[#a855f7]/20 text-[#c084fc] px-1.5 py-0.5 rounded font-bold mx-0.5 inline-block select-all';
    mentionSpan.setAttribute('data-user-id', targetUser.id);
    mentionSpan.textContent = `@${targetUser.name}`;
    
    range.insertNode(mentionSpan);

    const spaceNode = document.createTextNode('\u00A0');
    range.setStartAfter(mentionSpan);
    range.insertNode(spaceNode);
    
    range.setStartAfter(spaceNode);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);

    setInput(editor.innerHTML);
    setShowMentionPopup(false);
    setMentionQuery('');
  };

  const executeThreadFormatCommand = (command: string) => {
    const editor = threadEditorRef.current;
    if (!editor) return;

    editor.focus();

    if (command === 'bold') {
      document.execCommand('bold', false);
    } else if (command === 'italic') {
      document.execCommand('italic', false);
    } else if (command === 'code') {
      const selection = window.getSelection();
      if (selection && selection.toString()) {
        const range = selection.getRangeAt(0);
        const codeElement = document.createElement('code');
        codeElement.className = 'px-1.5 py-0.5 rounded bg-black/40 text-purple-300 font-mono text-[11px] border border-white/5';
        codeElement.textContent = selection.toString();
        range.deleteContents();
        range.insertNode(codeElement);
      } else {
        document.execCommand('insertHTML', false, '<code>&nbsp;</code>');
      }
    }

    const html = editor.innerHTML;
    setThreadInput(html);
    checkThreadActiveFormats();
  };

  const checkThreadActiveFormats = () => {
    const isBold = document.queryCommandState('bold');
    const isItalic = document.queryCommandState('italic');
    
    let isCode = false;
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      let parent = selection.getRangeAt(0).startContainer.parentElement;
      while (parent && parent !== threadEditorRef.current) {
        if (parent.tagName === 'CODE') {
          isCode = true;
          break;
        }
        parent = parent.parentElement;
      }
    }

    setThreadActiveFormats({
      bold: isBold,
      italic: isItalic,
      code: isCode
    });
  };

  const handleThreadFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !projectId) return;

    const newFiles = Array.from(files).map(file => {
      const fileType = file.type.startsWith('image/') 
        ? 'image' 
        : file.type.startsWith('video/') 
          ? 'video' 
          : 'file';

      const preview = fileType === 'image' ? URL.createObjectURL(file) : '';

      return {
        file,
        preview,
        uploading: true,
        fileType,
        name: file.name
      };
    });

    setThreadSelectedFiles(prev => [...prev, ...newFiles]);

    if (threadFileInputRef.current) threadFileInputRef.current.value = '';

    for (const fileObj of newFiles) {
      try {
        const res = await api.uploadChatAttachment(projectId, fileObj.file);
        setThreadSelectedFiles(prev => prev.map(f => f.file === fileObj.file ? { 
          ...f, 
          uploading: false, 
          uploadedUrl: res.url 
        } : f));
      } catch (err) {
        console.error('Lỗi khi tải tệp Thread lên:', err);
        setThreadSelectedFiles(prev => prev.filter(f => f.file !== fileObj.file));
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !projectId) return;

    const newFiles = Array.from(files).map(file => {
      const fileType = file.type.startsWith('image/') 
        ? 'image' 
        : file.type.startsWith('video/') 
          ? 'video' 
          : 'file';

      const preview = fileType === 'image' ? URL.createObjectURL(file) : '';

      return {
        file,
        preview,
        uploading: true,
        fileType,
        name: file.name
      };
    });

    setSelectedFiles(prev => [...prev, ...newFiles]);

    if (fileInputRef.current) fileInputRef.current.value = '';

    for (const fileObj of newFiles) {
      try {
        const res = await api.uploadChatAttachment(projectId, fileObj.file);
        setSelectedFiles(prev => prev.map(f => f.file === fileObj.file ? { 
          ...f, 
          uploading: false, 
          uploadedUrl: res.url 
        } : f));
      } catch (err) {
        console.error('Lỗi khi tải tệp lên:', err);
        setSelectedFiles(prev => prev.filter(f => f.file !== fileObj.file));
      }
    }
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles(prev => {
      const fileObj = prev[index];
      if (fileObj.preview) URL.revokeObjectURL(fileObj.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const checkActiveFormats = () => {
    const isBold = document.queryCommandState('bold');
    const isItalic = document.queryCommandState('italic');
    const isList = document.queryCommandState('insertUnorderedList');
    
    let isCode = false;
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      let node: Node | null = selection.getRangeAt(0).startContainer;
      while (node && node !== editorRef.current) {
        if (node.nodeName === 'CODE' || node.nodeName === 'PRE') {
          isCode = true;
          break;
        }
        node = node.parentNode;
      }
    }

    setActiveFormats({
      bold: isBold,
      italic: isItalic,
      list: isList,
      code: isCode
    });
  };

  const executeFormatCommand = (command: string) => {
    const editor = editorRef.current;
    if (!editor) return;

    editor.focus();

    if (command === 'bold') {
      document.execCommand('bold', false);
    } else if (command === 'italic') {
      document.execCommand('italic', false);
    } else if (command === 'link') {
      const url = prompt('Nhập địa chỉ liên kết (URL):', 'https://');
      if (url) {
        document.execCommand('createLink', false, url);
      }
    } else if (command === 'list') {
      document.execCommand('insertUnorderedList', false);
    } else if (command === 'code') {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0 && selection.toString()) {
        const range = selection.getRangeAt(0);
        const codeElement = document.createElement('code');
        codeElement.textContent = selection.toString();
        range.deleteContents();
        range.insertNode(codeElement);
      } else {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          const codeElement = document.createElement('code');
          codeElement.textContent = 'đoạn mã';
          range.insertNode(codeElement);
        }
      }
    }

    setInput(editor.innerHTML);
    checkActiveFormats();
  };

  const EMOJI_CATEGORIES = [
    { name: 'Smileys', list: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🥸', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🫣', '🤭', '🫢', '🫡', '🤫', '🫠'] },
    { name: 'Gestures', list: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '💪', '🦾'] },
    { name: 'Hearts', list: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❤️‍🔥', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟'] },
    { name: 'Animals', list: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐽', '🐸', '🐵', '🙈', '🙉', '🙊', '🐒', '🐔', '🐧', '🐦', '🐤', '🐣', '🐥', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🦄', '🐝', '🐛', '🦋', '🐙', '🦑', '🦞', '🦀', '🐬', '🐳', '🐋', '🦈'] },
    { name: 'Food', list: ['🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🍆', '🥑', '🥦', '🌽', '🥕', '🥔', '🥖', '🧀', '🍳', '🥞', '🥓', '🍔', '🍟', '🍕', '🥪', '🌮', '🌯', '🥗', '🍿'] }
  ];

  const STICKERS = [
    { name: 'Cat Jump', url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExOHp1eXRndzRpNWpnc2p1aW1xY2N4dnV3b3pxdXZsNWU4NHJhdnV1MSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/jpbnoe3UIa8TU8wT3B/giphy.gif' },
    { name: 'Shiba Wave', url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExM3YwZzRpZjNydXdtOHpnazQ4Y3J3YnpsMHV0YWk0N3ptZnh1cnFudSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/5n067EUZwH8cvtRfGz/giphy.gif' },
    { name: 'Pusheen Cake', url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNXN6NDR1ZzN3YWgyZWF6ZThreTNqdmt5bW4xbHk1eWhreTZ0dm9naCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/v8CTyL4t1iTq8/giphy.gif' },
    { name: 'Cat Sleep', url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExbzhxNXpqNmpxM3p1b3VobzRwbDRlY25jMG9sNmc3bnUxbXRkZW1zZCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/33OrjzUFwkwEg/giphy.gif' },
    { name: 'Celebration', url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExdnQyNmNndW9ndXB2MGk5YjB6b2F1N3I2bjhsaWpyZXlyYnhwYm5rdiZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/26tPplGWjN0x9J95y/giphy.gif' },
    { name: 'Bear Dance', url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExd2J2czY2a3R1NGpyNDZtM3NqM2d1OHltZHlxaHFndnd4YmpxbWppNSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/13CoXDiaCcC2qc/giphy.gif' },
    { name: 'Happy Shiba', url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExM3FkbDZmaGs0MTR0OHIxdW1ibzdrZmtnMHhtbnNuazgyOHdldnFmYSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/A54v5xUpukKx2QhIcw/giphy.gif' },
    { name: 'Dancing Cat', url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExdTB1NnF2cTI0ZnRsaXQ2bnIxbjB2YWp6ZXZsczAwNm4xbzdkcnhxZSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/GeimqsH0TLDt4tScGw/giphy.gif' },
    { name: 'Heart Cat', url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExY3o3ZGN3cDRnODV3ZWc2YWx4cXZ6cGdyYzg2OHptZDV1OXVrcnBjaSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/l0GFU1EwRVoG8XQ9W/giphy.gif' },
    { name: 'Kute Rabbit', url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNmYyM3h0Y3J1cHpqczB2cTYwOGZqOWlzbnlqbXBnd29iMW5vd2J6dCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/l1J9t9L7D7EwRpx0Q/giphy.gif' },
    { name: 'Popcorn Bear', url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExYzgxZ3p3NHI1ZXkwa3M1aGF1MnZ3ZXBnNmxodHdyYnd1dmw4ZnVraSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/A9mJd8D9M2B68/giphy.gif' },
    { name: 'Party Parrot', url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExaG9yY3F6NHpyMW1zY2Y0dHA4ZXRvNGN0OWc2ZHBsNnUzYm55bmlmMCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/l3q2zVr6cu95nF6O4/giphy.gif' }
  ];

  const POPULAR_EMOJIS = ['👍', '❤️', '🔥', '😂', '😮', '😢', '🙏', '👏', '🎉', '🚀', '👀', '✨', '💯', '✅', '❌'];

  const handleEmojiSelect = (emoji: string) => {
    const editor = editorRef.current;
    if (!editor) return;

    editor.focus();
    
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const textNode = document.createTextNode(emoji);
      range.insertNode(textNode);
      range.setStartAfter(textNode);
      range.setEndAfter(textNode);
      selection.removeAllRanges();
      selection.addRange(range);
    } else {
      editor.innerHTML += emoji;
    }

    setInput(editor.innerHTML);
    setShowEmojiPicker(false);
  };

  const loadWorkspaceMembers = async () => {
    if (!activeWorkspace?._id) return;
    try {
      const details = await api.getWorkspaceDetails(activeWorkspace._id);
      const members = (details.members || []).map((m: any) => ({
        id: m.user?._id || m.user,
        name: m.user?.name || 'Unknown',
        email: m.user?.email || '',
        role: m.role
      })).filter((m: any) => m.id !== user?.id);
      setWorkspaceMembers(members);
    } catch (err) {
      console.error('Lỗi khi tải thành viên:', err);
    }
  };

  const openSettings = async () => {
    if (!project) return;
    setEditName(project.name || '');
    setEditDesc(project.description || '');
    setEditPrivate(!!project.isPrivate);
    setEditMembers(project.members?.map((m: any) => m._id || m) || []);
    setSettingsError('');
    setSettingsSuccess('');
    setSettingsTab('general');
    setShowSettings(true);
    await loadWorkspaceMembers();
  };

  const toggleEditMember = (memberId: string) => {
    setEditMembers(prev =>
      prev.includes(memberId) ? prev.filter(id => id !== memberId) : [...prev, memberId]
    );
  };

  const handleKickMember = async (memberId: string) => {
    try {
      setSettingsLoading(true);
      await api.kickMember(projectId, memberId);
      setEditMembers(prev => prev.filter(id => id !== memberId));
      await loadProjectDetails();
      setSettingsSuccess('Đã xóa thành viên khỏi kênh.');
      setTimeout(() => setSettingsSuccess(''), 3000);
    } catch (err: any) {
      setSettingsError(err.message);
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setSettingsLoading(true);
    setSettingsError('');
    setSettingsSuccess('');
    try {
      await api.updateProject(projectId, {
        name: editName,
        description: editDesc,
        isPrivate: editPrivate,
        members: editPrivate ? editMembers : []
      });
      await loadProjectDetails();
      setSettingsSuccess('Đã lưu cài đặt kênh thành công.');
      setTimeout(() => {
        setSettingsSuccess('');
        setShowSettings(false);
      }, 1500);
    } catch (err: any) {
      setSettingsError(err.message || 'Lỗi khi lưu cài đặt.');
    } finally {
      setSettingsLoading(false);
    }
  };

  useEffect(() => {
    isInitialLoad.current = true;
    setLoading(true);
    loadProjectDetails();
    loadMessages();
    loadPinnedMessages();
    loadWorkspaceMembers();
  }, [projectId, activeWorkspace?._id]);

  // Socket.IO real-time subscriptions
  useEffect(() => {
    if (!projectId || !activeWorkspace?._id) return;

    const socket = getSocket();

    socket.emit('join-workspace', activeWorkspace._id);
    socket.emit('join-channel', projectId);

    socket.on('new-message', (msg: any) => {
      if (msg.projectId !== projectId) return;

      if (msg.parentId) {
        if (msg.sender !== user?.id) {
          setMessages(prev => prev.map(m => m._id === msg.parentId ? { ...m, replyCount: (m.replyCount || 0) + 1 } : m));
        }

        if (activeThreadParent && activeThreadParent._id === msg.parentId) {
          setThreadReplies(prev => {
            if (prev.some(p => p._id === msg._id)) return prev;
            const tempIndex = prev.findIndex(p => p._id.startsWith('temp-reply-') && p.message === msg.message && p.sender === msg.sender);
            if (tempIndex !== -1) {
              const copy = [...prev];
              copy[tempIndex] = msg;
              return copy;
            }
            return [...prev, msg];
          });
        }
        return;
      }

      setMessages(prev => {
        if (prev.some(p => p._id === msg._id)) return prev;
        
        const tempIndex = prev.findIndex(p => p._id.startsWith('temp-') && p.message === msg.message && p.sender === msg.sender);
        if (tempIndex !== -1) {
          const copy = [...prev];
          copy[tempIndex] = msg;
          return copy;
        }
        return [...prev, msg];
      });
    });

    socket.on('message-reaction-updated', (data: { messageId: string, reactions: any[] }) => {
      setMessages(prev => prev.map(m => m._id === data.messageId ? { ...m, reactions: data.reactions } : m));
      if (activeThreadParent && activeThreadParent._id === data.messageId) {
        setActiveThreadParent(prev => prev ? { ...prev, reactions: data.reactions } : null);
      }
      setThreadReplies(prev => prev.map(r => r._id === data.messageId ? { ...r, reactions: data.reactions } : r));
    });

    socket.on('message-edited', (data: { messageId: string, message: string, isEdited: boolean, editedAt: string }) => {
      setMessages(prev => prev.map(m => m._id === data.messageId ? { ...m, message: data.message, isEdited: true, editedAt: data.editedAt } : m));
      setThreadReplies(prev => prev.map(r => r._id === data.messageId ? { ...r, message: data.message, isEdited: true } : r));
    });

    socket.on('message-deleted', (data: { messageId: string }) => {
      setMessages(prev => prev.filter(m => m._id !== data.messageId));
      setThreadReplies(prev => prev.filter(r => r._id !== data.messageId));
      if (activeThreadParent?._id === data.messageId) {
        setActiveThreadParent(null);
        setThreadReplies([]);
      }
    });

    socket.on('message-pinned', (data: { messageId: string, isPinned: boolean }) => {
      setMessages(prev => prev.map(m => m._id === data.messageId ? { ...m, isPinned: data.isPinned } : m));
      loadPinnedMessages();
    });

    socket.on('user-status-updated', (data: { userId: string, statusText: string, statusEmoji: string }) => {
      setMembersStatus(prev => ({
        ...prev,
        [data.userId]: { emoji: data.statusEmoji || '', text: data.statusText || '' }
      }));
    });

    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));
    socket.on('connect_error', () => setIsConnected(false));

    return () => {
      socket.emit('leave-channel', projectId);
      socket.off('new-message');
      socket.off('message-reaction-updated');
      socket.off('message-edited');
      socket.off('message-deleted');
      socket.off('message-pinned');
      socket.off('user-status-updated');
      socket.off('connect');
      socket.off('disconnect');
      socket.off('connect_error');
    };
  }, [projectId, activeWorkspace?._id, activeThreadParent]);

  useEffect(() => {
    if (messages.length > 0 && isInitialLoad.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
      isInitialLoad.current = false;
    } else if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();

    const editor = editorRef.current;
    const messageText = editor ? editor.innerHTML : '';
    const textOnly = editor ? (editor.textContent || '').trim() : '';
    const currentFiles = [...selectedFiles];

    if (!textOnly && messageText.replace(/<[^>]*>/g, '').trim() === '' && currentFiles.length === 0) return;
    if (sending || !projectId) return;

    if (editor) editor.innerHTML = '';
    setInput('');
    setSelectedFiles([]);
    setSending(true);

    const attachments = currentFiles
      .filter(f => !f.uploading && f.uploadedUrl)
      .map(f => ({
        url: f.uploadedUrl,
        fileType: f.fileType,
        name: f.name
      }));

    const tempMessage: ProjectMessage = {
      _id: 'temp-' + Date.now(),
      sender: user?.id || '',
      senderName: user?.name || 'Bạn',
      message: messageText,
      attachments,
      createdAt: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempMessage]);

    try {
      const res = await api.sendProjectMessage(projectId, messageText, undefined, attachments);
      setMessages(prev => prev.map(msg => msg._id.startsWith('temp-') ? res : msg));
    } catch (err) {
      console.error(err);
      setMessages(prev => prev.filter(msg => !msg._id.startsWith('temp-')));
    } finally {
      setSending(false);
    }
  };

  const handleSendSticker = async (stickerUrl: string) => {
    if (sending || !projectId) return;
    setShowEmojiPicker(false);
    
    const imgHtml = `<img src="${stickerUrl}" class="w-24 h-24 my-1.5 rounded-xl select-none" alt="sticker" />`;
    
    const tempMessage: ProjectMessage = {
      _id: 'temp-' + Date.now(),
      sender: user?.id || '',
      senderName: user?.name || 'Bạn',
      message: imgHtml,
      attachments: [],
      createdAt: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempMessage]);
    
    try {
      const res = await api.sendProjectMessage(projectId, imgHtml, undefined, []);
      setMessages(prev => prev.map(msg => msg._id.startsWith('temp-') ? res : msg));
    } catch (err) {
      console.error(err);
      setMessages(prev => prev.filter(msg => !msg._id.startsWith('temp-')));
    }
  };

  const handleSendThreadSticker = async (stickerUrl: string) => {
    if (threadSending || !projectId || !activeThreadParent) return;
    
    const imgHtml = `<img src="${stickerUrl}" class="w-24 h-24 my-1.5 rounded-xl select-none" alt="sticker" />`;
    
    const tempReply: ProjectMessage = {
      _id: 'temp-reply-' + Date.now(),
      sender: user?.id || '',
      senderName: user?.name || 'Bạn',
      message: imgHtml,
      parentId: activeThreadParent._id,
      createdAt: new Date().toISOString()
    };
    setThreadReplies(prev => [...prev, tempReply]);
    
    try {
      const res = await api.sendProjectMessage(projectId, imgHtml, activeThreadParent._id, []);
      setThreadReplies(prev => prev.map(msg => msg._id.startsWith('temp-reply-') ? res : msg));
      setMessages(prev => prev.map(m => m._id === activeThreadParent._id ? { ...m, replyCount: (m.replyCount || 0) + 1 } : m));
    } catch (err) {
      console.error(err);
      setThreadReplies(prev => prev.filter(msg => !msg._id.startsWith('temp-reply-')));
    }
  };

  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const shouldGroupMessage = (msg: ProjectMessage, prevMsg?: ProjectMessage) => {
    if (!prevMsg) return false;
    if (msg.sender !== prevMsg.sender) return false;
    return new Date(msg.createdAt).getTime() - new Date(prevMsg.createdAt).getTime() < 5 * 60 * 1000;
  };

  const renderMessageReactions = (msg: ProjectMessage) => {
    if (!msg.reactions || msg.reactions.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-1.5 mt-2">
        {msg.reactions.map((r, i) => {
          const hasUser = r.users.includes(user?.id || '');
          return (
            <button
              key={`${r.emoji}-${i}`}
              onClick={() => handleToggleReaction(msg._id, r.emoji)}
              className={`flex items-center gap-1.5 text-[10px] px-2 py-0.5 rounded-lg border transition-all cursor-pointer ${
                hasUser
                  ? 'bg-purple-500/10 border-purple-500/30 text-purple-400 font-extrabold shadow-[0_0_10px_rgba(168,85,247,0.1)]'
                  : 'bg-white/5 border-white/5 hover:border-white/10 text-slate-300 font-bold'
              }`}
            >
              <span>{r.emoji}</span>
              <span>{r.users.length}</span>
            </button>
          );
        })}
      </div>
    );
  };

  const getAttachmentUrl = (path: string) => {
    if (!path) return '';
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : '';
    const host = 'http://localhost:5001';
    return `${host}${path}?token=${encodeURIComponent(token || '')}`;
  };

  const renderMessageAttachments = (msg: ProjectMessage) => {
    if (!msg.attachments || msg.attachments.length === 0) return null;
    return (
      <div className="flex flex-col gap-2 mt-2 max-w-sm">
        {msg.attachments.map((att, i) => {
          const downloadUrl = getAttachmentUrl(att.url);
          if (att.fileType === 'image') {
            return (
              <a href={downloadUrl} target="_blank" rel="noopener noreferrer" key={i} className="block relative group overflow-hidden rounded-xl border border-white/10 hover:border-white/20 transition-all max-w-xs cursor-pointer">
                <img 
                  src={downloadUrl} 
                  alt={att.name}
                  className="max-h-48 w-auto max-w-full rounded-xl object-cover group-hover:scale-102 transition-transform duration-200" 
                />
              </a>
            );
          } else if (att.fileType === 'video') {
            return (
              <video 
                key={i} 
                src={downloadUrl} 
                controls 
                className="max-h-48 w-full rounded-xl border border-white/10 bg-black max-w-xs" 
              />
            );
          } else {
            return (
              <a 
                key={i}
                href={downloadUrl}
                download={att.name}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all text-xs font-bold text-slate-300 hover:text-white"
              >
                <Paperclip className="h-4 w-4 shrink-0 text-[#0ea5e9]" />
                <span className="truncate flex-1">{att.name}</span>
              </a>
            );
          }
        })}
      </div>
    );
  };

  const sanitizeHtml = (html: string): string => {
    if (typeof window === 'undefined') return html;

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    
    const allowedTags = new Set([
      'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'CODE', 'PRE', 
      'UL', 'OL', 'LI', 'BR', 'DIV', 'SPAN', 'P', 'A'
    ]);

    const sanitizeNode = (node: Node): Node | null => {
      if (node.nodeType === Node.TEXT_NODE) {
        return document.createTextNode(node.textContent || '');
      }

      if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as HTMLElement;
        const tagName = el.tagName.toUpperCase();

        if (allowedTags.has(tagName)) {
          const newEl = document.createElement(tagName);
          
          if (tagName === 'A') {
            const href = el.getAttribute('href');
            if (href && (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:'))) {
              newEl.setAttribute('href', href);
              newEl.setAttribute('target', '_blank');
              newEl.setAttribute('rel', 'noopener noreferrer');
            }
          }

          if (tagName === 'SPAN') {
            const className = el.getAttribute('class');
            const userId = el.getAttribute('data-user-id');
            if (className) newEl.setAttribute('class', className);
            if (userId) newEl.setAttribute('data-user-id', userId);
          }

          el.childNodes.forEach(child => {
            const sanitizedChild = sanitizeNode(child);
            if (sanitizedChild) {
              newEl.appendChild(sanitizedChild);
            }
          });

          return newEl;
        }
      }

      return null;
    };

    const container = document.createElement('div');
    doc.body.childNodes.forEach(child => {
      const sanitizedChild = sanitizeNode(child);
      if (sanitizedChild) {
        container.appendChild(sanitizedChild);
      }
    });

    return container.innerHTML;
  };

  const renderFormattedMessage = (text: string) => {
    if (!text) return '';

    const hasHtml = /<[a-z][\s\S]*>/i.test(text);
    if (hasHtml) {
      const cleanHtml = sanitizeHtml(text);
      
      let styledHtml = cleanHtml
        .replace(/<strong>/g, '<strong class="font-black text-white">')
        .replace(/<b>/g, '<b class="font-black text-white">')
        .replace(/<em>/g, '<em class="italic text-slate-300">')
        .replace(/<i>/g, '<i class="italic text-slate-300">')
        .replace(/<code>/g, '<code class="px-1.5 py-0.5 rounded bg-black/40 text-purple-300 font-mono text-[11px] border border-white/5">')
        .replace(/<ul>/g, '<ul class="list-disc list-inside ml-2 text-slate-200">')
        .replace(/<li>/g, '<li class="list-disc list-inside ml-2 text-slate-200">')
        .replace(/<span class="mention-badge([^"]*)" data-user-id="([^"]*)">/g, (match, classes, targetUserId) => {
          const isMe = targetUserId === user?.id || targetUserId === 'all';
          const isAll = targetUserId === 'all';
          const styleClasses = isAll
            ? 'mention-badge bg-rose-500/20 text-rose-300 px-1.5 py-0.5 rounded font-black border border-rose-500/30 shadow-[0_0_10px_rgba(244,63,94,0.2)]'
            : isMe 
              ? 'mention-badge bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-black border border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)] animate-pulse'
              : 'mention-badge bg-[#a855f7]/20 text-[#c084fc] px-1.5 py-0.5 rounded font-bold border border-[#a855f7]/10';
          return `<span class="${styleClasses}" data-user-id="${targetUserId}">`;
        })
        .replace(/<pre>/g, '<pre class="px-2.5 py-2 rounded-xl bg-black/40 text-purple-300 font-mono text-[11px] border border-white/5 whitespace-pre-wrap">');

      return (
        <div 
          className="space-y-1 select-text break-words leading-relaxed"
          dangerouslySetInnerHTML={{ __html: styledHtml }} 
        />
      );
    }

    let escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    escaped = escaped.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-black/40 text-purple-300 font-mono text-[11px] border border-white/5">$1</code>');
    escaped = escaped.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-black text-white">$1</strong>');
    escaped = escaped.replace(/\*([^*]+)\*/g, '<em class="italic text-slate-300">$1</em>');
    escaped = escaped.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-[#0ea5e9] hover:underline font-semibold">$1</a>');

    const lines = escaped.split('\n');
    const formattedLines = lines.map(line => {
      if (line.trim().startsWith('- ')) {
        return `<li class="list-disc list-inside ml-2 text-slate-200">${line.trim().substring(2)}</li>`;
      }
      return line;
    });
    
    return (
      <div 
        className="space-y-1 select-text whitespace-pre-wrap break-words leading-relaxed"
        dangerouslySetInnerHTML={{ __html: formattedLines.join('\n') }} 
      />
    );
  };

  const stripHtml = (html: string) => {
    return html.replace(/<[^>]+>/g, '');
  };

  const handleSpeakText = (messageId: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    
    if (speakingMsgId === messageId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    
    window.speechSynthesis.cancel();
    
    const cleanText = stripHtml(text);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    const voices = window.speechSynthesis.getVoices();
    const viVoice = voices.find(v => v.lang.startsWith('vi'));
    if (viVoice) {
      utterance.voice = viVoice;
    }
    
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);
    
    setSpeakingMsgId(messageId);
    window.speechSynthesis.speak(utterance);
  };

  const channelMembersFull = editMembers.map(memberId => {
    const found = workspaceMembers.find(m => m.id === memberId);
    return found || { id: memberId, name: 'Thành viên', email: '' };
  });

  const filteredMessages = messages.filter(msg => 
    msg.message.toLowerCase().includes(messageSearchQuery.toLowerCase()) ||
    msg.senderName.toLowerCase().includes(messageSearchQuery.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="flex h-full w-full text-slate-200 bg-transparent font-sans overflow-hidden">
        
        {/* Main Channel Area */}
        <div className="flex-1 flex flex-col h-full min-w-0">
          
          {/* Top Channel Bar */}
          <div className="flex items-center justify-between border-b border-white/5 py-3 px-6 shrink-0 bg-transparent">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-white flex items-center gap-1">
                {project?.isPrivate
                  ? <Lock className="h-4 w-4 text-violet-400 shrink-0" />
                  : <Hash className="h-4 w-4 text-[#a855f7] shrink-0" />}
                {project?.name}
              </span>
              <div className="h-3 w-px bg-white/10 mx-1"></div>
              <button className="flex items-center gap-1.5 text-[10px] text-slate-400 hover:text-white transition-colors cursor-pointer font-bold bg-white/5 border border-white/8 px-2 py-0.5 rounded-lg">
                <Users className="h-3 w-3 text-[#0ea5e9]" />
                <span>{activeWorkspace?.members?.length || 1} members</span>
              </button>
              {project?.isPrivate && (
                <>
                  <div className="h-3 w-px bg-white/10 mx-1"></div>
                  <span className="flex items-center gap-1 text-[10px] text-violet-400 font-bold bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-lg">
                    <Lock className="h-2.5 w-2.5" /> Riêng tư
                  </span>
                </>
              )}
              {!isConnected && (
                <span className="flex items-center gap-1 text-[10px] text-amber-400 font-bold bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-lg animate-pulse ml-1">
                  ⚠ Đang kết nối lại...
                </span>
              )}
              <div className="h-3 w-px bg-white/10 mx-1"></div>
              <span className="text-[10px] text-slate-400 font-medium truncate max-w-md hidden sm:inline">
                {project?.description || 'Thêm mô tả cho kênh này'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative hidden md:block">
                <input 
                  type="text" 
                  placeholder={`Tìm kiếm trong #${project?.name}`} 
                  value={messageSearchQuery}
                  onChange={e => setMessageSearchQuery(e.target.value)}
                  className="bg-black/25 border border-white/5 rounded-lg pl-8 pr-8 py-1 text-[10px] w-48 text-slate-300 focus:outline-none focus:border-white/15"
                />
                <MagnifyingGlass className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-1.5" />
                {messageSearchQuery && (
                  <button 
                    onClick={() => setMessageSearchQuery('')}
                    className="text-slate-400 hover:text-white absolute right-2.5 top-1.5 cursor-pointer text-[10px]"
                  >
                    ✕
                  </button>
                )}
              </div>
              
              <button
                onClick={() => setShowPinnedPanel(v => !v)}
                className={`relative text-slate-400 hover:text-white transition-colors cursor-pointer border p-1.5 rounded-lg ${
                  showPinnedPanel
                    ? 'bg-[#a855f7]/20 border-[#a855f7]/40 text-[#a855f7]'
                    : 'bg-white/5 hover:bg-white/10 border-white/5'
                }`}
                title="Tin nhắn đã ghim"
              >
                <PushPin className="h-4 w-4" />
                {pinnedMessages.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-[#a855f7] text-[8px] font-black text-white flex items-center justify-center">
                    {pinnedMessages.length}
                  </span>
                )}
              </button>

              {isOwner && (
                <button
                  onClick={openSettings}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer bg-white/5 hover:bg-white/10 border border-white/5 p-1.5 rounded-lg"
                  title="Cài đặt kênh"
                >
                  <GearSix className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Pinned messages banner */}
          {pinnedMessages.length > 0 && !showPinnedPanel && (
            <div
              onClick={() => setShowPinnedPanel(true)}
              className="flex items-center gap-2 px-6 py-1.5 bg-[#a855f7]/8 border-b border-[#a855f7]/15 cursor-pointer hover:bg-[#a855f7]/12 transition-colors group shrink-0"
            >
              <PushPin className="h-3 w-3 text-[#a855f7] shrink-0" weight="fill" />
              <span className="text-[10px] font-bold text-[#a855f7]">{pinnedMessages.length} tin nhắn đã ghim</span>
              <span className="text-[10px] text-slate-500 group-hover:text-slate-400 ml-1">— Xem tất cả</span>
            </div>
          )}

          {/* Pinned messages panel overlay */}
          <PinnedPanel
            showPinnedPanel={showPinnedPanel}
            setShowPinnedPanel={setShowPinnedPanel}
            pinnedMessages={pinnedMessages}
            handlePinMessage={handlePinMessage}
            formatTime={formatTime}
            renderFormattedMessage={renderFormattedMessage}
          />

          {/* Message board area */}
          <div 
            onScroll={(e) => {
              const target = e.currentTarget;
              if (target.scrollTop === 0 && hasMore && !loadingMore) {
                loadMoreMessages();
              }
            }}
            className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-0.5 select-text"
          >
            {loadingMore && (
              <div className="flex justify-center py-2 shrink-0">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-t-[#0ea5e9] border-white/10"></div>
              </div>
            )}
            {loading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-t-[#0ea5e9] border-white/10"></div>
              </div>
            ) : error ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                <p className="text-xs text-rose-400 font-medium">{error}</p>
                <button 
                  onClick={() => router.push('/dashboard')}
                  className="mt-4 bg-white/5 hover:bg-white/10 text-white font-bold py-1.5 px-4 rounded-xl text-xs"
                >
                  Quay lại Dashboard
                </button>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex-1 flex flex-col justify-end p-8 gap-3 max-w-xl">
                <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-purple-500/10">
                  <Hash className="h-8 w-8" />
                </div>
                <h2 className="text-lg font-black text-white mt-2">Đây là khởi đầu của kênh #{project?.name}</h2>
                <p className="text-xs text-slate-400 leading-relaxed font-semibold">
                  Chào mừng bạn đến với kênh #{project?.name}! {project?.description || 'Kênh thảo luận công việc trong dự án.'} Hãy gửi tin nhắn đầu tiên để bắt đầu cuộc trò chuyện.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-0.5">
                {filteredMessages.length === 0 && messageSearchQuery ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
                    <MagnifyingGlass className="h-8 w-8 text-slate-500 mb-2" />
                    <p className="text-xs text-slate-400 font-semibold">Không tìm thấy tin nhắn nào khớp với "{messageSearchQuery}"</p>
                  </div>
                ) : (
                  filteredMessages.map((msg, index) => {
                    const prevMsg = index > 0 ? filteredMessages[index - 1] : undefined;
                    const isGrouped = shouldGroupMessage(msg, prevMsg);

                    return (
                      <ChatMessage
                        key={msg._id}
                        msg={msg}
                        isGrouped={isGrouped}
                        user={user}
                        isOwner={isOwner}
                        hoveredMessageId={hoveredMessageId}
                        setHoveredMessageId={setHoveredMessageId}
                        editingMessageId={editingMessageId}
                        setEditingMessageId={setEditingMessageId}
                        editingText={editingText}
                        setEditingText={setEditingText}
                        deletingMessageId={deletingMessageId}
                        pinningMessageId={pinningMessageId}
                        speakingMsgId={speakingMsgId}
                        emojiPickerForMessage={emojiPickerForMessage}
                        setEmojiPickerForMessage={setEmojiPickerForMessage}
                        handleToggleReaction={handleToggleReaction}
                        handleEditMessage={handleEditMessage}
                        handleDeleteMessage={handleDeleteMessage}
                        handlePinMessage={handlePinMessage}
                        handleSpeakText={handleSpeakText}
                        setActiveThreadParent={setActiveThreadParent}
                        loadThreadReplies={loadThreadReplies}
                        renderFormattedMessage={renderFormattedMessage}
                        renderMessageAttachments={renderMessageAttachments}
                        renderMessageReactions={renderMessageReactions}
                        formatTime={formatTime}
                        stripHtml={stripHtml}
                      />
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Slack-like rich editor bottom input box */}
          <ChatInput
            project={project}
            loading={loading}
            sending={sending}
            selectedFiles={selectedFiles}
            removeSelectedFile={removeSelectedFile}
            fileInputRef={fileInputRef}
            handleFileChange={handleFileChange}
            showMentionPopup={showMentionPopup}
            mentionSuggestions={mentionSuggestions}
            mentionSelectedIndex={mentionSelectedIndex}
            insertMention={insertMention}
            editorRef={editorRef}
            input={input}
            setInput={setInput}
            checkActiveFormats={checkActiveFormats}
            activeFormats={activeFormats}
            executeFormatCommand={executeFormatCommand}
            showEmojiPicker={showEmojiPicker}
            setShowEmojiPicker={setShowEmojiPicker}
            pickerTab={pickerTab}
            setPickerTab={setPickerTab}
            emojiCategory={emojiCategory}
            setEmojiCategory={setEmojiCategory}
            handleEmojiSelect={handleEmojiSelect}
            handleSendSticker={handleSendSticker}
            emojiCategories={EMOJI_CATEGORIES}
            stickers={STICKERS}
            handleSend={handleSend}
            setMentionQuery={setMentionQuery}
            setShowMentionPopup={setShowMentionPopup}
            setMentionSelectedIndex={setMentionSelectedIndex}
          />
        </div>

        {/* Thread Sidebar Area (Slack-style right side panel) */}
        <div className={`fixed inset-y-0 right-0 z-40 md:relative md:inset-auto shrink-0 bg-[#1a1d21]/98 border-l border-white/10 flex flex-col h-full overflow-hidden transition-all duration-300 ease-in-out ${
          activeThreadParent 
            ? 'w-full sm:w-[380px] md:w-[380px] translate-x-0 opacity-100' 
            : 'w-0 translate-x-full md:translate-x-0 opacity-0 pointer-events-none border-l-0'
        }`}>
          <ThreadPanel
            activeThreadParent={activeThreadParent}
            setActiveThreadParent={setActiveThreadParent}
            project={project}
            threadReplies={threadReplies}
            threadSending={threadSending}
            threadSelectedFiles={threadSelectedFiles}
            setThreadSelectedFiles={setThreadSelectedFiles}
            threadActiveFormats={threadActiveFormats}
            executeThreadFormatCommand={executeThreadFormatCommand}
            handleThreadFileChange={handleThreadFileChange}
            handleSendReply={handleSendReply}
            checkThreadActiveFormats={checkThreadActiveFormats}
            setThreadInput={setThreadInput}
            renderFormattedMessage={renderFormattedMessage}
            renderMessageAttachments={renderMessageAttachments}
            renderMessageReactions={renderMessageReactions}
            formatTime={formatTime}
            getAvatarGradient={getAvatarGradient}
            threadEditorRef={threadEditorRef}
            threadFileInputRef={threadFileInputRef}
          />
        </div>
      </div>

      {/* ===== CHANNEL SETTINGS MODAL ===== */}
      <ChannelSettings
        showSettings={showSettings}
        setShowSettings={setShowSettings}
        project={project}
        settingsTab={settingsTab}
        setSettingsTab={setSettingsTab}
        settingsError={settingsError}
        settingsSuccess={settingsSuccess}
        editName={editName}
        setEditName={setEditName}
        editDesc={editDesc}
        setEditDesc={setEditDesc}
        editPrivate={editPrivate}
        setEditPrivate={setEditPrivate}
        settingsLoading={settingsLoading}
        channelMembersFull={channelMembersFull}
        workspaceMembers={workspaceMembers}
        editMembers={editMembers}
        handleKickMember={handleKickMember}
        toggleEditMember={toggleEditMember}
        handleSaveSettings={handleSaveSettings}
      />
    </DashboardLayout>
  );
}

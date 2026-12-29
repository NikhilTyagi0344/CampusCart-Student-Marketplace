import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Ban,
  Check,
  CheckCheck,
  Flag,
  Send,
  ShieldAlert,
} from 'lucide-react';
import toast from 'react-hot-toast';
import MainLayout from '../layouts/MainLayout';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import api from '../services/api';
import { connectSocket } from '../services/socket';
import useAuthStore from '../store/useAuthStore';
import { formatINR, formatRelativeTime, formatTime, getAssetUrl } from '../utils/formatters';

export default function MessagesPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user, refreshMe } = useAuthStore();

  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draftText, setDraftText] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingChat, setLoadingChat] = useState(false);
  const [sending, setSending] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);

  const messagesContainerRef = useRef(null);
  const typingTimerRef = useRef(null);

  const loadConversations = async () => {
    try {
      const { data } = await api.get('/conversations');
      setConversations(data.conversations || []);
    } catch {
      // ignore
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  // Load selected conversation messages
  useEffect(() => {
    if (!conversationId) {
      setActiveConversation(null);
      setMessages([]);
      return;
    }

    let active = true;
    setLoadingChat(true);
    api
      .get(`/conversations/${conversationId}/messages`)
      .then((res) => {
        if (!active) return;
        setActiveConversation(res.data.conversation);
        setMessages(res.data.messages || []);
        setLoadingChat(false);
        refreshMe();
        loadConversations();
      })
      .catch((err) => {
        if (active) {
          toast.error(err.response?.data?.message || 'Cannot open conversation');
          setLoadingChat(false);
        }
      });

    const socket = connectSocket();
    socket.emit('conversation:join', conversationId);

    const onNewMessage = (msg) => {
      if (msg.conversation === conversationId || msg.conversation?._id === conversationId) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
      }
      loadConversations();
    };

    const onMessageRead = ({ conversationId: cid }) => {
      if (cid === conversationId) {
        setMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));
      }
    };

    const onTypingUpdate = ({ conversationId: cid, userId: typistId, isTyping }) => {
      if (cid === conversationId && typistId !== user?._id) {
        setOtherTyping(isTyping);
      }
    };

    socket.on('message:new', onNewMessage);
    socket.on('message:read', onMessageRead);
    socket.on('typing:update', onTypingUpdate);

    return () => {
      active = false;
      socket.emit('conversation:leave', conversationId);
      socket.off('message:new', onNewMessage);
      socket.off('message:read', onMessageRead);
      socket.off('typing:update', onTypingUpdate);
    };
  }, [conversationId, user?._id, refreshMe]);

  useEffect(() => {
    // Scroll only the internal chat message pane so the page header and navbar stay steady
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages, otherTyping]);

  const handleTypingChange = (val) => {
    setDraftText(val);
    if (!conversationId) return;
    const socket = connectSocket();
    socket.emit('typing:start', { conversationId });
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('typing:stop', { conversationId });
    }, 1100);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!draftText.trim() || !conversationId) return;
    setSending(true);
    try {
      const { data } = await api.post(`/conversations/${conversationId}/messages`, {
        text: draftText.trim(),
      });
      setMessages((prev) => {
        if (prev.some((m) => m._id === data.message._id)) return prev;
        return [...prev, data.message];
      });
      setDraftText('');
      connectSocket().emit('typing:stop', { conversationId });
      loadConversations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleToggleBlock = async () => {
    if (!conversationId) return;
    try {
      const { data } = await api.post(`/conversations/${conversationId}/block`);
      setActiveConversation(data.conversation);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update block status');
    }
  };

  const handleReportChat = async () => {
    if (!conversationId) return;
    try {
      await api.post(`/conversations/${conversationId}/report`, {
        reason: 'Harassment or Fraud',
        details: 'Reported directly from CampusCart messaging interface.',
      });
      toast.success('Conversation reported to administrators.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not report conversation');
    }
  };

  const getOtherParticipant = (conv) =>
    conv?.participants?.find((p) => p._id !== user?._id) || conv?.participants?.[0];

  const isBlocked = activeConversation?.blockedBy?.length > 0;

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-4">
          <h1 className="font-heading text-2xl font-extrabold text-brand-navy dark:text-white">
            Messages
          </h1>
          <p className="text-sm text-brand-muted dark:text-slate-400">
            Real-time buyer and seller campus conversations.
          </p>
        </div>

        <div className="cc-card grid min-h-[600px] overflow-hidden md:grid-cols-12">
          {/* Conversation List Sidebar */}
          <div className="border-b border-brand-border md:col-span-4 md:border-b-0 md:border-r dark:border-slate-800">
            <div className="border-b border-slate-100 px-4 py-3 text-xs font-bold uppercase tracking-wider text-brand-muted dark:border-slate-800">
              Conversations ({conversations.length})
            </div>

            {loadingList ? (
              <div className="space-y-2 p-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-brand-muted">
                No chats yet. Click &ldquo;Message Seller&rdquo; on any product page!
              </div>
            ) : (
              <div className="max-h-[540px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                {conversations.map((conv) => {
                  const other = getOtherParticipant(conv);
                  const unread = conv.unreadCounts?.[user?._id] || 0;
                  const isActive = conv._id === conversationId;
                  return (
                    <button
                      key={conv._id}
                      type="button"
                      onClick={() => navigate(`/messages/${conv._id}`)}
                      className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${
                        isActive
                          ? 'bg-emerald-50 dark:bg-emerald-950/40'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-primary text-sm font-bold text-white">
                        {other?.fullName?.[0] || 'U'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold text-brand-navy dark:text-white">
                            {other?.fullName}
                          </span>
                          <span className="text-[10px] text-brand-muted">
                            {formatRelativeTime(conv.lastMessage?.createdAt || conv.updatedAt)}
                          </span>
                        </div>
                        {conv.product && (
                          <p className="truncate text-[11px] font-semibold text-brand-primary">
                            {conv.product.title}
                          </p>
                        )}
                        <p className="truncate text-xs text-brand-muted">
                          {conv.lastMessage?.text || 'Conversation started'}
                        </p>
                      </div>
                      {unread > 0 && (
                        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-accent px-1.5 text-[10px] font-bold text-white">
                          {unread}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Chat Pane */}
          <div className="flex flex-col md:col-span-8">
            {!conversationId ? (
              <div className="flex flex-1 items-center justify-center p-6">
                <EmptyState
                  variant="messages"
                  title="Select a conversation"
                  description="Choose a student chat from the left or message a seller directly from any product listing."
                />
              </div>
            ) : loadingChat ? (
              <div className="flex flex-1 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-200 border-t-brand-primary" />
              </div>
            ) : !activeConversation ? (
              <div className="flex flex-1 items-center justify-center p-6 text-sm text-brand-muted">
                Conversation not found.
              </div>
            ) : (
              <>
                {/* Chat Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-border px-5 py-3.5 dark:border-slate-800">
                  <div>
                    <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                      {getOtherParticipant(activeConversation)?.fullName}
                    </h2>
                    {activeConversation.product && (
                      <Link
                        to={`/products/${activeConversation.product._id}`}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-brand-primary hover:underline"
                      >
                        <img
                          src={getAssetUrl(activeConversation.product.images?.[0]?.url)}
                          alt=""
                          className="h-5 w-6 rounded object-cover"
                        />
                        {activeConversation.product.title} •{' '}
                        {formatINR(activeConversation.product.sellingPrice)}
                      </Link>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={handleToggleBlock}>
                      <Ban className="h-3.5 w-3.5" />
                      {isBlocked ? 'Unblock' : 'Block User'}
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleReportChat}>
                      <Flag className="h-3.5 w-3.5 text-red-500" />
                      Report
                    </Button>
                  </div>
                </div>

                {/* Messages Feed */}
                <div
                  ref={messagesContainerRef}
                  className="max-h-[450px] flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-5 dark:bg-slate-950/60"
                >
                  {messages.map((msg) => {
                    const isMine =
                      (msg.sender?._id || msg.sender) === user?._id;
                    return (
                      <div
                        key={msg._id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                            isMine
                              ? 'bg-brand-primary text-white'
                              : 'border border-brand-border bg-white text-brand-navy dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                          <div
                            className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                              isMine ? 'text-emerald-100' : 'text-brand-muted'
                            }`}
                          >
                            <span>{formatTime(msg.createdAt)}</span>
                            {isMine &&
                              (msg.isRead ? (
                                <CheckCheck className="h-3 w-3" />
                              ) : (
                                <Check className="h-3 w-3" />
                              ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {otherTyping && (
                    <p className="text-xs italic text-brand-muted">Student is typing...</p>
                  )}
                </div>

                {/* Composer */}
                {isBlocked ? (
                  <div className="flex items-center justify-center gap-2 border-t border-brand-border bg-red-50 p-4 text-xs font-semibold text-red-600 dark:border-slate-800 dark:bg-red-950/40">
                    <ShieldAlert className="h-4 w-4" />
                    Messaging is disabled because a participant blocked this conversation.
                  </div>
                ) : (
                  <form
                    onSubmit={handleSend}
                    className="flex items-center gap-2 border-t border-brand-border bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <input
                      type="text"
                      value={draftText}
                      onChange={(e) => handleTypingChange(e.target.value)}
                      placeholder="Write a message about pickup timing or condition..."
                      className="cc-input flex-1"
                    />
                    <Button type="submit" variant="primary" loading={sending}>
                      <Send className="h-4 w-4" />
                      Send
                    </Button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

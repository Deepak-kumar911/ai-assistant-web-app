import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { io } from "socket.io-client";
import {
  FiInstagram,
  FiSearch,
  FiRefreshCw,
  FiExternalLink,
  FiSend,
  FiUser,
  FiZap,
  FiInfo,
  FiCheckCircle,
  FiClock,
  FiAward,
  FiMessageSquare,
  FiChevronRight,
  FiShield,
  FiVolume2,
} from "react-icons/fi";
import { motion, AnimatePresence } from "framer-motion";
import {
  getInstagramConversationsApi,
  getInstagramConversationMessagesApi,
  sendInstagramReplyApi,
  toggleInstagramTakeoverApi,
} from "../../../api/integration/instagramIntegrationApi";
import { updateThreadStatusApi } from "../../../api/inbox/inboxApi";
import { apiUrl } from "../../../api/baseUrl";
import { useToast } from "../../../components/ui";

const QUICK_EMOJIS = ["❤️", "👍", "🙏", "🔥", "😊", "🎉", "✅", "🚀", "👏", "💯"];

// Format timestamp: time only if today, otherwise "MMM d, h:mm a" (and year if older)
const formatMessageTimestamp = (isoStr) => {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return "";
  const now = new Date();
  const isSameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const timePart = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (isSameDay) return timePart;

  const datePart = d.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
  return `${datePart}, ${timePart}`;
};

// Render rich Instagram message attachments (image, video, reel, audio, forwarded share, story)
function MessageMediaContent({ attachments = [], shares = [], story = null }) {
  return (
    <>
      {story && (
        <div className="mb-1.5 px-2.5 py-1.5 rounded-lg bg-black/25 border border-white/10 text-[11px] text-pink-200 flex items-center justify-between gap-2">
          <span>{story.type === "reply" ? "Replied to story" : "Mentioned in story"}</span>
          {story.link && (
            <a
              href={story.link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-pink-400 hover:underline flex items-center gap-1"
            >
              <span>View</span>
              <FiExternalLink size={10} />
            </a>
          )}
        </div>
      )}

      {attachments.length > 0 && (
        <div className="mt-1 space-y-2">
          {attachments.map((att, aIdx) => {
            const kind = att.kind || "file";
            if ((kind === "video" || kind === "reel") && att.url) {
              return (
                <div key={att.id || aIdx} className="space-y-1">
                  {kind === "reel" && (
                    <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-pink-500/20 text-pink-300 border border-pink-500/30">
                      Instagram Reel
                    </span>
                  )}
                  <video
                    src={att.url}
                    poster={att.previewUrl || undefined}
                    controls
                    playsInline
                    className="max-h-64 w-full rounded-xl border border-white/15 bg-black"
                  />
                </div>
              );
            }
            if (kind === "audio" && att.url) {
              return (
                <div key={att.id || aIdx} className="pt-0.5">
                  <audio src={att.url} controls className="w-56 sm:w-64 h-9" />
                </div>
              );
            }
            if (kind === "image" && att.url) {
              return (
                <a
                  key={att.id || aIdx}
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <img
                    src={att.url}
                    alt={att.title || "Attachment"}
                    referrerPolicy="no-referrer"
                    className="max-h-56 rounded-xl object-cover border border-white/15 hover:opacity-95 transition-opacity"
                  />
                </a>
              );
            }
            if (att.url) {
              return (
                <a
                  key={att.id || aIdx}
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-[11px] text-pink-300 hover:underline"
                >
                  <FiExternalLink size={12} />
                  <span>{att.title || `Open ${kind}`}</span>
                </a>
              );
            }
            return (
              <span key={att.id || aIdx} className="text-[11px] opacity-80 italic">
                [{kind === "reel" ? "Instagram Reel" : kind}]
              </span>
            );
          })}
        </div>
      )}

      {shares.length > 0 && (
        <div className="mt-1 space-y-2">
          {shares.map((share, sIdx) => {
            if (share.isDirectVideo && share.link) {
              return (
                <video
                  key={share.id || sIdx}
                  src={share.link}
                  controls
                  playsInline
                  className="max-h-64 w-full rounded-xl border border-white/15 bg-black"
                />
              );
            }
            if (share.isDirectImage && share.link) {
              return (
                <a
                  key={share.id || sIdx}
                  href={share.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <img
                    src={share.link}
                    alt={share.name || "Shared media"}
                    referrerPolicy="no-referrer"
                    className="max-h-56 rounded-xl object-cover border border-white/15"
                  />
                </a>
              );
            }
            if (share.embedUrl) {
              return (
                <div key={share.id || sIdx} className="space-y-1.5">
                  <iframe
                    src={share.embedUrl}
                    title={share.name || "Instagram Post"}
                    className="w-64 sm:w-72 h-80 rounded-xl border border-white/15 bg-black"
                    allow="encrypted-media"
                    allowFullScreen
                  />
                  {share.link && (
                    <a
                      href={share.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-[10px] text-pink-300 hover:underline"
                    >
                      <FiExternalLink size={10} />
                      <span>Open on Instagram</span>
                    </a>
                  )}
                </div>
              );
            }
            return (
              <a
                key={share.id || sIdx}
                href={share.link || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="block p-2.5 rounded-xl bg-black/25 border border-white/15 hover:border-pink-500/40 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-pink-300">
                  <span>{share.isReel ? "Instagram Reel" : share.name || "Shared Post"}</span>
                  {share.link && <FiExternalLink size={12} />}
                </div>
                {share.description && (
                  <p className="text-[11px] text-gray-300 line-clamp-2 mt-1">{share.description}</p>
                )}
              </a>
            );
          })}
        </div>
      )}
    </>
  );
}

// Detect pure-emoji messages (1-6 emojis, no letters/digits) for larger native-style rendering
const isEmojiOnly = (text) => {
  if (!text || typeof text !== "string") return false;
  const trimmed = text.trim();
  if (!trimmed || /[a-zA-Z0-9]/.test(trimmed)) return false;
  const withoutEmojis = trimmed.replace(
    /\p{Emoji_Presentation}|\p{Extended_Pictographic}|\uFE0F|\u200D|[\u{1F3FB}-\u{1F3FF}]|\s/gu,
    ""
  );
  return withoutEmojis.length === 0 && trimmed.length <= 24;
};

// Avatar image with no-referrer policy (prevents Meta CDN 403) and clean initial fallback on error
function ParticipantAvatar({ src, name, className = "w-full h-full object-cover rounded-[10px]", fallbackClassName = "text-sm" }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name || "User"}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  return (
    <div className={`w-full h-full bg-[#080C14] rounded-[inherit] flex items-center justify-center text-pink-400 font-bold ${fallbackClassName}`}>
      {(name || "U").charAt(0).toUpperCase()}
    </div>
  );
}

// Synthesize pleasant two-tone audio chime using Web Audio API (no external asset needed)
const playNotificationChime = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    if (ctx.state === "suspended") {
      ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12); // A5
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Autoplay policy restriction before user interaction
  }
};

export default function InstagramDirectInbox() {
  const toast = useToast();
  const { platformId } = useParams();
  const user = useSelector((state) => state?.user?.userData);
  const accountId = user?.accountId || user?.account?._id || user?._id;
  const agentDetails = useSelector((state) => state?.ai_agent?.details);

  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [replyText, setReplyText] = useState("");
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [togglingTakeover, setTogglingTakeover] = useState(false);
  const [showAiDrawer, setShowAiDrawer] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);

  // Smoothly scroll messages stream to bottom
  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    });
  }, []);

  useEffect(() => {
    if (!loadingMessages && messages.length > 0) {
      const timer = setTimeout(scrollToBottom, 50);
      return () => clearTimeout(timer);
    }
  }, [messages, loadingMessages, selectedConversation?.id, scrollToBottom]);

  // Load conversations list from backend
  const fetchConversations = useCallback(
    async (isManualRefresh = false) => {
      setLoadingConversations(true);
      try {
        const res = await getInstagramConversationsApi({
          refresh: isManualRefresh,
          agentId: agentDetails?._id,
          platformId,
        });
        if (res.data?.success) {
          const list = res.data.data || [];
          setConversations(list);
          // Keep selectedConversation null until user clicks a conversation; refresh if already selected
          setSelectedConversation((prev) => {
            if (prev) {
              const updated = list.find((c) => c.id === prev.id);
              return updated || prev;
            }
            return null;
          });
        }
      } catch (err) {
        console.error("Failed to load Instagram conversations:", err);
        toast.error("Failed to load Instagram conversations");
      } finally {
        setLoadingConversations(false);
      }
    },
    [agentDetails?._id, platformId, toast]
  );

  // Load messages for selected conversation
  const fetchMessages = useCallback(
    async (conversationId, isManualRefresh = false) => {
      if (!conversationId) return;
      if (!isManualRefresh) {
        setMessages([]);
      }
      setLoadingMessages(true);
      try {
        const res = await getInstagramConversationMessagesApi(conversationId, {
          refresh: isManualRefresh,
        });
        if (res.data?.success) {
          setMessages(res.data.data || []);
        }
      } catch (err) {
        console.error("Failed to load Instagram messages:", err);
      } finally {
        setLoadingMessages(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (selectedConversation?.id) {
      fetchMessages(selectedConversation.id);
    } else {
      setMessages([]);
    }
  }, [selectedConversation?.id, fetchMessages]);

  // Socket.IO real-time connection and room presence
  useEffect(() => {
    if (!accountId) return;

    const socketServerUrl = apiUrl || window.location.origin;
    const socket = io(socketServerUrl, {
      transports: ["websocket", "polling"],
      withCredentials: true,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("instagram:join-account-inbox", { accountId });
    });

    socket.on("instagram:new-message", (data) => {
      // Play audio chime
      playNotificationChime();

      // Append message if it belongs to selected conversation
      setSelectedConversation((currentSelected) => {
        if (
          currentSelected &&
          (currentSelected.id === data.conversationId ||
            currentSelected.participant?.id === data.senderId)
        ) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === data.messageId || (m.message === data.message && m.sender === "visitor"))) {
              return prev;
            }
            return [
              ...prev,
              {
                id: data.messageId || `msg_${Date.now()}`,
                sender: "visitor",
                message: data.message || "",
                createdAt: new Date(data.timestamp || Date.now()).toISOString(),
              },
            ];
          });
        }
        return currentSelected;
      });

      // Update snippet in conversation list
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === data.conversationId || c.participant?.id === data.senderId) {
            return {
              ...c,
              snippet: data.message || c.snippet,
              updatedTime: new Date().toISOString(),
              takeoverMode: data.takeoverMode !== undefined ? data.takeoverMode : c.takeoverMode,
            };
          }
          return c;
        })
      );
    });

    socket.on("instagram:message-sent", (data) => {
      setSelectedConversation((currentSelected) => {
        if (currentSelected && currentSelected.id === data.conversationId) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === data.id)) return prev;
            return [...prev, data];
          });
        }
        return currentSelected;
      });

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === data.conversationId) {
            return {
              ...c,
              snippet: data.message || c.snippet,
              updatedTime: new Date().toISOString(),
              takeoverMode: true,
            };
          }
          return c;
        })
      );
    });

    socket.on("instagram:takeover-changed", (data) => {
      setSelectedConversation((currentSelected) => {
        if (
          currentSelected &&
          (currentSelected.id === data.conversationId ||
            currentSelected.participant?.id === data.recipientId)
        ) {
          return { ...currentSelected, takeoverMode: data.takeoverMode };
        }
        return currentSelected;
      });

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === data.conversationId || c.participant?.id === data.recipientId) {
            return { ...c, takeoverMode: data.takeoverMode };
          }
          return c;
        })
      );
    });

    return () => {
      socket.emit("instagram:leave-account-inbox", { accountId });
      socket.disconnect();
    };
  }, [accountId]);

  // Handle send reply
  const handleSendReply = async (e) => {
    e?.preventDefault();
    if (!replyText.trim() || !selectedConversation || sendingReply) return;

    const textToSend = replyText.trim();
    const convId = selectedConversation.id;
    const recipientId = selectedConversation.participant?.id;

    if (!recipientId) {
      toast.error("Recipient ID not found for this conversation");
      return;
    }

    setSendingReply(true);
    try {
      const res = await sendInstagramReplyApi(convId, {
        text: textToSend,
        recipientId,
      });

      if (res.data?.success) {
        setReplyText("");
        // Optimistically append sent message if not already added by socket
        const sentData = res.data.data;
        setMessages((prev) => {
          if (prev.some((m) => m.id === sentData.id)) return prev;
          return [...prev, sentData];
        });

        // Update selected conversation takeover status
        setSelectedConversation((prev) => (prev ? { ...prev, takeoverMode: true } : prev));
      } else {
        toast.error(res.data?.message || "Failed to send reply");
      }
    } catch (err) {
      console.error("Failed to send reply:", err);
      toast.error(err.response?.data?.message || "Error sending message to Instagram");
    } finally {
      setSendingReply(false);
    }
  };

  // Handle toggle takeover
  const handleToggleTakeover = async () => {
    if (!selectedConversation || togglingTakeover) return;
    const currentMode = !!selectedConversation.takeoverMode;
    const targetMode = !currentMode;
    const recipientId = selectedConversation.participant?.id;

    if (!recipientId) return;

    setTogglingTakeover(true);
    try {
      const res = await toggleInstagramTakeoverApi(selectedConversation.id, {
        recipientId,
        enabled: targetMode,
      });

      if (res.data?.success) {
        setSelectedConversation((prev) => (prev ? { ...prev, takeoverMode: targetMode } : prev));
        setConversations((prev) =>
          prev.map((c) => (c.id === selectedConversation.id ? { ...c, takeoverMode: targetMode } : c))
        );
        toast.success(
          targetMode
            ? "Human Takeover engaged. AI auto-replies are paused for this chat."
            : "Handed over to AI assistant. Auto-replies resumed."
        );
      }
    } catch (err) {
      console.error("Failed to toggle takeover:", err);
      toast.error("Failed to update takeover status");
    } finally {
      setTogglingTakeover(false);
    }
  };

  // Handle update thread status in AI drawer (Open / Escalated / Closed)
  const handleUpdateStatus = async (newStatus) => {
    const threadId = selectedConversation?.aiThread?.threadId;
    if (!threadId) return;

    try {
      const res = await updateThreadStatusApi(threadId, newStatus);
      if (res.data?.success) {
        setSelectedConversation((prev) =>
          prev
            ? {
                ...prev,
                aiThread: { ...prev.aiThread, status: newStatus },
              }
            : prev
        );
        toast.success(`Conversation marked as ${newStatus}`);
      }
    } catch (err) {
      console.error("Failed to update status:", err);
      toast.error("Failed to update conversation status");
    }
  };

  // Filter conversations by search term
  const filteredConversations = conversations.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const username = (c.participant?.username || "").toLowerCase();
    const name = (c.participant?.name || "").toLowerCase();
    const snippet = (c.snippet || "").toLowerCase();
    return username.includes(q) || name.includes(q) || snippet.includes(q);
  });

  return (
    <div className="w-full h-[calc(100vh-4.25rem)] bg-[#080C14] text-[#F8FAFC] flex flex-col overflow-hidden">
      {/* TOP STATUS BAR */}
      <div className="h-14 px-4 sm:px-6 border-b border-white/10 flex items-center justify-between bg-[#0F172A]/80 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 via-pink-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-pink-500/20">
            <FiInstagram size={18} />
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold text-white tracking-tight">Instagram Direct Inbox</h1>
            <span className="hidden sm:inline-block text-xs px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/20 font-medium">
              Live Feed
            </span>
          </div>
        </div>
      </div>

      {/* MAIN 3-COLUMN CONTENT */}
      <div className="flex-1 flex overflow-hidden">
        {/* COLUMN 1: CONVERSATIONS LIST */}
        <div className="w-80 md:w-96 border-r border-white/10 flex flex-col bg-[#0F172A]/40 shrink-0">
          {/* Search & Refresh header */}
          <div className="p-3 border-b border-white/10 flex items-center gap-2">
            <div className="flex-1 relative flex items-center">
              <FiSearch className="absolute left-3 text-gray-400 w-3.5 h-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search user or message..."
                className="w-full pl-9 pr-3 py-1.5 bg-[#080C14] border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-pink-500/50 transition-colors"
              />
            </div>
            <button
              onClick={() => fetchConversations(true)}
              disabled={loadingConversations}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 transition-colors cursor-pointer"
              title="Refresh conversations from Instagram"
            >
              <FiRefreshCw
                className={`w-3.5 h-3.5 ${loadingConversations ? "animate-spin text-pink-400" : ""}`}
              />
            </button>
          </div>

          {/* Conversations Cards List */}
          <div className="flex-1 overflow-y-auto divide-y divide-white/5">
            {loadingConversations && conversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-400 flex flex-col items-center gap-2">
                <FiRefreshCw className="w-5 h-5 animate-spin text-pink-400" />
                <span>Loading Instagram conversations...</span>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-500 flex flex-col items-center gap-2">
                <FiMessageSquare className="w-6 h-6 text-gray-600" />
                <span>No conversations found</span>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = selectedConversation?.id === conv.id;
                const username = conv.participant?.username || "instagram_user";
                const isTakeover = !!conv.takeoverMode;
                const hasLead = conv.aiThread?.leadCaptured;

                return (
                  <div
                    key={conv.id}
                    onClick={() => setSelectedConversation(conv)}
                    className={`p-3.5 transition-all cursor-pointer flex items-start gap-3 relative group ${
                      isSelected
                        ? "bg-pink-500/10 border-l-4 border-l-pink-500"
                        : "hover:bg-white/[0.03]"
                    }`}
                  >
                    {/* Avatar */}
                    <div className="relative shrink-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-500 via-rose-500 to-amber-500 p-0.5 overflow-hidden">
                        <ParticipantAvatar
                          src={conv.participant?.profilePictureUrl}
                          name={username}
                          className="w-full h-full object-cover rounded-[10px]"
                          fallbackClassName="text-sm"
                        />
                      </div>
                      {isTakeover && (
                        <span
                          className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-500 border-2 border-[#080C14]"
                          title="Human Takeover Active"
                        />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold text-white truncate">
                            {conv.participant?.name || username}
                          </span>
                          <a
                            href={conv.participant?.profileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-gray-500 hover:text-pink-400 transition-colors shrink-0"
                            title={`Open @${username} on Instagram`}
                          >
                            <FiExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                        {conv.updatedTime && (
                          <span className="text-[10px] text-gray-500 shrink-0">
                            {formatMessageTimestamp(conv.updatedTime)}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-pink-300/80 truncate leading-tight mt-0.5">
                        @{username}
                      </p>

                      <p className="text-xs text-gray-400 line-clamp-1 mt-1 leading-snug">
                        {conv.snippet || "No messages"}
                      </p>

                      {/* Badges */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        {isTakeover ? (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                            <FiUser size={10} />
                            Human
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-400 border border-violet-500/30 flex items-center gap-1">
                            <FiZap size={10} />
                            AI Active
                          </span>
                        )}

                        {hasLead && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                            <FiAward size={10} />
                            Lead
                          </span>
                        )}

                        {conv.unreadCount > 0 && (
                          <span className="ml-auto text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-pink-500 text-white">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* COLUMN 2: CENTER CHAT STREAM & COMPOSER */}
        <div className="flex-1 flex flex-col bg-[#0B0F19] min-w-0">
          {selectedConversation ? (
            <>
              {/* Chat Header */}
              <div className="h-14 px-4 border-b border-white/10 flex items-center justify-between bg-[#0F172A]/60">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-pink-500 via-rose-500 to-amber-500 p-0.5 shrink-0 overflow-hidden">
                    <ParticipantAvatar
                      src={selectedConversation.participant?.profilePictureUrl}
                      name={selectedConversation.participant?.username || "U"}
                      className="w-full h-full object-cover rounded-[10px]"
                      fallbackClassName="text-xs"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {(() => {
                        const pUsername = selectedConversation.participant?.username;
                        const pUrl =
                          selectedConversation.participant?.profileUrl ||
                          (pUsername ? `https://www.instagram.com/${pUsername}/` : null);
                        return (
                          <>
                            <span className="text-sm font-bold text-white truncate">
                              @{pUsername || "user"}
                            </span>
                            {pUrl && (
                              <a
                                href={pUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-gray-400 hover:text-pink-400 transition-colors"
                                title="View profile on Instagram"
                              >
                                <FiExternalLink size={13} />
                              </a>
                            )}
                          </>
                        );
                      })()}
                    </div>
                    <span className="text-[11px] text-gray-400">
                      {selectedConversation.participant?.name || "Direct Message Thread"}
                    </span>
                  </div>
                </div>

                {/* Header Action Controls */}
                <div className="flex items-center gap-2.5">
                  {/* Human Takeover Mode Toggle Button */}
                  <button
                    type="button"
                    onClick={handleToggleTakeover}
                    disabled={togglingTakeover}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                      selectedConversation.takeoverMode
                        ? "bg-amber-500/20 border-amber-500/50 text-amber-300 shadow-md shadow-amber-500/10"
                        : "bg-white/5 border-white/15 text-gray-300 hover:bg-white/10"
                    }`}
                    title={
                      selectedConversation.takeoverMode
                        ? "Human takeover active. Click to handover back to AI."
                        : "AI automated. Click to engage human takeover."
                    }
                  >
                    {selectedConversation.takeoverMode ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                        <span>Human Mode</span>
                      </>
                    ) : (
                      <>
                        <FiZap className="w-3.5 h-3.5 text-violet-400" />
                        <span>AI Mode</span>
                      </>
                    )}
                  </button>

                  {/* Toggle AI Thread Drawer */}
                  <button
                    type="button"
                    onClick={() => setShowAiDrawer((prev) => !prev)}
                    className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                      showAiDrawer
                        ? "bg-pink-500/20 border-pink-500/40 text-pink-400"
                        : "bg-white/5 border-white/10 text-gray-400 hover:text-white"
                    }`}
                    title="Toggle AI Thread details"
                  >
                    <FiInfo size={16} />
                  </button>
                </div>
              </div>

              {/* Messages Stream */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
                {loadingMessages ? (
                  <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-gray-400">
                    <FiRefreshCw className="w-5 h-5 animate-spin text-pink-400" />
                    <span>Loading chat history...</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-16 text-center text-xs text-gray-500 flex flex-col items-center gap-2">
                    <FiMessageSquare className="w-8 h-8 text-gray-600" />
                    <p className="font-semibold text-gray-300">No messages in this conversation yet</p>
                    <p className="text-gray-500">Send a message below to start chatting directly.</p>
                  </div>
                ) : (
                  messages.map((m, idx) => {
                    const isAgent = m.sender === "agent";
                    const senderUsername =
                      m.senderUsername || selectedConversation.participant?.username || "user";
                    const senderName =
                      m.senderName || selectedConversation.participant?.name || "";
                    const senderAvatar =
                      m.senderAvatar || selectedConversation.participant?.profilePictureUrl;
                    const timeStr = formatMessageTimestamp(m.createdAt);

                    const emojiOnly = isEmojiOnly(m.message);
                    const attachments = Array.isArray(m.attachments) ? m.attachments : [];
                    const shares = Array.isArray(m.shares) ? m.shares : [];
                    const hasMedia = attachments.length > 0 || shares.length > 0 || Boolean(m.story);
                    const hasReactions = Array.isArray(m.reactions) && m.reactions.length > 0;

                    if (isAgent) {
                      return (
                        <div key={m.id || idx} className="flex flex-col items-end">
                          <div
                            className={`max-w-[80%] sm:max-w-[70%] ${
                              emojiOnly && !hasMedia
                                ? "text-3xl leading-snug px-1 py-0.5"
                                : "rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-md bg-gradient-to-r from-pink-600 to-violet-600 text-white rounded-tr-sm"
                            }`}
                          >
                            {m.message && <p className="whitespace-pre-wrap break-words">{m.message}</p>}
                            {hasMedia && (
                              <MessageMediaContent
                                attachments={attachments}
                                shares={shares}
                                story={m.story}
                              />
                            )}
                          </div>
                          {hasReactions && (
                            <div className="flex items-center gap-1 -mt-1.5 mr-2 px-1.5 py-0.5 rounded-full bg-[#0F172A] border border-white/15 text-xs shadow">
                              {m.reactions.map((r, rIdx) => (
                                <span key={rIdx}>{r.emoji}</span>
                              ))}
                            </div>
                          )}
                          <span className="text-[10px] text-gray-500 mt-1 px-1">
                            {timeStr}
                          </span>
                        </div>
                      );
                    }

                    return (
                      <div key={m.id || idx} className="flex items-start gap-2.5">
                        {/* Visitor Avatar / Initial */}
                        <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-pink-500 via-rose-500 to-amber-500 p-0.5 shrink-0 mt-0.5 overflow-hidden">
                          <ParticipantAvatar
                            src={senderAvatar}
                            name={senderUsername || senderName}
                            className="w-full h-full object-cover rounded-[6px]"
                            fallbackClassName="text-[10px]"
                          />
                        </div>

                        <div className="flex flex-col items-start max-w-[80%] sm:max-w-[70%]">
                          <div
                            className={
                              emojiOnly && !hasMedia
                                ? "text-3xl leading-snug px-1 py-0.5"
                                : "rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-md bg-[#1E293B] border border-white/10 text-gray-100 rounded-tl-sm"
                            }
                          >
                            {m.message && <p className="whitespace-pre-wrap break-words">{m.message}</p>}
                            {hasMedia && (
                              <MessageMediaContent
                                attachments={attachments}
                                shares={shares}
                                story={m.story}
                              />
                            )}
                          </div>
                          {hasReactions && (
                            <div className="flex items-center gap-1 -mt-1.5 ml-2 px-1.5 py-0.5 rounded-full bg-[#0F172A] border border-white/15 text-xs shadow">
                              {m.reactions.map((r, rIdx) => (
                                <span key={rIdx}>{r.emoji}</span>
                              ))}
                            </div>
                          )}

                          <span className="text-[10px] text-gray-500 mt-1 px-1">
                            {timeStr}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              {selectedConversation.takeoverMode ? (
                <form onSubmit={handleSendReply} className="p-3 bg-[#0F172A] border-t border-white/10 relative">
                  {showEmojiPicker && (
                    <div className="absolute bottom-16 left-4 z-30 p-2 rounded-2xl bg-[#0B1220] border border-white/15 shadow-2xl flex items-center gap-1.5">
                      {QUICK_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            setReplyText((prev) => `${prev}${emoji}`);
                            setShowEmojiPicker(false);
                          }}
                          className="w-8 h-8 rounded-xl hover:bg-white/10 flex items-center justify-center text-base transition-transform hover:scale-110 cursor-pointer"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-2 bg-[#080C14] border border-white/10 rounded-2xl p-1.5 focus-within:border-pink-500/50 transition-colors">
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker((prev) => !prev)}
                      className="p-2 rounded-xl text-gray-400 hover:text-amber-300 hover:bg-white/5 transition-colors cursor-pointer text-sm"
                      title="Insert emoji"
                    >
                      😊
                    </button>
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Reply to @${selectedConversation.participant?.username || "user"}...`}
                      disabled={sendingReply}
                      className="flex-1 bg-transparent border-none text-xs text-white placeholder-gray-500 px-2 py-1.5 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!replyText.trim() || sendingReply}
                      className="p-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-500 hover:from-pink-400 hover:to-violet-400 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md shadow-pink-500/20 cursor-pointer"
                      title="Send message"
                    >
                      <FiSend size={14} className={sendingReply ? "animate-pulse" : ""} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between px-1.5 mt-1.5 text-[10px] text-gray-500">
                    <span>Press Enter to send</span>
                    <span className="text-amber-400/80">Human Mode active</span>
                  </div>
                </form>
              ) : (
                <div className="p-3 bg-[#0F172A] border-t border-white/10">
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/25">
                    <div className="flex items-center gap-2.5 text-xs text-amber-200">
                      <FiZap className="w-4 h-4 text-violet-400 shrink-0" />
                      <span>Enable Human Mode above to send manual replies</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleTakeover}
                      disabled={togglingTakeover}
                      className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {togglingTakeover ? "Switching..." : "Enable Human Mode"}
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-500">
              <FiInstagram className="w-12 h-12 text-pink-500/20 mb-3" />
              <h3 className="text-sm font-bold text-gray-300">Select an Instagram Conversation</h3>
              <p className="text-xs text-gray-500 max-w-sm mt-1">
                Choose a conversation from the left to view the live chat history and respond directly.
              </p>
            </div>
          )}
        </div>

        {/* COLUMN 3: COLLAPSIBLE AI THREAD DRAWER (Task 55) */}
        <AnimatePresence>
          {showAiDrawer && selectedConversation && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="border-l border-white/10 bg-[#0F172A]/70 flex flex-col overflow-y-auto shrink-0"
            >
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
                  <FiZap className="text-violet-400 w-3.5 h-3.5" />
                  <span>AI Thread Details</span>
                </div>
              </div>

              <div className="p-4 space-y-5 text-xs">
                {/* AI Agent Info */}
                <div>
                  <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-2">
                    Assigned Agent
                  </span>
                  <div className="p-3 rounded-xl bg-white/[0.02] border border-white/10 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-violet-500/20 text-violet-400 flex items-center justify-center font-bold">
                      {selectedConversation.aiThread?.agent?.avatar || "AI"}
                    </div>
                    <div>
                      <p className="font-bold text-white">
                        {selectedConversation.aiThread?.agent?.name || agentDetails?.name || "AI Assistant"}
                      </p>
                      <p className="text-[10px] text-gray-400">
                        {selectedConversation.aiThread?.agent?.role || agentDetails?.role || "Support Agent"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Conversation Status */}
                <div>
                  <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-2">
                    Conversation Status
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {["open", "escalated", "closed"].map((st) => {
                      const currentStatus = selectedConversation.aiThread?.status || "open";
                      const isActive = currentStatus === st;

                      return (
                        <button
                          key={st}
                          onClick={() => handleUpdateStatus(st)}
                          className={`py-1.5 px-2 rounded-lg capitalize font-semibold text-[11px] border transition-colors cursor-pointer ${
                            isActive
                              ? "bg-pink-500/20 text-pink-400 border-pink-500/40"
                              : "bg-white/[0.02] text-gray-400 border-white/10 hover:bg-white/[0.05]"
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Lead Capture Status */}
                <div>
                  <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-2">
                    Lead Status
                  </span>
                  <div className="p-3 rounded-xl bg-white/[0.02] border border-white/10 flex items-center justify-between">
                    <span className="text-gray-300">Lead Captured</span>
                    {selectedConversation.aiThread?.leadCaptured ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        Verified
                      </span>
                    ) : (
                      <span className="text-[10px] text-gray-500">None</span>
                    )}
                  </div>
                </div>

                {/* Conversation Summary (Clean overview, no internal memory) */}
                <div>
                  <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-2">
                    Conversation Overview
                  </span>
                  <div className="p-3 rounded-xl bg-white/[0.02] border border-white/10 text-gray-300 leading-relaxed text-[11px]">
                    {selectedConversation.aiThread?.lastMessageSummary ||
                      selectedConversation.snippet ||
                      "No summary available yet for this thread."}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

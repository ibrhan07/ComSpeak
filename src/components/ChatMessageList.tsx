import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  Download,
  Smile,
  Reply,
  CheckCheck,
  Code,
  Music,
  Video,
  Copy,
  Check,
  PhoneCall,
  ExternalLink,
} from 'lucide-react';
import { ChatMessage, FileAttachment } from '../types';

interface ChatMessageListProps {
  messages: ChatMessage[];
  currentUserId: string;
  onAddReaction: (messageId: string, emoji: string) => void;
  onReplyTo: (message: ChatMessage) => void;
  onOpenFileViewer: (file: FileAttachment) => void;
}

const QUICK_EMOJIS = ['❤️', '👍', '😂', '🔥', '😮', '👏'];

export const ChatMessageList: React.FC<ChatMessageListProps> = ({
  messages,
  currentUserId,
  onAddReaction,
  onReplyTo,
  onOpenFileViewer,
}) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [activeReactionMsgId, setActiveReactionMsgId] = useState<string | null>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const formatTime = (ts: number) => {
    return new Date(ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const copyCodeToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  // Helper to render text with markdown code snippets or links
  const renderFormattedText = (content: string) => {
    if (content.startsWith('```') && content.endsWith('```')) {
      const codeText = content.slice(3, -3).trim();
      const codeId = 'code_' + Math.random().toString(36).substring(2, 7);
      return (
        <div className="my-2 bg-slate-950/80 border border-slate-800 rounded-xl p-3 font-mono text-xs overflow-x-auto text-emerald-300 relative group">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800/80 text-slate-400 text-[10px]">
            <span className="flex items-center gap-1">
              <Code className="w-3 h-3 text-emerald-400" /> Kod Bloğu
            </span>
            <button
              type="button"
              onClick={() => copyCodeToClipboard(codeText, codeId)}
              className="hover:text-slate-200 transition flex items-center gap-1"
            >
              {copiedCodeId === codeId ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedCodeId === codeId ? 'Kopyalandı' : 'Kopyala'}</span>
            </button>
          </div>
          <pre>{codeText}</pre>
        </div>
      );
    }

    return <p className="whitespace-pre-wrap break-words leading-relaxed">{content}</p>;
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-slate-800">
      {messages.length === 0 && (
        <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500 space-y-2">
          <div className="w-16 h-16 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-2xl text-indigo-400 mb-2">
            💬
          </div>
          <p className="text-sm font-semibold text-slate-300">Henüz mesaj yok</p>
          <p className="text-xs text-slate-500 max-w-xs">
            Yazışmaya başlayın, dosya sürükleyip bırakın veya yukarıdaki butondan sesli görüşme başlatın.
          </p>
        </div>
      )}

      {messages.map((msg) => {
        const isMe = msg.senderId === currentUserId;
        const isSystem = msg.type === 'system';
        const isCallLog = msg.type === 'call_log';

        if (isSystem) {
          return (
            <div key={msg.id} className="flex justify-center my-3">
              <span className="text-[11px] font-medium bg-slate-800/60 border border-slate-700/50 text-slate-400 px-3 py-1 rounded-full shadow-sm text-center">
                {msg.content}
              </span>
            </div>
          );
        }

        if (isCallLog) {
          return (
            <div key={msg.id} className="flex justify-center my-3">
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-950/40 border border-indigo-500/30 text-indigo-300 text-xs font-medium">
                <PhoneCall className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                <span>{msg.content}</span>
              </div>
            </div>
          );
        }

        return (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className={`flex items-end gap-2.5 group relative ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
          >
            {/* Sender Avatar */}
            {!isMe && (
              <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700/60 flex items-center justify-center text-base shrink-0 shadow-sm">
                {msg.senderAvatar || '👤'}
              </div>
            )}

            {/* Message Bubble Container */}
            <div className={`max-w-[82%] sm:max-w-[70%] space-y-1 relative`}>
              {/* Sender Name (Only for incoming) */}
              {!isMe && (
                <span className="text-[11px] font-medium text-slate-400 ml-1 block">
                  {msg.senderName}
                </span>
              )}

              {/* Reply To Preview Box */}
              {msg.replyTo && (
                <div
                  className={`text-xs px-3 py-1.5 rounded-xl border-l-2 mb-1 ${
                    isMe
                      ? 'bg-indigo-950/60 border-indigo-400 text-indigo-200'
                      : 'bg-slate-800/80 border-slate-500 text-slate-300'
                  }`}
                >
                  <span className="font-semibold block text-[10px] text-slate-400">
                    {msg.replyTo.senderName} yanıtlandı
                  </span>
                  <p className="truncate text-xs italic opacity-90">{msg.replyTo.content}</p>
                </div>
              )}

              {/* Main Message Bubble */}
              <div
                className={`p-3.5 rounded-2xl text-sm shadow-sm relative group/bubble ${
                  isMe
                    ? 'bg-indigo-600 text-white rounded-br-none'
                    : 'bg-slate-800 border border-slate-700/70 text-slate-100 rounded-bl-none'
                }`}
              >
                {/* 1. Text Content */}
                {msg.content && renderFormattedText(msg.content)}

                {/* 2. File Attachment View */}
                {msg.file && (
                  <div className="mt-2">
                    {/* Image Attachment */}
                    {msg.type === 'image' && (
                      <div className="relative overflow-hidden rounded-xl border border-slate-700/50 group/img">
                        <img
                          src={msg.file.url}
                          alt={msg.file.name}
                          className="max-h-64 w-full object-cover rounded-xl cursor-pointer hover:scale-105 transition duration-300"
                          onClick={() => onOpenFileViewer(msg.file!)}
                        />
                        <button
                          type="button"
                          onClick={() => onOpenFileViewer(msg.file!)}
                          className="absolute bottom-2 right-2 p-1.5 bg-slate-950/70 hover:bg-slate-900 rounded-lg text-white text-xs backdrop-blur-md transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Audio Attachment / Voice Note */}
                    {msg.type === 'audio' && (
                      <div className="p-2 bg-slate-900/60 border border-slate-700/50 rounded-xl space-y-1">
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                          <Music className="w-3.5 h-3.5 text-indigo-400" />
                          <span className="truncate">{msg.file.name}</span>
                        </div>
                        <audio controls src={msg.file.url} className="w-full h-8 mt-1 rounded-md" />
                      </div>
                    )}

                    {/* General File / Document Attachment */}
                    {msg.type === 'file' && (
                      <div className="p-3 bg-slate-900/60 border border-slate-700/60 rounded-xl flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 overflow-hidden">
                          <div className="w-9 h-9 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5 text-indigo-400" />
                          </div>
                          <div className="overflow-hidden text-left">
                            <p className="text-xs font-semibold text-slate-200 truncate">{msg.file.name}</p>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {formatFileSize(msg.file.size)}
                            </span>
                          </div>
                        </div>

                        <a
                          href={msg.file.url}
                          download={msg.file.name}
                          className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition shrink-0"
                          title="Dosyayı İndir"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* Timestamp & Read Status */}
                <div
                  className={`flex items-center justify-end gap-1 text-[10px] mt-1 ${
                    isMe ? 'text-indigo-200' : 'text-slate-400'
                  }`}
                >
                  <span>{formatTime(msg.timestamp)}</span>
                  {isMe && <CheckCheck className="w-3 h-3 text-indigo-200" />}
                </div>

                {/* Floating Quick Reaction & Reply Toolbar */}
                <div
                  className={`absolute top-0 -translate-y-1/2 opacity-0 group-hover/bubble:opacity-100 transition duration-200 flex items-center gap-1 bg-slate-900 border border-slate-700 px-2 py-1 rounded-full shadow-lg ${
                    isMe ? 'right-full mr-2' : 'left-full ml-2'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveReactionMsgId(activeReactionMsgId === msg.id ? null : msg.id)}
                    className="p-1 hover:text-indigo-400 text-slate-300 transition"
                    title="Tepki Ekle"
                  >
                    <Smile className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onReplyTo(msg)}
                    className="p-1 hover:text-indigo-400 text-slate-300 transition"
                    title="Yanıtla"
                  >
                    <Reply className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Reaction Picker Popup */}
                {activeReactionMsgId === msg.id && (
                  <div className="absolute z-30 bottom-full mb-1 left-0 bg-slate-900 border border-slate-700 rounded-2xl p-1.5 shadow-2xl flex items-center gap-1">
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          onAddReaction(msg.id, emoji);
                          setActiveReactionMsgId(null);
                        }}
                        className="w-7 h-7 hover:bg-slate-800 rounded-lg flex items-center justify-center text-sm transition"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Message Reactions Badges */}
              {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                <div className={`flex items-center gap-1 flex-wrap ${isMe ? 'justify-end' : 'justify-start'}`}>
                  {Object.entries(msg.reactions).map(([emoji, users]) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => onAddReaction(msg.id, emoji)}
                      className="px-2 py-0.5 rounded-full bg-slate-800/90 border border-slate-700 text-xs text-slate-200 flex items-center gap-1 shadow-sm hover:border-indigo-500 transition"
                    >
                      <span>{emoji}</span>
                      <span className="text-[10px] font-mono text-slate-400">{(users as string[]).length}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        );
      })}

      <div ref={bottomRef} />
    </div>
  );
};

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Folder, Users, Copy, Check, FileText, Download, ShieldCheck, Sparkles, ExternalLink } from 'lucide-react';
import { RoomState, FileAttachment } from '../types';

interface SidebarInfoProps {
  isOpen: boolean;
  onClose: () => void;
  room: RoomState | null;
  currentUserId: string;
  onOpenFileViewer: (file: FileAttachment) => void;
}

export const SidebarInfo: React.FC<SidebarInfoProps> = ({
  isOpen,
  onClose,
  room,
  currentUserId,
  onOpenFileViewer,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Extract all shared files from messages
  const sharedFiles: FileAttachment[] = [];
  if (room?.messages) {
    room.messages.forEach((msg) => {
      if (msg.file) {
        sharedFiles.push(msg.file);
      }
    });
  }

  const copyInvite = () => {
    if (!room?.id) return;
    const url = `${window.location.origin}?room=${room.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm" onClick={onClose} />

      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-sm bg-slate-900 border-l border-slate-800 p-5 shadow-2xl flex flex-col text-slate-100 overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <h3 className="text-base font-bold flex items-center gap-2">
            <Folder className="w-5 h-5 text-indigo-400" />
            <span>Oda & Dosya Detayları</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-xl transition text-slate-400 hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Room Info & Invite Card */}
        <div className="my-4 p-4 bg-slate-800/60 border border-slate-700/60 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 font-medium">Oda Kodu</span>
              <p className="text-sm font-mono font-bold text-indigo-300">#{room?.id}</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>

          <button
            type="button"
            onClick={copyInvite}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-md"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Bağlantı Kopyalandı!' : 'Davet Bağlantısını Kopyala'}</span>
          </button>
        </div>

        {/* Participants List */}
        <div className="space-y-3 mb-6">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-indigo-400" />
             Katılımcılar ({room?.participants.length || 0})
          </h4>

          <div className="space-y-2">
            {room?.participants.map((p) => (
              <div
                key={p.id}
                className="p-2.5 bg-slate-800/40 border border-slate-800 rounded-xl flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-lg">
                    {p.avatar}
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-200 block">
                      {p.name} {p.id === currentUserId && '(Siz)'}
                    </span>
                    <span className="text-[10px] text-emerald-400">Çevrimiçi</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Shared Media / Files Gallery */}
        <div className="space-y-3 flex-1">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Folder className="w-3.5 h-3.5 text-indigo-400" />
             Paylaşılan Dosyalar ({sharedFiles.length})
          </h4>

          {sharedFiles.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 bg-slate-800/30 border border-slate-800 rounded-2xl">
              Bu odada henüz dosya paylaşılmadı.
            </div>
          ) : (
            <div className="space-y-2">
              {sharedFiles.map((file) => (
                <div
                  key={file.id}
                  className="p-2.5 bg-slate-800/50 border border-slate-700/60 rounded-xl flex items-center justify-between gap-2 hover:border-indigo-500/50 transition"
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span className="text-xs text-slate-200 truncate">{file.name}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {file.type.startsWith('image/') && (
                      <button
                        type="button"
                        onClick={() => onOpenFileViewer(file)}
                        className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-300 transition"
                        title="Önizle"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <a
                      href={file.url}
                      download={file.name}
                      className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition"
                      title="İndir"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.aside>
    </AnimatePresence>
  );
};

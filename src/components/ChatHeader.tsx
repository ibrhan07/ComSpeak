import React, { useState } from 'react';
import { Phone, Copy, Check, Users, Folder, LogOut, Radio, Volume2 } from 'lucide-react';
import { RoomState, CallStatus } from '../types';

interface ChatHeaderProps {
  room: RoomState | null;
  currentUserId: string;
  connectionStatus: 'idle' | 'connecting' | 'connected' | 'error';
  callStatus: CallStatus;
  onStartCall: () => void;
  onSendGeneralCall?: () => void;
  onToggleSidebar: () => void;
  onLeaveRoom: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  room,
  currentUserId,
  connectionStatus,
  callStatus,
  onStartCall,
  onSendGeneralCall,
  onToggleSidebar,
  onLeaveRoom,
}) => {
  const [copied, setCopied] = useState(false);
  const [showActiveUsers, setShowActiveUsers] = useState(false);

  const participants = room?.participants || [];
  const participantsCount = participants.length;
  const partner = participants.find((p) => p.id !== currentUserId);

  const copyRoomLink = () => {
    if (!room?.id) return;
    const url = `${window.location.origin}?room=${room.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <header className="bg-zinc-900/90 backdrop-blur-md border-b border-zinc-800 px-4 py-3 flex items-center justify-between z-20 shrink-0">
      {/* Left: Room Info & Partner Status */}
      <div className="flex items-center gap-3">
        {/* Partner Avatar or Room Icon */}
        <div className="relative">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-xl shadow-md text-white font-bold">
            {partner ? partner.avatar : '🌐'}
          </div>
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-zinc-900 ${
              participantsCount > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
            }`}
          />
        </div>

        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-zinc-100 flex items-center gap-1.5">
              {room?.id === 'GENEL' ? 'Genel Sohbet & Lobi' : partner ? partner.name : room?.name || 'Sohbet Odası'}
            </h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 font-mono font-medium">
              #{room?.id}
            </span>
          </div>

          <div className="relative flex items-center gap-2 text-xs text-zinc-400 mt-0.5">
            {/* Active Users Badge Button */}
            <button
              type="button"
              onClick={() => setShowActiveUsers(!showActiveUsers)}
              className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-medium transition cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>{participantsCount} Aktif Kişi Çevrimiçi</span>
            </button>

            {/* Active Users Popover */}
            {showActiveUsers && (
              <div className="absolute top-6 left-0 z-30 w-56 bg-zinc-900 border border-zinc-700/80 rounded-2xl shadow-2xl p-3 space-y-2 text-zinc-200 animate-fade-in">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-800 pb-1.5 flex items-center justify-between">
                  <span>Odada Bulunanlar</span>
                  <span className="text-emerald-400 font-mono">{participantsCount}</span>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {participants.map((p) => (
                    <div key={p.id} className="flex items-center gap-2 p-1.5 bg-zinc-800/40 rounded-xl text-xs">
                      <span className="text-base">{p.avatar}</span>
                      <span className="font-semibold truncate">
                        {p.name} {p.id === currentUserId && '(Siz)'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right: Actions (Genel Çağrı, Voice Call, Copy Link, Files Drawer, Leave) */}
      <div className="flex items-center gap-2">
        {/* Genel Çağrı Yap Button */}
        {onSendGeneralCall && (
          <button
            type="button"
            onClick={onSendGeneralCall}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-xs text-white font-bold shadow-md transition active:scale-95"
            title="Tüm odaya Genel Çağrı Gönder"
          >
            <Radio className="w-3.5 h-3.5 text-rose-200 animate-pulse" />
            <span className="hidden sm:inline">Genel Çağrı Yap</span>
          </button>
        )}

        {/* Copy Invite Link */}
        <button
          type="button"
          onClick={copyRoomLink}
          className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700/80 text-xs text-zinc-200 border border-zinc-700/60 font-medium transition"
          title="Davet Bağlantısını Kopyala"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-indigo-400" />}
          <span>{copied ? 'Kopyalandı!' : 'Davet Et'}</span>
        </button>

        {/* Start Voice Call Button */}
        <button
          type="button"
          onClick={onStartCall}
          disabled={callStatus !== 'idle'}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold shadow-md transition ${
            callStatus === 'connected'
              ? 'bg-emerald-600 text-white animate-pulse'
              : callStatus === 'outgoing' || callStatus === 'incoming'
              ? 'bg-amber-600 text-white animate-bounce'
              : 'bg-emerald-600/90 hover:bg-emerald-500 text-white active:scale-95'
          }`}
          title="Sesli Arama Başlat"
        >
          <Phone className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">
            {callStatus === 'connected'
              ? 'Arama Devam Ediyor'
              : callStatus === 'outgoing'
              ? 'Aranıyor...'
              : callStatus === 'incoming'
              ? 'Arama Var!'
              : 'Sesli Arama'}
          </span>
        </button>

        {/* Sidebar Files Toggle */}
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
          title="Paylaşılan Dosyalar & Detaylar"
        >
          <Folder className="w-4 h-4 text-indigo-400" />
        </button>

        {/* Leave Room */}
        <button
          type="button"
          onClick={onLeaveRoom}
          className="p-2.5 rounded-xl bg-zinc-800 hover:bg-rose-950/50 hover:text-rose-400 text-zinc-400 transition"
          title="Odadan Ayrıl"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Users, ArrowRight, Copy, Check, ShieldCheck, MessageSquareText, PhoneCall, Radio, RefreshCw, LogIn } from 'lucide-react';

interface ActiveRoomInfo {
  id: string;
  name: string;
  createdAt: number;
  activeCallStatus: string;
  participantCount: number;
  participants: { id: string; name: string; avatar: string }[];
}

interface JoinRoomModalProps {
  userName: string;
  userAvatar: string;
  onUpdateProfile: (name: string, avatar: string) => void;
  onJoinRoom: (roomId: string) => void;
}

const AVATARS = ['😊', '🦊', '🚀', '🐱', '🐼', '🦁', '⚡', '🌟', '🎧', '👾', '🔥', '🎨'];

export const JoinRoomModal: React.FC<JoinRoomModalProps> = ({
  userName,
  userAvatar,
  onUpdateProfile,
  onJoinRoom,
}) => {
  const [nameInput, setNameInput] = useState(userName);
  const [selectedAvatar, setSelectedAvatar] = useState(userAvatar);
  const [roomInput, setRoomInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [activeRooms, setActiveRooms] = useState<ActiveRoomInfo[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  // Fetch active rooms list
  const fetchActiveRooms = async () => {
    setLoadingRooms(true);
    try {
      const res = await fetch('/api/rooms');
      if (res.ok) {
        const data = await res.json();
        setActiveRooms(data.rooms || []);
      }
    } catch (e) {
      console.error('Failed to fetch rooms', e);
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    fetchActiveRooms();
    const interval = setInterval(fetchActiveRooms, 5000);
    return () => clearInterval(interval);
  }, []);

  const generateNewRoomId = () => {
    const randomCode = 'DUO-' + Math.floor(1000 + Math.random() * 9000);
    setRoomInput(randomCode);
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    const finalRoom = roomInput.trim() || 'GENEL';
    const finalName = nameInput.trim() || 'Kullanıcı';
    onUpdateProfile(finalName, selectedAvatar);
    onJoinRoom(finalRoom);
  };

  const handleQuickJoin = (targetRoomId: string) => {
    const finalName = nameInput.trim() || 'Kullanıcı';
    onUpdateProfile(finalName, selectedAvatar);
    onJoinRoom(targetRoomId);
  };

  const copyGeneratedRoom = () => {
    if (!roomInput) return;
    navigator.clipboard.writeText(window.location.origin + '?room=' + roomInput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 backdrop-blur-md p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden text-zinc-100 my-auto"
      >
        {/* Top Header Banner */}
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-6 text-center relative">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-white mb-2">
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            <span>Canlı Sesli Sohbet & Genel Çağrı Lobi</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">DuoChat & Voice</h1>
          <p className="text-sm text-indigo-100 mt-1">
            İstediğiniz odaya girin, genel çağrı yapın ve aktif kişilerle konuşun
          </p>
        </div>

        {/* Content Form */}
        <form onSubmit={handleStart} className="p-6 space-y-6">
          {/* Avatar & Name Selector */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Profiliniz
            </label>
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-zinc-800 border-2 border-indigo-500/50 flex items-center justify-center text-3xl shadow-inner shrink-0">
                {selectedAvatar}
              </div>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Adınızı girin..."
                maxLength={25}
                className="w-full px-4 py-3 bg-zinc-800/80 border border-zinc-700/80 rounded-2xl text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-sm transition"
              />
            </div>

            {/* Avatar Grid */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 scrollbar-none">
              {AVATARS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setSelectedAvatar(emoji)}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 transition ${
                    selectedAvatar === emoji
                      ? 'bg-indigo-600 border-2 border-white text-white scale-110 shadow-lg'
                      : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <hr className="border-zinc-800" />

          {/* Active Public Rooms Section (İsteyen odaya girebilsin & Aktif Kişiler) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                <span>Aktif Odalar & Lobi ({activeRooms.length})</span>
              </label>

              <button
                type="button"
                onClick={fetchActiveRooms}
                className="text-xs text-zinc-400 hover:text-white transition flex items-center gap-1"
                title="Yenile"
              >
                <RefreshCw className={`w-3 h-3 ${loadingRooms ? 'animate-spin' : ''}`} />
                <span>Yenile</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 max-h-48 overflow-y-auto pr-1">
              {/* Default General Room if not present */}
              {!activeRooms.some((r) => r.id === 'GENEL') && (
                <div
                  onClick={() => handleQuickJoin('GENEL')}
                  className="p-3 bg-indigo-950/40 border border-indigo-500/40 hover:border-indigo-400 rounded-2xl flex items-center justify-between cursor-pointer group transition"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-600/30 text-indigo-300 flex items-center justify-center text-lg font-bold">
                      🌐
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white group-hover:text-indigo-300 transition">
                        Genel Sohbet & Lobi (#GENEL)
                      </h4>
                      <p className="text-[11px] text-zinc-400">Herkese açık ortak lobi odası</p>
                    </div>
                  </div>

                  <span className="px-3 py-1.5 bg-indigo-600 group-hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1 shadow transition">
                    <LogIn className="w-3.5 h-3.5" />
                    Katıl
                  </span>
                </div>
              )}

              {activeRooms.map((r) => (
                <div
                  key={r.id}
                  onClick={() => handleQuickJoin(r.id)}
                  className="p-3 bg-zinc-800/50 border border-zinc-700/60 hover:border-indigo-500/60 rounded-2xl flex items-center justify-between cursor-pointer group transition"
                >
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <div className="w-9 h-9 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-lg font-bold shrink-0">
                      {r.id === 'GENEL' ? '🌐' : '💬'}
                    </div>
                    <div className="truncate">
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-xs font-bold text-white group-hover:text-indigo-300 transition truncate">
                          {r.name || `Oda #${r.id}`}
                        </h4>
                        <span className="text-[10px] px-2 py-0.2 rounded-md bg-zinc-800 border border-zinc-700 font-mono text-zinc-300">
                          #{r.id}
                        </span>
                      </div>

                      {/* Active Participants display */}
                      <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 mt-0.5 truncate">
                        <span className="text-emerald-400 font-medium flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          {r.participantCount} Aktif Kişi
                        </span>
                        {r.participants.length > 0 && (
                          <span className="text-zinc-500 truncate">
                            ({r.participants.map((p) => p.name).join(', ')})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuickJoin(r.id);
                    }}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1 shadow shrink-0 transition"
                  >
                    <LogIn className="w-3 h-3" />
                    Katıl
                  </button>
                </div>
              ))}
            </div>
          </div>

          <hr className="border-zinc-800" />

          {/* Room Code Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Özel Oda Kodu Veya Bağlantı
              </label>
              <button
                type="button"
                onClick={generateNewRoomId}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" /> Rastgele Kod Üret
              </button>
            </div>

            <div className="relative flex items-center">
              <input
                type="text"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                placeholder="Örn: GENEL veya ODA-882"
                className="w-full px-4 py-3 bg-zinc-800/80 border border-zinc-700/80 rounded-2xl text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm tracking-wider uppercase transition pr-24"
              />
              {roomInput && (
                <button
                  type="button"
                  onClick={copyGeneratedRoom}
                  className="absolute right-2 px-3 py-1.5 bg-zinc-700 hover:bg-zinc-600 rounded-xl text-xs text-zinc-200 font-medium transition flex items-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold rounded-2xl shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition active:scale-[0.99]"
          >
            <span>Odaya Katıl & Sohbeti Başlat</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </motion.div>
    </div>
  );
};

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, PhoneOff, Mic, MicOff, Volume2, ShieldCheck, Activity } from 'lucide-react';
import { CallStatus } from '../types';

interface VoiceCallOverlayProps {
  callStatus: CallStatus;
  incomingCaller: { id: string; name: string; avatar: string } | null;
  isMuted: boolean;
  callDuration: number;
  onAccept: () => void;
  onReject: () => void;
  onEndCall: () => void;
  onToggleMute: () => void;
}

export const VoiceCallOverlay: React.FC<VoiceCallOverlayProps> = ({
  callStatus,
  incomingCaller,
  isMuted,
  callDuration,
  onAccept,
  onReject,
  onEndCall,
  onToggleMute,
}) => {
  if (callStatus === 'idle') return null;

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <AnimatePresence>
      {/* 1. Incoming Call Dialog Modal */}
      {callStatus === 'incoming' && incomingCaller && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center shadow-2xl space-y-6"
          >
            <div className="relative inline-block">
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-emerald-500 to-indigo-600 flex items-center justify-center text-5xl shadow-xl mx-auto animate-pulse">
                {incomingCaller.avatar}
              </div>
              <div className="absolute -inset-2 rounded-full border-2 border-emerald-500/50 animate-ping" />
            </div>

            <div>
              <h3 className="text-xl font-bold text-slate-100">{incomingCaller.name}</h3>
              <p className="text-sm text-emerald-400 font-medium mt-1 flex items-center justify-center gap-1.5">
                <Phone className="w-4 h-4 animate-bounce" />
                Sesli arama başlatıyor...
              </p>
            </div>

            <div className="flex items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={onReject}
                className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg transition active:scale-90"
                title="Aramayı Reddet"
              >
                <PhoneOff className="w-6 h-6" />
              </button>

              <button
                type="button"
                onClick={onAccept}
                className="w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 transition active:scale-90 animate-bounce"
                title="Aramayı Kabul Et"
              >
                <Phone className="w-6 h-6" />
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* 2. Outgoing Call Waiting Dialog */}
      {callStatus === 'outgoing' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center shadow-2xl space-y-6"
          >
            <div className="relative inline-block">
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-5xl shadow-xl mx-auto">
                📞
              </div>
              <div className="absolute -inset-3 rounded-full border-2 border-indigo-500/40 animate-ping" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-100">Sesli Arama Aranıyor</h3>
              <p className="text-xs text-slate-400 mt-1">
                Arkadaşınızın aramayı kabul etmesi bekleniyor...
              </p>
            </div>

            <button
              type="button"
              onClick={onEndCall}
              className="px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold shadow-lg transition active:scale-95 inline-flex items-center gap-2"
            >
              <PhoneOff className="w-4 h-4" />
              <span>Aramayı İptal Et</span>
            </button>
          </motion.div>
        </div>
      )}

      {/* 3. Connected Active Call Floating Banner */}
      {callStatus === 'connected' && (
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed top-16 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 border border-emerald-500/40 rounded-full px-5 py-2.5 shadow-2xl backdrop-blur-xl flex items-center gap-4 text-slate-100"
        >
          {/* Pulsing Audio Waves */}
          <div className="flex items-center gap-1 text-emerald-400">
            <span className="w-1 h-3 bg-emerald-400 rounded-full animate-pulse" />
            <span className="w-1 h-5 bg-emerald-400 rounded-full animate-pulse delay-75" />
            <span className="w-1 h-2 bg-emerald-400 rounded-full animate-pulse delay-150" />
          </div>

          <div className="text-left">
            <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
              <Activity className="w-3 h-3" /> Sesli Görüşme Aktif
            </div>
            <div className="text-xs font-mono font-bold text-slate-200">
              {formatDuration(callDuration)}
            </div>
          </div>

          {/* Mute Button */}
          <button
            type="button"
            onClick={onToggleMute}
            className={`p-2 rounded-full transition ${
              isMuted
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/50'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
            }`}
            title={isMuted ? 'Mikrofonu Aç' : 'Mikrofonu Sessize Al'}
          >
            {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* End Call Button */}
          <button
            type="button"
            onClick={onEndCall}
            className="p-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white shadow-md transition active:scale-90"
            title="Görüşmeyi Bitir"
          >
            <PhoneOff className="w-4 h-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, PhoneCall, X, Radio } from 'lucide-react';

interface GeneralCallBannerProps {
  alert: {
    senderId: string;
    senderName: string;
    senderAvatar: string;
    roomId: string;
    message: string;
    timestamp: number;
  } | null;
  onDismiss: () => void;
  onJoinCall: () => void;
}

export const GeneralCallBanner: React.FC<GeneralCallBannerProps> = ({
  alert,
  onDismiss,
  onJoinCall,
}) => {
  if (!alert) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20, scale: 0.95 }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4"
      >
        <div className="bg-gradient-to-r from-rose-900/90 via-indigo-900/90 to-purple-900/90 border border-rose-500/40 backdrop-blur-xl p-4 rounded-2xl shadow-2xl shadow-rose-950/50 text-white flex items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="relative shrink-0">
              <div className="w-12 h-12 rounded-2xl bg-rose-600/30 border border-rose-400/50 flex items-center justify-center text-2xl shadow-inner">
                {alert.senderAvatar}
              </div>
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-rose-500"></span>
              </span>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300 uppercase tracking-wider">
                <Radio className="w-3.5 h-3.5 text-rose-400 animate-spin" />
                <span>Genel Çağrı / Yayın</span>
              </div>
              <p className="text-sm font-semibold text-white mt-0.5">
                {alert.senderName} sizi sesli sohbet / görüşmeye çağırıyor!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onJoinCall();
                onDismiss();
              }}
              className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-lg transition active:scale-95"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Katıl</span>
            </button>

            <button
              type="button"
              onClick={onDismiss}
              className="p-2 hover:bg-white/10 rounded-xl text-slate-300 transition"
              title="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

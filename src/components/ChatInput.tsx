import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Mic, MicOff, Smile, X, Code, Loader2 } from 'lucide-react';
import { ChatMessage, FileAttachment } from '../types';

interface ChatInputProps {
  onSendMessage: (text: string, file?: FileAttachment, replyTo?: ChatMessage | null) => void;
  onUploadFile: (file: File) => Promise<FileAttachment | null>;
  onTriggerTyping: () => void;
  typingUsers: string[];
  replyToMessage: ChatMessage | null;
  onCancelReply: () => void;
}

const EMOJI_LIST = ['😊', '😂', '🔥', '👍', '❤️', '🎉', '🚀', '🙌', '✨', '💡', '😎', '🙏', '💯', '⚡'];

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  onUploadFile,
  onTriggerTyping,
  typingUsers,
  replyToMessage,
  onCancelReply,
}) => {
  const [text, setText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Handle textarea auto-height
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [text]);

  // Handle text input change
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    onTriggerTyping();
  };

  // Handle send message
  const handleSend = () => {
    if (!text.trim() && !isUploading) return;
    onSendMessage(text.trim(), undefined, replyToMessage);
    setText('');
    onCancelReply();
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // File selection
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setIsUploading(true);
    try {
      const uploadedFile = await onUploadFile(file);
      if (uploadedFile) {
        onSendMessage('', uploadedFile, replyToMessage);
      }
    } catch (err) {
      alert('Dosya yüklenemedi. Lütfen tekrar deneyin.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Voice Recording Note
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioFile = new File([audioBlob], `Ses_Kaydı_${Date.now()}.webm`, { type: 'audio/webm' });

        setIsUploading(true);
        try {
          const uploadedFile = await onUploadFile(audioFile);
          if (uploadedFile) {
            onSendMessage('🎤 Ses Mesajı', uploadedFile, replyToMessage);
          }
        } catch (err) {
          console.error('Audio upload error:', err);
        } finally {
          setIsUploading(false);
        }

        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);

      recordTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      alert('Mikrofon erişimi engellendi.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    }
  };

  const insertCodeBlock = () => {
    setText((prev) => prev + '\n```javascript\n// Kodunuzu buraya yazın\n```\n');
  };

  return (
    <div className="p-3 bg-slate-900 border-t border-slate-800 relative z-20 shrink-0">
      {/* Typing Indicator Bar */}
      {typingUsers.length > 0 && (
        <div className="text-xs text-indigo-400 font-medium px-2 py-1 mb-1 animate-pulse flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
          <span>{typingUsers.join(', ')} yazıyor...</span>
        </div>
      )}

      {/* Reply Preview Bar */}
      {replyToMessage && (
        <div className="flex items-center justify-between bg-slate-800/80 border border-indigo-500/30 rounded-xl px-3 py-2 mb-2 text-xs text-slate-300">
          <div className="overflow-hidden">
            <span className="text-indigo-400 font-semibold block text-[10px]">
              {replyToMessage.senderName} mesajı yanıtlanıyor
            </span>
            <p className="truncate text-slate-400">{replyToMessage.content}</p>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            className="p-1 hover:bg-slate-700 rounded-lg transition"
          >
            <X className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>
      )}

      {/* Voice Recording Active Bar */}
      {isRecording ? (
        <div className="flex items-center justify-between bg-rose-950/40 border border-rose-500/40 rounded-2xl p-3 text-rose-300">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
            <span className="text-xs font-mono font-bold">
              Ses Kaydediliyor ({recordingSeconds}s)...
            </span>
          </div>
          <button
            type="button"
            onClick={stopRecording}
            className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold shadow-md transition"
          >
            Gönder
          </button>
        </div>
      ) : (
        /* Normal Chat Input Row */
        <div className="flex items-end gap-2">
          {/* File Upload Button */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="p-3 bg-slate-800 hover:bg-slate-700/80 rounded-2xl text-slate-300 transition shrink-0 active:scale-95 disabled:opacity-50"
            title="Dosya veya Resim Yükle"
          >
            {isUploading ? (
              <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
            ) : (
              <Paperclip className="w-5 h-5 text-indigo-400" />
            )}
          </button>

          {/* Text Area Input */}
          <div className="flex-1 bg-slate-800/90 border border-slate-700/80 rounded-2xl px-3 py-2 flex items-center gap-2 relative focus-within:ring-2 focus-within:ring-indigo-500/50 transition">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              placeholder="Bir mesaj yazın..."
              rows={1}
              className="w-full bg-transparent text-slate-100 placeholder-slate-500 text-sm focus:outline-none resize-none leading-relaxed max-h-32 scrollbar-thin"
            />

            {/* Quick Actions (Emoji & Code Block) */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={insertCodeBlock}
                className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-emerald-400 transition"
                title="Kod Bloğu Ekle"
              >
                <Code className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-amber-400 transition"
                title="Emoji Ekle"
              >
                <Smile className="w-4 h-4" />
              </button>
            </div>

            {/* Emoji Picker Popover */}
            {showEmojiPicker && (
              <div className="absolute bottom-full mb-2 right-0 bg-slate-900 border border-slate-700 rounded-2xl p-2 shadow-2xl grid grid-cols-7 gap-1 z-30">
                {EMOJI_LIST.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      setText((prev) => prev + emoji);
                      setShowEmojiPicker(false);
                    }}
                    className="w-8 h-8 hover:bg-slate-800 rounded-lg flex items-center justify-center text-base transition"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Voice Record or Send Button */}
          {text.trim() ? (
            <button
              type="button"
              onClick={handleSend}
              className="p-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-2xl shadow-lg shadow-indigo-600/30 transition shrink-0 active:scale-95"
              title="Gönder"
            >
              <Send className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={startRecording}
              className="p-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-rose-400 rounded-2xl transition shrink-0 active:scale-95"
              title="Sesli Mesaj Kaydet"
            >
              <Mic className="w-5 h-5 text-rose-400" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

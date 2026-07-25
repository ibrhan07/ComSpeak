import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Download, FileText } from 'lucide-react';
import { FileAttachment } from '../types';

interface FileViewerModalProps {
  file: FileAttachment | null;
  onClose: () => void;
}

export const FileViewerModal: React.FC<FileViewerModalProps> = ({ file, onClose }) => {
  if (!file) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col"
        >
          {/* Header */}
          <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
            <div className="flex items-center gap-2 overflow-hidden">
              <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
              <span className="text-sm font-semibold text-slate-100 truncate">{file.name}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={file.url}
                download={file.name}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-md"
              >
                <Download className="w-3.5 h-3.5" />
                <span>İndir</span>
              </a>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Media View */}
          <div className="p-4 flex-1 flex items-center justify-center overflow-auto bg-slate-950">
            {file.type.startsWith('image/') ? (
              <img
                src={file.url}
                alt={file.name}
                className="max-h-[75vh] max-w-full object-contain rounded-2xl shadow-lg"
              />
            ) : file.type.startsWith('video/') ? (
              <video controls src={file.url} className="max-h-[75vh] max-w-full rounded-2xl" />
            ) : (
              <div className="p-8 text-center text-slate-400 space-y-3">
                <FileText className="w-12 h-12 text-indigo-400 mx-auto" />
                <p className="text-sm">{file.name} için önizleme desteklenmiyor.</p>
                <a
                  href={file.url}
                  download={file.name}
                  className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
                >
                  Dosyayı İndir
                </a>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

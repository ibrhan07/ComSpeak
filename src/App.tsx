import React, { useState, useEffect } from 'react';
import { useChatEngine } from './hooks/useChatEngine';
import { JoinRoomModal } from './components/JoinRoomModal';
import { ChatHeader } from './components/ChatHeader';
import { ChatMessageList } from './components/ChatMessageList';
import { ChatInput } from './components/ChatInput';
import { VoiceCallOverlay } from './components/VoiceCallOverlay';
import { GeneralCallBanner } from './components/GeneralCallBanner';
import { SidebarInfo } from './components/SidebarInfo';
import { FileViewerModal } from './components/FileViewerModal';
import { FileAttachment } from './types';
import { UploadCloud } from 'lucide-react';

export default function App() {
  const {
    userId,
    userName,
    userAvatar,
    updateProfile,
    roomId,
    room,
    connectionStatus,
    joinRoom,
    sendMessage,
    uploadFile,
    triggerTyping,
    typingUsers,
    addReaction,
    replyToMessage,
    setReplyToMessage,
    // Voice call & General call props
    callStatus,
    incomingCaller,
    isMuted,
    callDuration,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    generalCallAlert,
    sendGeneralCall,
    dismissGeneralCall,
  } = useChatEngine();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<FileAttachment | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Check URL query param for room code e.g. ?room=GENEL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam && !roomId) {
      joinRoom(roomParam.toUpperCase());
    }
  }, [joinRoom, roomId]);

  // Handle Drag and Drop files onto chat window
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      try {
        const uploaded = await uploadFile(file);
        if (uploaded) {
          sendMessage('', uploaded, replyToMessage);
        }
      } catch (err) {
        alert('Dosya sürükleyerek yüklenemedi.');
      }
    }
  };

  const handleLeaveRoom = () => {
    window.location.href = window.location.pathname;
  };

  return (
    <div
      className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans select-none antialiased relative overflow-hidden"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* General Call Alert Floating Banner */}
      <GeneralCallBanner
        alert={generalCallAlert}
        onDismiss={dismissGeneralCall}
        onJoinCall={startCall}
      />

      {/* 1. Join Room Modal (if not yet connected to a room) */}
      {!room ? (
        <JoinRoomModal
          userName={userName}
          userAvatar={userAvatar}
          onUpdateProfile={updateProfile}
          onJoinRoom={joinRoom}
        />
      ) : (
        /* 2. Main Chat Application Interface */
        <div className="flex-1 flex flex-col h-screen max-w-5xl mx-auto w-full bg-zinc-900/60 border-x border-zinc-800/80 shadow-2xl relative overflow-hidden">
          {/* Top Navigation Header */}
          <ChatHeader
            room={room}
            currentUserId={userId}
            connectionStatus={connectionStatus}
            callStatus={callStatus}
            onStartCall={startCall}
            onSendGeneralCall={sendGeneralCall}
            onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
            onLeaveRoom={handleLeaveRoom}
          />

          {/* Voice Call Floating Dialogs/Overlay */}
          <VoiceCallOverlay
            callStatus={callStatus}
            incomingCaller={incomingCaller}
            isMuted={isMuted}
            callDuration={callDuration}
            onAccept={acceptCall}
            onReject={rejectCall}
            onEndCall={endCall}
            onToggleMute={toggleMute}
          />

          {/* Chat Messages Feed Area */}
          <ChatMessageList
            messages={room.messages}
            currentUserId={userId}
            onAddReaction={addReaction}
            onReplyTo={(msg) => setReplyToMessage(msg)}
            onOpenFileViewer={(file) => setSelectedFile(file)}
          />

          {/* Bottom Chat Message Input Box */}
          <ChatInput
            onSendMessage={sendMessage}
            onUploadFile={uploadFile}
            onTriggerTyping={triggerTyping}
            typingUsers={typingUsers}
            replyToMessage={replyToMessage}
            onCancelReply={() => setReplyToMessage(null)}
          />

          {/* Drag & Drop File Upload Overlay */}
          {isDraggingFile && (
            <div className="absolute inset-0 z-50 bg-indigo-950/90 border-4 border-dashed border-indigo-500 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-fade-in">
              <UploadCloud className="w-16 h-16 text-indigo-400 mb-3 animate-bounce" />
              <h3 className="text-xl font-bold text-white">Dosyayı Bırakın</h3>
              <p className="text-sm text-indigo-200 mt-1">
                Dosyanız odaya anında yüklenip partnerinizle paylaşılacak.
              </p>
            </div>
          )}

          {/* Sidebar Info Drawer */}
          <SidebarInfo
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
            room={room}
            currentUserId={userId}
            onOpenFileViewer={(file) => setSelectedFile(file)}
          />

          {/* Lightbox File Viewer Modal */}
          <FileViewerModal
            file={selectedFile}
            onClose={() => setSelectedFile(null)}
          />
        </div>
      )}
    </div>
  );
}

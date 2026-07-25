export type MessageType = 'text' | 'file' | 'image' | 'audio' | 'system' | 'call_log';

export interface FileAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  url: string;
  thumbnailUrl?: string;
}

export interface Reaction {
  emoji: string;
  users: string[]; // user IDs or names
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  type: MessageType;
  content: string;
  file?: FileAttachment;
  timestamp: number;
  reactions?: Record<string, string[]>; // emoji -> array of user names
  readBy?: string[];
  replyTo?: {
    id: string;
    senderName: string;
    content: string;
  };
}

export interface UserParticipant {
  id: string;
  name: string;
  avatar: string;
  joinedAt: number;
  isMuted?: boolean;
  isInCall?: boolean;
}

export interface RoomState {
  id: string;
  name: string;
  createdAt: number;
  participants: UserParticipant[];
  messages: ChatMessage[];
  activeCall: {
    status: 'idle' | 'calling' | 'ongoing';
    startedBy?: string;
    startedAt?: number;
  };
}

export type CallStatus = 'idle' | 'outgoing' | 'incoming' | 'connected' | 'ended';

export interface WebRTCSignal {
  type: 'offer' | 'answer' | 'ice-candidate' | 'call-request' | 'call-accept' | 'call-reject' | 'call-end' | 'mute-toggle';
  senderId: string;
  roomId: string;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  isMuted?: boolean;
  timestamp?: number;
}

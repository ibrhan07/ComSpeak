import { useState, useEffect, useRef, useCallback } from 'react';
import { ChatMessage, FileAttachment, RoomState, WebRTCSignal, CallStatus, UserParticipant } from '../types';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

const AVATARS = ['😊', '🦊', '🚀', '🐱', '🐼', '🦁', '⚡', '🌟', '🎧', '👾', '🔥', '🎨'];

export function useChatEngine() {
  const [userId] = useState<string>(() => {
    const saved = localStorage.getItem('duo_chat_user_id');
    if (saved) return saved;
    const newId = 'user_' + Math.random().toString(36).substring(2, 9);
    localStorage.setItem('duo_chat_user_id', newId);
    return newId;
  });

  const [userName, setUserName] = useState<string>(() => {
    return localStorage.getItem('duo_chat_user_name') || 'Kullanıcı ' + Math.floor(Math.random() * 899 + 100);
  });

  const [userAvatar, setUserAvatar] = useState<string>(() => {
    return localStorage.getItem('duo_chat_user_avatar') || AVATARS[Math.floor(Math.random() * AVATARS.length)];
  });

  const [roomId, setRoomId] = useState<string>('');
  const [room, setRoom] = useState<RoomState | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [replyToMessage, setReplyToMessage] = useState<ChatMessage | null>(null);

  // Voice Call & General Call State
  const [callStatus, setCallStatus] = useState<CallStatus>('idle');
  const [incomingCaller, setIncomingCaller] = useState<{ id: string; name: string; avatar: string } | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [callDuration, setCallDuration] = useState<number>(0);
  const [generalCallAlert, setGeneralCallAlert] = useState<{
    senderId: string;
    senderName: string;
    senderAvatar: string;
    roomId: string;
    message: string;
    timestamp: number;
  } | null>(null);
  
  // Audio references
  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const ringtoneRef = useRef<HTMLAudioElement | null>(null);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const callTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Update user details
  const updateProfile = (name: string, avatar: string) => {
    setUserName(name);
    setUserAvatar(avatar);
    localStorage.setItem('duo_chat_user_name', name);
    localStorage.setItem('duo_chat_user_avatar', avatar);
  };

  // Helper to send WS payload
  const sendWsPayload = useCallback((type: string, payload: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, payload }));
    }
  }, []);

  // WebRTC Signal Helper
  const sendSignal = useCallback((signal: Partial<WebRTCSignal>) => {
    if (!roomId) return;
    sendWsPayload('webrtc_signal', {
      roomId,
      signal: {
        ...signal,
        senderId: userId,
        roomId,
      },
    });
  }, [roomId, sendWsPayload, userId]);

  // Clean peer connection
  const cleanupCall = useCallback(() => {
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }

    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }

    setCallStatus('idle');
    setIncomingCaller(null);
    setIsMuted(false);
    setCallDuration(0);
  }, []);

  // Setup PeerConnection
  const createPeerConnection = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close();
    }

    const pc = new RTCPeerConnection(ICE_SERVERS);

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal({
          type: 'ice-candidate',
          candidate: event.candidate.toJSON(),
        });
      }
    };

    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        if (!remoteAudioRef.current) {
          remoteAudioRef.current = new Audio();
          remoteAudioRef.current.autoplay = true;
        }
        remoteAudioRef.current.srcObject = event.streams[0];
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        cleanupCall();
      }
    };

    pcRef.current = pc;
    return pc;
  }, [cleanupCall, sendSignal]);

  // Start Voice Call (Outgoing)
  const startCall = async () => {
    if (!room || room.participants.length < 2) {
      alert('Sesli arama başlatmak için odaya ikinci bir kişinin katılması gerekiyor.');
      return;
    }

    try {
      setCallStatus('outgoing');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;

      const pc = createPeerConnection();
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      sendSignal({
        type: 'call-request',
        sdp: offer,
      });

      // Send call log message to chat
      sendMessage('☎️ Sesli arama başlatılıyor...', undefined, undefined, 'call_log');
    } catch (err) {
      console.error('Mic permission error:', err);
      alert('Mikrofon erişimi engellendi veya cihazınızda mikrofon bulunamadı.');
      cleanupCall();
    }
  };

  // Accept Incoming Call
  const acceptCall = async () => {
    if (!incomingCaller) return;

    try {
      setCallStatus('connected');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;

      const pc = createPeerConnection();
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      // We wait for the offer SDP from incomingCaller signal handled in socket event or set it if stored
      sendSignal({
        type: 'call-accept',
      });

      // Start call timer
      setCallDuration(0);
      callTimerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Accept call mic error:', err);
      alert('Mikrofon erişimine izin verilmedi.');
      rejectCall();
    }
  };

  // Reject Incoming Call
  const rejectCall = () => {
    sendSignal({ type: 'call-reject' });
    cleanupCall();
  };

  // End Ongoing Call
  const endCall = () => {
    sendSignal({ type: 'call-end' });
    cleanupCall();
  };

  // Toggle Mute
  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
        sendSignal({
          type: 'mute-toggle',
          isMuted: !audioTrack.enabled,
        });
      }
    }
  };

  // Connect to WebSocket and Join Room
  const joinRoom = useCallback((targetRoomId: string) => {
    if (!targetRoomId.trim()) return;

    setRoomId(targetRoomId);
    setConnectionStatus('connecting');

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    if (wsRef.current) {
      wsRef.current.close();
    }

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnectionStatus('connected');
      // Join Room Payload
      ws.send(
        JSON.stringify({
          type: 'join_room',
          payload: {
            roomId: targetRoomId,
            userId,
            userName,
            userAvatar,
          },
        })
      );
    };

    ws.onmessage = async (event) => {
      try {
        const { type, payload } = JSON.parse(event.data);

        switch (type) {
          case 'room_synced': {
            setRoom(payload);
            break;
          }

          case 'user_joined': {
            setRoom((prev) => {
              if (!prev) return null;
              return {
                ...prev,
                participants: payload.participants,
                messages: [...prev.messages, payload.systemMessage],
              };
            });
            break;
          }

          case 'user_left': {
            setRoom((prev) => {
              if (!prev) return null;
              return {
                ...prev,
                participants: payload.participants,
                messages: [...prev.messages, payload.systemMessage],
              };
            });
            break;
          }

          case 'new_message': {
            setRoom((prev) => {
              if (!prev) return null;
              // Avoid duplicate messages
              if (prev.messages.some((m) => m.id === payload.id)) return prev;
              return {
                ...prev,
                messages: [...prev.messages, payload],
              };
            });
            break;
          }

          case 'user_typing': {
            const { userId: typingUserId, userName: typingName, isTyping } = payload;
            if (typingUserId !== userId) {
              setTypingUsers((prev) => {
                if (isTyping) {
                  return prev.includes(typingName) ? prev : [...prev, typingName];
                } else {
                  return prev.filter((name) => name !== typingName);
                }
              });
            }
            break;
          }

          case 'reaction_updated': {
            const { messageId, reactions } = payload;
            setRoom((prev) => {
              if (!prev) return null;
              return {
                ...prev,
                messages: prev.messages.map((m) => (m.id === messageId ? { ...m, reactions } : m)),
              };
            });
            break;
          }

          case 'webrtc_signal': {
            const signal: WebRTCSignal = payload;
            if (signal.senderId === userId) return; // Skip own signals

            if (signal.type === 'call-request') {
              setIncomingCaller({
                id: signal.senderId,
                name: room?.participants.find((p) => p.id === signal.senderId)?.name || 'Arkadaşınız',
                avatar: room?.participants.find((p) => p.id === signal.senderId)?.avatar || '👤',
              });
              setCallStatus('incoming');

              // Store sdp offer if present
              if (signal.sdp && pcRef.current) {
                await pcRef.current.setRemoteDescription(new RTCSessionDescription(signal.sdp));
              }
            } else if (signal.type === 'call-accept') {
              setCallStatus('connected');
              // Start call timer
              setCallDuration(0);
              callTimerRef.current = setInterval(() => {
                setCallDuration((prev) => prev + 1);
              }, 1000);
            } else if (signal.type === 'call-reject') {
              alert('Arama reddedildi.');
              cleanupCall();
            } else if (signal.type === 'call-end') {
              cleanupCall();
            } else if (signal.type === 'offer') {
              if (pcRef.current) {
                await pcRef.current.setRemoteDescription(new RTCSessionDescription(signal.sdp!));
                const answer = await pcRef.current.createAnswer();
                await pcRef.current.setLocalDescription(answer);
                sendSignal({ type: 'answer', sdp: answer });
              }
            } else if (signal.type === 'answer') {
              if (pcRef.current) {
                await pcRef.current.setRemoteDescription(new RTCSessionDescription(signal.sdp!));
              }
            } else if (signal.type === 'ice-candidate') {
              if (pcRef.current && signal.candidate) {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(signal.candidate));
              }
            }
            break;
          }

          case 'general_call_alert': {
            setGeneralCallAlert(payload);
            // Play Web Audio chime sound
            try {
              const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
              if (AudioCtx) {
                const ctx = new AudioCtx();
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(587.33, ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3);
                gain.gain.setValueAtTime(0.3, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start();
                osc.stop(ctx.currentTime + 0.6);
              }
            } catch (e) {
              // Ignore audio context block
            }
            break;
          }
        }
      } catch (e) {
        console.error('WS event parse error:', e);
      }
    };

    ws.onerror = (err) => {
      console.error('WS Error:', err);
      setConnectionStatus('error');
    };

    ws.onclose = () => {
      setConnectionStatus('idle');
    };

  }, [userId, userName, userAvatar, sendSignal, cleanupCall, room?.participants]);

  // Send message function
  const sendMessage = (
    content: string,
    file?: FileAttachment,
    replyTo?: ChatMessage | null,
    type: 'text' | 'file' | 'image' | 'audio' | 'system' | 'call_log' = 'text'
  ) => {
    if (!roomId) return;

    let msgType = type;
    if (file) {
      if (file.type.startsWith('image/')) msgType = 'image';
      else if (file.type.startsWith('audio/')) msgType = 'audio';
      else msgType = 'file';
    }

    sendWsPayload('send_message', {
      roomId,
      message: {
        id: 'msg_' + Math.random().toString(36).substring(2, 9),
        type: msgType,
        content,
        file: file || null,
        replyTo: replyTo ? { id: replyTo.id, senderName: replyTo.senderName, content: replyTo.content } : null,
      },
    });

    setReplyToMessage(null);
  };

  // Upload file helper
  const uploadFile = async (file: File): Promise<FileAttachment | null> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = reader.result as string;
          const res = await fetch('/api/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              filename: file.name,
              fileType: file.type,
              fileData: base64,
            }),
          });

          if (!res.ok) throw new Error('Yükleme başarısız');
          const data = await res.json();
          resolve(data.file);
        } catch (err) {
          console.error(err);
          reject(err);
        }
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  };

  // Send typing status
  const triggerTyping = () => {
    if (!roomId) return;
    sendWsPayload('typing_status', { roomId, isTyping: true });

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      sendWsPayload('typing_status', { roomId, isTyping: false });
    }, 2000);
  };

  // Send reaction
  const addReaction = (messageId: string, emoji: string) => {
    if (!roomId) return;
    sendWsPayload('add_reaction', { roomId, messageId, emoji });
  };

  // Broadcast General Call
  const sendGeneralCall = useCallback((customMsg?: string) => {
    if (!roomId) return;
    sendWsPayload('general_call', {
      roomId,
      message: customMsg || `${userName} genel çağrı gönderdi!`,
    });
  }, [roomId, sendWsPayload, userName]);

  const dismissGeneralCall = useCallback(() => {
    setGeneralCallAlert(null);
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      cleanupCall();
      if (wsRef.current) wsRef.current.close();
    };
  }, [cleanupCall]);

  return {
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
  };
}

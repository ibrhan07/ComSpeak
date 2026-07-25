import express from "express";
import http from "http";
import path from "path";
import { WebSocketServer, WebSocket } from "ws";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import crypto from "crypto";

interface RoomState {
  id: string;
  name: string;
  createdAt: number;
  participants: Map<string, { id: string; name: string; avatar: string; joinedAt: number; ws: WebSocket }>;
  messages: any[];
  activeCallStatus: "idle" | "calling" | "ongoing";
}

const app = express();
const PORT = 3000;

// Enable JSON body parsing up to 50MB for file sharing
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// In-memory uploads directory
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Memory database for rooms and files metadata
const rooms = new Map<string, RoomState>();
const fileStore = new Map<string, { name: string; type: string; size: number; filepath: string }>();

// API Routes
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", activeRooms: rooms.size });
});

// Active rooms directory endpoint
app.get("/api/rooms", (_req, res) => {
  // Ensure default public room exists
  if (!rooms.has("GENEL")) {
    rooms.set("GENEL", {
      id: "GENEL",
      name: "Genel Sohbet & Lobi",
      createdAt: Date.now(),
      participants: new Map(),
      messages: [
        {
          id: crypto.randomUUID(),
          roomId: "GENEL",
          senderId: "system",
          senderName: "Sistem",
          senderAvatar: "🌐",
          type: "system",
          content: "Genel sohbet odasına hoş geldiniz! İsteyen herkes katılarak sohbet edebilir veya genel çağrı yapabilir.",
          timestamp: Date.now(),
        },
      ],
      activeCallStatus: "idle",
    });
  }

  const roomList = Array.from(rooms.values()).map((r) => ({
    id: r.id,
    name: r.name,
    createdAt: r.createdAt,
    activeCallStatus: r.activeCallStatus,
    participantCount: r.participants.size,
    participants: Array.from(r.participants.values()).map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      joinedAt: p.joinedAt,
    })),
  }));

  res.json({ rooms: roomList });
});

// File upload endpoint
app.post("/api/upload", (req, res) => {
  try {
    const { filename, fileType, fileData } = req.body; // fileData is base64 string
    if (!filename || !fileData) {
      return res.status(400).json({ error: "Eksik dosya verisi" });
    }

    const fileId = crypto.randomUUID();
    const cleanBase64 = fileData.replace(/^data:.*?;base64,/, "");
    const buffer = Buffer.from(cleanBase64, "base64");
    const safeFilename = `${fileId}-${path.basename(filename)}`;
    const filepath = path.join(UPLOADS_DIR, safeFilename);

    fs.writeFileSync(filepath, buffer);

    fileStore.set(fileId, {
      name: filename,
      type: fileType || "application/octet-stream",
      size: buffer.length,
      filepath,
    });

    const fileUrl = `/api/files/${fileId}`;
    return res.json({
      success: true,
      file: {
        id: fileId,
        name: filename,
        size: buffer.length,
        type: fileType || "application/octet-stream",
        url: fileUrl,
      },
    });
  } catch (error) {
    console.error("Upload error:", error);
    return res.status(500).json({ error: "Dosya yüklenirken bir hata oluştu" });
  }
});

// File download / view endpoint
app.get("/api/files/:fileId", (req, res) => {
  const fileId = req.params.fileId;
  const fileInfo = fileStore.get(fileId);

  if (!fileInfo || !fs.existsSync(fileInfo.filepath)) {
    return res.status(404).json({ error: "Dosya bulunamadı" });
  }

  res.setHeader("Content-Type", fileInfo.type);
  res.setHeader("Content-Disposition", `inline; filename="${encodeURIComponent(fileInfo.name)}"`);
  const stream = fs.createReadStream(fileInfo.filepath);
  stream.pipe(res);
});

// Create HTTP server
const server = http.createServer(app);

// Attach WebSocket server
const wss = new WebSocketServer({ server, path: "/ws" });

function broadcastToRoom(roomId: string, data: any, excludeWs?: WebSocket) {
  const room = rooms.get(roomId);
  if (!room) return;

  const payload = JSON.stringify(data);
  room.participants.forEach((p) => {
    if (p.ws !== excludeWs && p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(payload);
    }
  });
}

function getRoomPublicState(room: RoomState) {
  return {
    id: room.id,
    name: room.name,
    createdAt: room.createdAt,
    activeCallStatus: room.activeCallStatus,
    participants: Array.from(room.participants.values()).map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      joinedAt: p.joinedAt,
    })),
    messages: room.messages,
  };
}

wss.on("connection", (ws: WebSocket) => {
  let currentUser: { id: string; name: string; avatar: string; roomId: string } | null = null;

  ws.on("message", (rawMessage: string) => {
    try {
      const event = JSON.parse(rawMessage.toString());
      const { type, payload } = event;

      switch (type) {
        case "join_room": {
          const { roomId, userId, userName, userAvatar } = payload;
          if (!roomId || !userId) return;

          let room = rooms.get(roomId);
          if (!room) {
            room = {
              id: roomId,
              name: `Sohbet Odası #${roomId.slice(0, 6)}`,
              createdAt: Date.now(),
              participants: new Map(),
              messages: [
                {
                  id: crypto.randomUUID(),
                  roomId,
                  senderId: "system",
                  senderName: "Sistem",
                  senderAvatar: "🤖",
                  type: "system",
                  content: `Sohbet odası oluşturuldu. Arkadaşınızı davet etmek için Bağlantıyı Kopyalayın.`,
                  timestamp: Date.now(),
                },
              ],
              activeCallStatus: "idle",
            };
            rooms.set(roomId, room);
          }

          // Save participant
          currentUser = { id: userId, name: userName || "Kullanıcı", avatar: userAvatar || "👤", roomId };
          room.participants.set(userId, {
            id: userId,
            name: userName,
            avatar: userAvatar,
            joinedAt: Date.now(),
            ws,
          });

          // Send full room state to newly joined user
          ws.send(
            JSON.stringify({
              type: "room_synced",
              payload: getRoomPublicState(room),
            })
          );

          // Broadcast user joined to other participants in room
          broadcastToRoom(
            roomId,
            {
              type: "user_joined",
              payload: {
                user: { id: userId, name: userName, avatar: userAvatar, joinedAt: Date.now() },
                participants: Array.from(room.participants.values()).map((p) => ({
                  id: p.id,
                  name: p.name,
                  avatar: p.avatar,
                  joinedAt: p.joinedAt,
                })),
                systemMessage: {
                  id: crypto.randomUUID(),
                  roomId,
                  senderId: "system",
                  senderName: "Sistem",
                  senderAvatar: "🤖",
                  type: "system",
                  content: `${userName} odaya katıldı.`,
                  timestamp: Date.now(),
                },
              },
            },
            ws
          );
          break;
        }

        case "send_message": {
          if (!currentUser) return;
          const { roomId, message } = payload;
          const room = rooms.get(roomId);
          if (!room) return;

          const newMessage = {
            id: message.id || crypto.randomUUID(),
            roomId,
            senderId: currentUser.id,
            senderName: currentUser.name,
            senderAvatar: currentUser.avatar,
            type: message.type || "text",
            content: message.content || "",
            file: message.file || null,
            replyTo: message.replyTo || null,
            timestamp: Date.now(),
            reactions: {},
          };

          room.messages.push(newMessage);
          // Keep max 500 messages per room
          if (room.messages.length > 500) {
            room.messages.shift();
          }

          broadcastToRoom(roomId, {
            type: "new_message",
            payload: newMessage,
          });
          break;
        }

        case "typing_status": {
          if (!currentUser) return;
          const { roomId, isTyping } = payload;
          broadcastToRoom(
            roomId,
            {
              type: "user_typing",
              payload: {
                userId: currentUser.id,
                userName: currentUser.name,
                isTyping,
              },
            },
            ws
          );
          break;
        }

        case "add_reaction": {
          if (!currentUser) return;
          const { roomId, messageId, emoji } = payload;
          const room = rooms.get(roomId);
          if (!room) return;

          const msg = room.messages.find((m) => m.id === messageId);
          if (msg) {
            if (!msg.reactions) msg.reactions = {};
            if (!msg.reactions[emoji]) msg.reactions[emoji] = [];

            const index = msg.reactions[emoji].indexOf(currentUser.name);
            if (index >= 0) {
              msg.reactions[emoji].splice(index, 1);
              if (msg.reactions[emoji].length === 0) {
                delete msg.reactions[emoji];
              }
            } else {
              msg.reactions[emoji].push(currentUser.name);
            }

            broadcastToRoom(roomId, {
              type: "reaction_updated",
              payload: { messageId, reactions: msg.reactions },
            });
          }
          break;
        }

        case "webrtc_signal": {
          if (!currentUser) return;
          const { roomId, signal } = payload;
          // Forward WebRTC signals (offer, answer, candidate, call request/accept/reject) to the peer in room
          broadcastToRoom(
            roomId,
            {
              type: "webrtc_signal",
              payload: {
                ...signal,
                senderId: currentUser.id,
              },
            },
            ws
          );
          break;
        }

        case "call_status_change": {
          if (!currentUser) return;
          const { roomId, activeCallStatus } = payload;
          const room = rooms.get(roomId);
          if (room) {
            room.activeCallStatus = activeCallStatus;
            broadcastToRoom(roomId, {
              type: "call_status_updated",
              payload: { activeCallStatus },
            });
          }
          break;
        }

        case "general_call": {
          if (!currentUser) return;
          const { roomId, message } = payload;
          const targetRoomId = roomId || currentUser.roomId;
          const room = rooms.get(targetRoomId);

          const alertPayload = {
            senderId: currentUser.id,
            senderName: currentUser.name,
            senderAvatar: currentUser.avatar,
            roomId: targetRoomId,
            message: message || `${currentUser.name} genel çağrı yaptı!`,
            timestamp: Date.now(),
          };

          // Post a system message in the room
          if (room) {
            const systemMsg = {
              id: crypto.randomUUID(),
              roomId: targetRoomId,
              senderId: currentUser.id,
              senderName: currentUser.name,
              senderAvatar: currentUser.avatar,
              type: "system",
              content: `📢 GENEL ÇAĞRI: ${currentUser.name} herkesi sesli sohbete / görüşmeye davet ediyor!`,
              timestamp: Date.now(),
            };
            room.messages.push(systemMsg);
            broadcastToRoom(targetRoomId, {
              type: "new_message",
              payload: systemMsg,
            });
          }

          // Broadcast general_call_alert to room or globally
          if (room) {
            broadcastToRoom(targetRoomId, {
              type: "general_call_alert",
              payload: alertPayload,
            });
          } else {
            wss.clients.forEach((client) => {
              if (client.readyState === WebSocket.OPEN) {
                client.send(
                  JSON.stringify({
                    type: "general_call_alert",
                    payload: alertPayload,
                  })
                );
              }
            });
          }
          break;
        }

        default:
          break;
      }
    } catch (err) {
      console.error("WS message error:", err);
    }
  });

  ws.on("close", () => {
    if (currentUser) {
      const { roomId, id: userId, name: userName } = currentUser;
      const room = rooms.get(roomId);
      if (room) {
        room.participants.delete(userId);
        if (room.participants.size === 0) {
          // If room is empty, clear room after 10 minutes or keep minimal state
          setTimeout(() => {
            const currentRoom = rooms.get(roomId);
            if (currentRoom && currentRoom.participants.size === 0) {
              rooms.delete(roomId);
            }
          }, 600000);
        } else {
          broadcastToRoom(roomId, {
            type: "user_left",
            payload: {
              userId,
              participants: Array.from(room.participants.values()).map((p) => ({
                id: p.id,
                name: p.name,
                avatar: p.avatar,
                joinedAt: p.joinedAt,
              })),
              systemMessage: {
                id: crypto.randomUUID(),
                roomId,
                senderId: "system",
                senderName: "Sistem",
                senderAvatar: "🤖",
                type: "system",
                content: `${userName} ayrıldı.`,
                timestamp: Date.now(),
              },
            },
          });
        }
      }
    }
  });
});

// Vite or Static file serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

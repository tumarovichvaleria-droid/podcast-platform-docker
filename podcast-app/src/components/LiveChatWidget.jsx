import React, { useState, useEffect, useRef } from "react";
import "../Overlays.css";
import { io } from "socket.io-client";

const SOCKET_URL = "http://localhost:5000";

export default function LiveChatWidget({ currentUser }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isConnected, setIsConnected] = useState(false);

  
  const [dialogs, setDialogs] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  
  const isAdmin = Boolean(
    currentUser && (
      currentUser.role === "admin" || 
      currentUser.role === "ADMIN" || 
      currentUser.isAdmin === true || 
      currentUser.email?.includes("admin")
    )
  );

  
  const currentUserId = currentUser?.id || currentUser?._id;

  const activeTargetUserId = isAdmin ? selectedUser?.targetUserId : currentUserId;

  useEffect(() => {
    const socket = io(SOCKET_URL);
    socketRef.current = socket;

    socket.on("connect", () => setIsConnected(true));
    socket.on("disconnect", () => setIsConnected(false));

    
    socket.on("chat_history", (history) => {
      setMessages(history);
    });

    
    socket.on("receive_message", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    
    socket.on("admin_dialogs_list", (list) => {
      setDialogs(list);
    });

    socket.on("update_dialogs_list", () => {
      if (isAdmin && socketRef.current) {
        socketRef.current.emit("get_admin_dialogs");
      }
    });

    return () => socket.disconnect();
  }, []);

  
  useEffect(() => {
    if (isOpen && activeTargetUserId && socketRef.current) {
      socketRef.current.emit("join_room", { targetUserId: activeTargetUserId });
    }
    if (isOpen && isAdmin && socketRef.current) {
      socketRef.current.emit("get_admin_dialogs");
    }
  }, [isOpen, activeTargetUserId, isAdmin]);

  
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || !activeTargetUserId || !currentUserId) return;

    const messageData = {
      senderId: currentUserId,
      senderName: currentUser.email || currentUser.username || (isAdmin ? "Администратор" : "Пользователь"),
      targetUserId: activeTargetUserId,
      text: inputMessage.trim()
    };

    socketRef.current.emit("send_message", messageData);
    setInputMessage("");
  };

  
  if (!currentUser) {
    return null;
  }

  return (
    <div className="live-chat-container">
      {!isOpen && (
        <button onClick={() => setIsOpen(true)} className="live-chat-button" title="Чат поддержки">
          💬
        </button>
      )}

      {isOpen && (
        <div className="live-chat-window">
          <div className="live-chat-header">
            <span>{isAdmin ? "🛠️ Панель поддержки (Админ)" : "💬 Чат поддержки"}</span>
            <button onClick={() => setIsOpen(false)} className="live-chat-close-btn">✕</button>
          </div>

          <div className="live-chat-status-row">
            Статус: <span style={{ color: isConnected ? "#059669" : "#dc2626" }}>
              {isConnected ? "В сети" : "Отключен"}
            </span>
          </div>

          {/* Режим АДМИНИСТРАТОРА: Список обращений */}
          {isAdmin && !selectedUser ? (
            <div className="live-chat-dialogs-list">
              <h4 style={{ margin: "10px", fontSize: "14px", color: "#334155" }}>Обращения пользователей:</h4>
              {dialogs.length === 0 ? (
                <p className="live-chat-no-messages">Активных диалогов пока нет</p>
              ) : (
                dialogs.map((d) => (
                  <div
                    key={d.targetUserId}
                    onClick={() => setSelectedUser(d)}
                    className="live-chat-dialog-item"
                  >
                    👤 <strong>{d.senderName}</strong> <span style={{ fontSize: "11px", color: "#64748b" }}>(ID: {d.targetUserId})</span>
                  </div>
                ))
              )}
            </div>
          ) : (
            /* Режим ПЕРЕПИСКИ */
            <>
              {isAdmin && (
                <div className="live-chat-back-row">
                  <button onClick={() => { setSelectedUser(null); setMessages([]); }} className="live-chat-back-btn">
                    ← К списку диалогов
                  </button>
                  <span style={{ fontSize: "11px", color: "#475569" }}>Чат с: {selectedUser?.senderName}</span>
                </div>
              )}

              <div className="live-chat-messages-container">
                {messages.length === 0 ? (
                  <p className="live-chat-no-messages">История пуста. Напишите первое сообщение!</p>
                ) : (
                  messages.map((m, idx) => {
                    const isMyMessage = m.senderId === currentUserId;
                    return (
                      <div
                        key={idx}
                        className="live-chat-message-item"
                        style={{
                          alignSelf: isMyMessage ? "flex-end" : "flex-start",
                          backgroundColor: isMyMessage ? "#4f46e5" : "#e2e8f0",
                          color: isMyMessage ? "#fff" : "#0f172a"
                        }}
                      >
                        <div className="live-chat-message-meta" style={{ color: isMyMessage ? "#e0e7ff" : "#475569" }}>
                          <strong>{m.senderName}</strong>
                        </div>
                        <div className="live-chat-message-text">{m.text}</div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={sendMessage} className="live-chat-form">
                <input
                  type="text"
                  placeholder="Введите сообщение..."
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  className="live-chat-input"
                />
                <button type="submit" className="live-chat-send-btn">➤</button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}
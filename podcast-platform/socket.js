const { Message, User } = require("./models");

function setupWebSocket(io) {
  io.on('connection', (socket) => {
    console.log('Пользователь подключился по WebSocket:', socket.id);

    
    socket.on("join_room", async ({ targetUserId }) => {
      const roomId = `user_${targetUserId}`;
      socket.join(roomId);

      try {
        const history = await Message.findAll({
          where: { targetUserId },
          order: [["createdAt", "ASC"]]
        });
        socket.emit("chat_history", history);
      } catch (err) {
        console.error("Ошибка загрузки истории чата:", err);
      }
    });

    
    socket.on("send_message", async (data) => {
      const { senderId, senderName, targetUserId, text } = data;
      const roomId = `user_${targetUserId}`;

      try {
        const newMessage = await Message.create({
          senderId,
          senderName,
          targetUserId,
          text
        });

        
        io.to(roomId).emit("receive_message", newMessage);

        
        io.emit("update_dialogs_list");
      } catch (err) {
        console.error("Ошибка сохранения сообщения:", err);
      }
    });

   
    socket.on("get_admin_dialogs", async () => {
      try {
       
        const messages = await Message.findAll({
          order: [["createdAt", "ASC"]]
        });

        const dialogsMap = new Map();

        messages.forEach((msg) => {
          if (!dialogsMap.has(msg.targetUserId)) {
            dialogsMap.set(msg.targetUserId, {
              targetUserId: msg.targetUserId,
              senderName: msg.senderName 
            });
          }
        });

        const dialogs = Array.from(dialogsMap.values());
        socket.emit("admin_dialogs_list", dialogs);
      } catch (err) {
        console.error("Ошибка получения диалогов:", err);
      }
    });

    socket.on('disconnect', () => {
      console.log('Пользователь отключился:', socket.id);
    });
  });
}

module.exports = setupWebSocket;
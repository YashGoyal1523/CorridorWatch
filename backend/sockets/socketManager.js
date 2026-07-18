import { Server } from "socket.io";

function initSocket(httpServer, corsOrigin) {
  const io = new Server(httpServer, {
    cors: { origin: corsOrigin, methods: ["GET", "POST"] },
  });

  io.on("connection", (socket) => {
    socket.emit("connected", { at: new Date().toISOString() });
  });

  return io;
}

export { initSocket };

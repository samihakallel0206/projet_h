/* ok valider jusqua notification
const express = require("express");
require("dotenv").config();

const app = express();

// ✅ MIDDLEWARE CORS MANUEL
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "http://localhost:3000");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
  res.header("Access-Control-Allow-Credentials", "true");
  
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  
  next();
});

app.use(express.json());
// ✅ Servir les fichiers uploadés statiquement
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// Dans server.js - APRÈS app.use(express.json());
app.use((req, res, next) => {
  console.log(`📍 ${new Date().toISOString()} | ${req.method} ${req.originalUrl}`);
  next();
});
const connectDB = require('./config/connectDB');
connectDB();

// ✅ CONFIGURATION SOCKET.IO AVEC CORS
const http = require('http');
const server = http.createServer(app);
const { Server } = require('socket.io');

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Test route
app.get("/", (req,res) => {
    res.status(200).json("ceci un test");
});

// ✅ ROUTES CORRIGÉES - GARDER /api/user POUR AUTH
app.use('/api/user', require('./routes/auth.route')); // ✅ GARDER pour login/register/current
app.use('/api/job', require('./routes/job.route'));
app.use('/api/admin', require('./routes/admin.route'));
app.use('/api/chat/conversations', require('./routes/conversation.route'));
app.use('/api/chat/messages', require('./routes/message.route'));
app.use('/api/chat/calls', require('./routes/call.route'));
app.use('/api/chat/notifications', require('./routes/notification.route'));

// ✅ GESTION SOCKET.IO
const socketAuth = require('./middleware/socketAuth');
io.use(socketAuth);

io.on('connection', (socket) => {
  console.log('🔗 User connected:', socket.userId);

  socket.on('join_conversation', (conversationId) => {
    socket.join(conversationId);
    console.log(`User ${socket.userId} joined conversation ${conversationId}`);
  });

  socket.on('leave_conversation', (conversationId) => {
    socket.leave(conversationId);
  });

  socket.on('send_message', (data) => {
    io.to(data.conversation_id).emit('new_message', data);
  });

  socket.on('disconnect', () => {
    console.log('🔌 User disconnected:', socket.userId);
  });
});

const PORT = process.env.PORT || 9843;

// ✅ UTILISER SERVER AU LIEU DE APP
server.listen(PORT, (err) => 
  err
  ? console.log(err)
  : console.log(`Server running on : http://localhost:${PORT}`)
); 
*/

const express = require("express");
require("dotenv").config();

const app = express();

// ✅ MIDDLEWARE CORS MANUEL
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "http://localhost:3000");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );
  res.header(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, PATCH, OPTIONS"
  );
  res.header("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  next();
});

app.use(express.json());
// ✅ Servir les fichiers uploadés statiquement
const path = require("path");
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
// Dans server.js - APRÈS app.use(express.json());
app.use((req, res, next) => {
  console.log(
    `📍 ${new Date().toISOString()} | ${req.method} ${req.originalUrl}`
  );
  next();
});
const connectDB = require("./config/connectDB");
connectDB();

// ✅ CONFIGURATION SOCKET.IO AVEC CORS
const http = require("http");
const server = http.createServer(app);
const { Server } = require("socket.io");

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Test route
app.get("/", (req, res) => {
  res.status(200).json("ceci un test");
});

// ✅ ROUTES CORRIGÉES - GARDER /api/user POUR AUTH
app.use("/api/user", require("./routes/auth.route")); // ✅ GARDER pour login/register/current
app.use("/api/job", require("./routes/job.route"));
app.use("/api/admin", require("./routes/admin.route"));
app.use("/api/chat/conversations", require("./routes/conversation.route"));
app.use("/api/chat/messages", require("./routes/message.route"));
app.use("/api/chat/calls", require("./routes/call.route"));
app.use("/api/chat/notifications", require("./routes/notification.route"));

// ✅ AJOUT DE LA ROUTE ACTIVITY
app.use("/api/activity", require("./routes/activity.route"));

// ✅ GESTION SOCKET.IO
const socketAuth = require("./middleware/socketAuth");
io.use(socketAuth);

io.on("connection", (socket) => {
  console.log("🔗 User connected:", socket.userId);

  socket.on("join_conversation", (conversationId) => {
    socket.join(conversationId);
    console.log(`User ${socket.userId} joined conversation ${conversationId}`);
  });

  socket.on("leave_conversation", (conversationId) => {
    socket.leave(conversationId);
  });

  socket.on("send_message", (data) => {
    io.to(data.conversation_id).emit("new_message", data);
  });

  // ✅ AJOUT DES ÉVÉNEMENTS POUR LES ACTIVITÉS (NOUVEAU)
  socket.on("join_activity", (activityId) => {
    socket.join(`activity_${activityId}`);
    console.log(`User ${socket.userId} joined activity ${activityId}`);
  });

  socket.on("leave_activity", (activityId) => {
    socket.leave(`activity_${activityId}`);
  });

  socket.on("activity_created", (data) => {
    // Notifier les utilisateurs autorisés
    if (data.visibility === "public") {
      io.emit("new_activity", data);
    } else if (data.visibility === "utilisateurs_autorisés") {
      data.authorized_viewers.forEach((viewerId) => {
        io.to(`user_${viewerId}`).emit("new_activity", data);
      });
    }
    // Toujours notifier le propriétaire
    io.to(`user_${data.user._id}`).emit("new_activity", data);
  });

  socket.on("activity_updated", (data) => {
    io.to(`activity_${data._id}`).emit("activity_updated", data);
  });

  socket.on("activity_deleted", (data) => {
    io.to(`activity_${data._id}`).emit("activity_deleted", data);
  });

  socket.on("new_like", (data) => {
    io.to(`activity_${data.activityId}`).emit("new_like", data);
  });

  socket.on("new_comment", (data) => {
    io.to(`activity_${data.activityId}`).emit("new_comment", data);
  });

  socket.on("disconnect", () => {
    console.log("🔌 User disconnected:", socket.userId);
  });
});

const PORT = process.env.PORT || 9843;

// ✅ UTILISER SERVER AU LIEU DE APP
server.listen(PORT, (err) =>
  err
    ? console.log(err)
    : console.log(`Server running on : http://localhost:${PORT}`)
);

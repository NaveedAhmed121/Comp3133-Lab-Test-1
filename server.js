const express = require("express");
const path = require("path");
const http = require("http");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

const User = require("./models/User");
const GroupMessage = require("./models/GroupMessage");
const PrivateMessage = require("./models/PrivateMessage");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = 5000;

// ✅ Your Atlas URL (keep as-is if it works)
const MONGO_URL =
    "mongodb+srv://naveedahmedquadri121_db_user:Naveed121@cluster01.ecdby0w.mongodb.net/chatApp?retryWrites=true&w=majority&appName=Cluster01";

// username -> socketId (for private messaging)
const onlineUsers = new Map();

// Middleware
app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Mongo connect
mongoose
    .connect(MONGO_URL)
    .then(() => console.log("MongoDB connected (Atlas)"))
    .catch((err) => console.log("Mongo error:", err));

// Default route
app.get("/", (req, res) => res.redirect("/view/login.html"));

/* -------------------- AUTH API -------------------- */
app.post("/api/signup", async (req, res) => {
    try {
        const { username, firstname, lastname, password } = req.body;

        if (!username || !firstname || !lastname || !password) {
            return res.status(400).json({ ok: false, message: "All fields are required." });
        }

        const cleanUsername = username.trim();

        const exists = await User.findOne({ username: cleanUsername });
        if (exists) {
            return res.status(409).json({ ok: false, message: "Username already exists." });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        await User.create({
            username: cleanUsername,
            firstname: firstname.trim(),
            lastname: lastname.trim(),
            passwordHash
        });

        return res.json({ ok: true, message: "Signup successful. Please login." });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ ok: false, message: "Server error." });
    }
});

app.post("/api/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        const cleanUsername = (username || "").trim();

        const user = await User.findOne({ username: cleanUsername });
        if (!user) return res.status(401).json({ ok: false, message: "Invalid login." });

        const ok = await bcrypt.compare(password || "", user.passwordHash);
        if (!ok) return res.status(401).json({ ok: false, message: "Invalid login." });

        return res.json({
            ok: true,
            user: { username: user.username, firstname: user.firstname, lastname: user.lastname }
        });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ ok: false, message: "Server error." });
    }
});

/* -------------------- SOCKET.IO -------------------- */
io.on("connection", (socket) => {
    // Register username -> socket.id (for private messaging)
    socket.on("registerUser", ({ username }) => {
        if (!username) return;
        onlineUsers.set(username, socket.id);
    });

    // Join room and load room history
    socket.on("joinRoom", async ({ username, room }) => {
        if (!username || !room) return;

        socket.data.username = username;
        socket.data.room = room;

        socket.join(room);

        const history = await GroupMessage.find({ room })
            .sort({ date_sent: 1 })
            .limit(50)
            .lean();

        socket.emit("roomHistory", history);

        io.to(room).emit("roomNotice", {
            message: `${username} joined ${room}`,
            date_sent: new Date()
        });
    });

    // Leave room
    socket.on("leaveRoom", ({ username, room }) => {
        if (!room) return;

        socket.leave(room);

        io.to(room).emit("roomNotice", {
            message: `${username || "A user"} left ${room}`,
            date_sent: new Date()
        });
    });

    // Group message (room chat)
    socket.on("groupMessage", async ({ username, room, message }) => {
        if (!username || !room || !message) return;

        const saved = await GroupMessage.create({
            from_user: username,
            room,
            message
        });

        io.to(room).emit("groupMessage", saved);
    });

    // Private message (send ONLY to receiver)
    socket.on("privateMessage", async ({ from_user, to_user, message }) => {
        if (!from_user || !to_user || !message) return;

        const saved = await PrivateMessage.create({ from_user, to_user, message });

        // sender sees it immediately
        socket.emit("privateMessage", saved);

        // receiver sees it if online
        const receiverSocketId = onlineUsers.get(to_user);
        if (receiverSocketId) {
            io.to(receiverSocketId).emit("privateMessage", saved);
        }
    });

    // Load private chat history between two users
    socket.on("loadPrivateHistory", async ({ me, other }) => {
        if (!me || !other) return;

        const history = await PrivateMessage.find({
            $or: [
                { from_user: me, to_user: other },
                { from_user: other, to_user: me }
            ]
        })
            .sort({ date_sent: 1 })
            .limit(100)
            .lean();

        socket.emit("privateHistory", history);
    });

    // Typing indicator (private)
    socket.on("typingPrivate", ({ from_user, to_user }) => {
        const receiverSocketId = onlineUsers.get(to_user);
        if (receiverSocketId) {
            io.to(receiverSocketId).emit("typingPrivate", { from_user, to_user });
        }
    });

    socket.on("stopTypingPrivate", ({ from_user, to_user }) => {
        const receiverSocketId = onlineUsers.get(to_user);
        if (receiverSocketId) {
            io.to(receiverSocketId).emit("stopTypingPrivate", { from_user, to_user });
        }
    });

    // Cleanup on disconnect
    socket.on("disconnect", () => {
        for (const [name, id] of onlineUsers.entries()) {
            if (id === socket.id) onlineUsers.delete(name);
        }
    });
});

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});

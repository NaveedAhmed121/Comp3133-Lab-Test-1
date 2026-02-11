// 1) get user FIRST
const user = JSON.parse(localStorage.getItem("user") || "null");
if (!user) location.href = "/view/login.html";

// 2) create socket AFTER user exists
const socket = io();

// 3) register username for private messaging
socket.emit("registerUser", { username: user.username });

// Room from query
const params = new URLSearchParams(location.search);
const room = params.get("room");
if (!room) location.href = "/view/join.html";

document.getElementById("roomName").textContent = room;

const messages = document.getElementById("messages");
const pmessages = document.getElementById("pmessages");
const roomNotice = document.getElementById("roomNotice");
const typingPm = document.getElementById("typingPm");

function addGroupMessage(m) {
    const div = document.createElement("div");
    div.className = "msg";
    div.innerHTML = `<b>${m.from_user}</b>: ${m.message}
    <div class="meta">${new Date(m.date_sent).toLocaleString()}</div>`;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
}

function addPrivateMessage(m) {
    // show only messages involving me
    if (m.from_user !== user.username && m.to_user !== user.username) return;

    const div = document.createElement("div");
    div.className = "msg";
    div.innerHTML = `<b>${m.from_user}</b> → <b>${m.to_user}</b>: ${m.message}
    <div class="meta">${new Date(m.date_sent).toLocaleString()}</div>`;
    pmessages.appendChild(div);
    pmessages.scrollTop = pmessages.scrollHeight;
}

// Join room
socket.emit("joinRoom", { username: user.username, room });

socket.on("roomHistory", (history) => {
    messages.innerHTML = "";
    history.forEach(addGroupMessage);
});

socket.on("groupMessage", (m) => addGroupMessage(m));

socket.on("roomNotice", (n) => {
    roomNotice.textContent = n.message;
    setTimeout(() => (roomNotice.textContent = ""), 2000);
});

// Send group message
document.getElementById("sendBtn").addEventListener("click", () => {
    const msg = document.getElementById("msg").value.trim();
    if (!msg) return;
    socket.emit("groupMessage", { username: user.username, room, message: msg });
    document.getElementById("msg").value = "";
});

// Leave room
document.getElementById("leaveBtn").addEventListener("click", () => {
    socket.emit("leaveRoom", { username: user.username, room });
    location.href = "/view/join.html";
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.clear();
    location.href = "/view/login.html";
});

// Private message send
document.getElementById("psendBtn").addEventListener("click", () => {
    const to_user = document.getElementById("toUser").value.trim();
    const message = document.getElementById("pmsg").value.trim();
    if (!to_user || !message) return;

    socket.emit("privateMessage", { from_user: user.username, to_user, message });
    document.getElementById("pmsg").value = "";
});

// Typing indicator (private)
let typingTimer = null;
document.getElementById("pmsg").addEventListener("input", () => {
    const to_user = document.getElementById("toUser").value.trim();
    if (!to_user) return;

    socket.emit("typingPrivate", { from_user: user.username, to_user });

    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
        socket.emit("stopTypingPrivate", { from_user: user.username, to_user });
    }, 800);
});

socket.on("privateMessage", (m) => addPrivateMessage(m));

socket.on("typingPrivate", ({ from_user, to_user }) => {
    if (to_user === user.username) {
        typingPm.textContent = `${from_user} is typing...`;
    }
});

socket.on("stopTypingPrivate", ({ to_user }) => {
    if (to_user === user.username) {
        typingPm.textContent = "";
    }
});

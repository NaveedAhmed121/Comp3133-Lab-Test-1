const user = JSON.parse(localStorage.getItem("user") || "null");
if (!user) location.href = "/view/login.html";

document.getElementById("joinBtn").addEventListener("click", () => {
    const room = document.getElementById("room").value;
    location.href = `/view/chat.html?room=${encodeURIComponent(room)}`;
});

document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.clear();
    location.href = "/view/login.html";
});

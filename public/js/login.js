document.getElementById("btn").addEventListener("click", async () => {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    const msg = document.getElementById("msg");
    msg.textContent = "";

    const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
    });

    const data = await res.json();
    if (!data.ok) {
        msg.textContent = data.message || "Login failed";
        return;
    }

    // LAB REQUIREMENT: localStorage session
    localStorage.setItem("user", JSON.stringify(data.user));

    location.href = "/view/join.html";
});

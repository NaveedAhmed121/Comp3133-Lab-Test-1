document.getElementById("btn").addEventListener("click", async () => {
    const username = document.getElementById("username").value.trim();
    const firstname = document.getElementById("firstname").value.trim();
    const lastname = document.getElementById("lastname").value.trim();
    const password = document.getElementById("password").value;

    const msg = document.getElementById("msg");
    msg.textContent = "";

    const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, firstname, lastname, password })
    });

    const data = await res.json();
    if (!data.ok) {
        msg.textContent = data.message || "Signup failed";
        return;
    }

    alert(data.message);
    location.href = "/view/login.html";
});

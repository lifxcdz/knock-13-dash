
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyC6ouNxzjwsbY8DOd5CA8346apNTtV3bR0",
  authDomain: "knock-13.firebaseapp.com",
  databaseURL: "https://knock-13-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "knock-13",
  storageBucket: "knock-13.firebasestorage.app",
  messagingSenderId: "266630848540",
  appId: "1:266630848540:web:60dabb87135fbc21b23fd9",
  measurementId: "G-C9PHV53F0L"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const $ = id => document.getElementById(id);

let currentRole = "admin";
let idToken = "";

async function api(path, options = {}) {
  const response = await fetch(`/api/${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${idToken}`,
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({
    error: "Respons server tidak valid"
  }));

  if (!response.ok) {
    throw new Error(data.error || `HTTP ${response.status}`);
  }

  return data;
}

function message(text) {
  $("appMessage").textContent = text;

  setTimeout(() => {
    $("appMessage").textContent = "";
  }, 4500);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function showPage(name) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.add("hidden");
  });

  $(`page-${name}`).classList.remove("hidden");

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === name
    );
  });

  $("pageTitle").textContent = ({
    overview: "Overview",
    players: "Players",
    announcements: "Announcements",
    moderation: "Moderation",
    titles: "Title management",
    admins: "Admin access",
    logs: "Activity logs"
  })[name];

  if (name === "players") loadPlayers();
  if (name === "admins") loadAdmins();
  if (name === "logs") loadLogs();
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  $("loginMessage").textContent = "Memeriksa akun...";

  try {
    await signInWithEmailAndPassword(
      auth,
      $("email").value.trim(),
      $("password").value
    );
  } catch (error) {
    $("loginMessage").textContent =
      "Login gagal. Periksa email dan password.";
  }
});

onAuthStateChanged(auth, async user => {
  if (!user) {
    idToken = "";

    $("loginView").classList.remove("hidden");
    $("appView").classList.add("hidden");

    return;
  }

  try {
    idToken = await user.getIdToken(true);

    const result = await api("me");

    currentRole = result.role;

    $("userEmail").textContent = user.email;
    $("userRole").textContent = result.role.toUpperCase();

    $("nav")
      .querySelector('[data-page="admins"]')
      .classList.toggle("hidden", result.role !== "owner");

    $("loginView").classList.add("hidden");
    $("appView").classList.remove("hidden");

    await loadOverview();

  } catch (error) {
    await signOut(auth);

    $("loginMessage").textContent = error.message;
  }
});

$("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
});

async function loadOverview() {
  try {
    const data = await api("overview");

    $("statPlayers").textContent = data.players;
    $("statCommands").textContent = data.pendingCommands;
    $("statAdmins").textContent = data.admins;

  } catch (error) {
    message(error.message);
  }
}

async function loadPlayers() {
  try {
    const data = await api("players");

    $("playersBody").innerHTML = data.players.length
      ? data.players.map(player => `
          <tr>
            <td>${escapeHTML(player.username || "Unknown")}</td>
            <td>${escapeHTML(player.userId)}</td>
            <td>
              ${player.lastSeen
                ? new Date(player.lastSeen).toLocaleString("id-ID")
                : "—"}
            </td>
          </tr>
        `).join("")
      : `<tr><td colspan="3">Belum ada data pemain.</td></tr>`;

  } catch (error) {
    message(error.message);
  }
}

$("refreshPlayers").addEventListener("click", loadPlayers);

$("announcementForm").addEventListener("submit", async event => {
  event.preventDefault();

  try {
    await api("commands", {
      method: "POST",
      body: JSON.stringify({
        type: "announcement",
        title: $("announcementTitle").value,
        message: $("announcementText").value
      })
    });

    message("Pengumuman dimasukkan ke antrean.");

    event.target.reset();

  } catch (error) {
    message(error.message);
  }
});

$("moderationForm").addEventListener("submit", async event => {
  event.preventDefault();

  try {
    await api("commands", {
      method: "POST",
      body: JSON.stringify({
        type: $("moderationAction").value,
        userId: $("moderationUserId").value,
        reason: $("moderationReason").value,
        duration: Number($("banDuration").value)
      })
    });

    message("Perintah moderasi dimasukkan ke antrean.");

  } catch (error) {
    message(error.message);
  }
});

$("titleForm").addEventListener("submit", async event => {
  event.preventDefault();

  try {
    await api("commands", {
      method: "POST",
      body: JSON.stringify({
        type: "title",
        action: $("titleAction").value,
        userId: $("titleUserId").value,
        title: $("titleName").value,
        color: $("titleColor").value
      })
    });

    message("Perintah title dimasukkan ke antrean.");

  } catch (error) {
    message(error.message);
  }
});

$("adminForm").addEventListener("submit", async event => {
  event.preventDefault();

  try {
    await api("admins", {
      method: "POST",
      body: JSON.stringify({
        email: $("adminEmail").value.trim()
      })
    });

    message("Admin berhasil ditambahkan.");

    event.target.reset();

    loadAdmins();

  } catch (error) {
    message(error.message);
  }
});

async function loadAdmins() {
  if (currentRole !== "owner") return;

  try {
    const data = await api("admins");

    $("adminsList").innerHTML = data.admins.map(admin => `
      <div class="list-item">
        <span>
          ${escapeHTML(admin.email)} · ${escapeHTML(admin.role)}
        </span>

        ${
          admin.role === "admin"
            ? `<button data-email="${escapeHTML(admin.email)}">
                 Hapus akses
               </button>`
            : "OWNER"
        }
      </div>
    `).join("") || "Belum ada admin.";

    $("adminsList").querySelectorAll("button").forEach(button => {
      button.addEventListener("click", async () => {
        if (!confirm(`Cabut akses ${button.dataset.email}?`)) {
          return;
        }

        try {
          await api("admins", {
            method: "DELETE",
            body: JSON.stringify({
              email: button.dataset.email
            })
          });

          message("Akses admin berhasil dicabut.");

          loadAdmins();

        } catch (error) {
          message(error.message);
        }
      });
    });

  } catch (error) {
    message(error.message);
  }
}

async function loadLogs() {
  try {
    const data = await api("logs");

    $("logsList").innerHTML = data.logs.map(log => `
      <div class="list-item">
        <span>
          ${escapeHTML(log.action)} —
          ${escapeHTML(log.actor || "")}
        </span>

        <span>
          ${
            log.createdAt
              ? new Date(log.createdAt).toLocaleString("id-ID")
              : ""
          }
        </span>
      </div>
    `).join("") || "Belum ada aktivitas.";

  } catch (error) {
    message(error.message);
  }
}

$("refreshLogs").addEventListener("click", loadLogs);

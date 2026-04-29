const BACKEND_URL = "http://127.0.0.1:8000";
let currentVideoId = null;
let lastUrl = location.href;
let isOpen = false;

// ─── Detect YouTube navigation ──────────────────────────────────────
setInterval(() => {
  const currentUrl = location.href;
  if (currentUrl !== lastUrl) {
    lastUrl = currentUrl;
    const params = new URLSearchParams(window.location.search);
    const newVideoId = params.get("v");

    if (newVideoId && newVideoId !== currentVideoId) {
      handleVideoChange(newVideoId);
    } else if (!newVideoId) {
      removeEverything();
    }
  }
}, 1000);

// ─── First load ─────────────────────────────────────────────────────
window.addEventListener('load', () => {
  setTimeout(() => {
    const videoId = new URLSearchParams(window.location.search).get("v");
    if (videoId) handleVideoChange(videoId);
  }, 2000);
});

// ─── Handle video change ────────────────────────────────────────────
function handleVideoChange(videoId) {
  if (!videoId || videoId.includes("&")) {
    removeEverything();
    return;
  }

  currentVideoId = videoId;
  isOpen = false;
  removeEverything();

  setTimeout(() => {
    injectToggleButton();
    injectSidebar(videoId);
    loadVideo(videoId);
  }, 1500);
}

function removeEverything() {
  const btn = document.getElementById("yt-rag-toggle-btn");
  const sidebar = document.getElementById("yt-rag-sidebar");
  if (btn) btn.remove();
  if (sidebar) sidebar.remove();
  currentVideoId = null;
}

// ─── Small floating toggle button ──────────────────────────────────
function injectToggleButton() {
  if (document.getElementById("yt-rag-toggle-btn")) return;

  const btn = document.createElement("div");
  btn.id = "yt-rag-toggle-btn";
  btn.innerHTML = `🤖`;
  btn.title = "Ask AI";
  document.body.appendChild(btn);

  btn.addEventListener("click", () => {
    const sidebar = document.getElementById("yt-rag-sidebar");
    if (!sidebar) return;

    isOpen = !isOpen;

    if (isOpen) {
      sidebar.classList.add("open");
      btn.innerHTML = "✕";
      btn.title = "Close Chatbot";
    } else {
      sidebar.classList.remove("open");
      btn.innerHTML = "🤖";
      btn.title = "Ask This Video";
    }
  });
}

// ─── Build sidebar (hidden by default) ─────────────────────────────
function injectSidebar(videoId) {
  if (document.getElementById("yt-rag-sidebar")) return;

  const sidebar = document.createElement("div");
  sidebar.id = "yt-rag-sidebar";
  // No "open" class = hidden by default
  sidebar.innerHTML = `
    <div id="rag-header">
      🎬 Ask AI
      <div style="display:flex;align-items:center;gap:8px">
        <button id="rag-clear" title="Clear chat">🗑️</button>
        <span id="rag-status">Loading...</span>
      </div>
    </div>
    <div id="rag-messages">
      <div class="rag-msg system">Loading video transcript...</div>
    </div>
    <div id="rag-input-row">
      <input id="rag-input" placeholder="Ask a question..." disabled />
      <button id="rag-send" disabled>Send</button>
    </div>
  `;
  document.body.appendChild(sidebar);

  document.getElementById("rag-send").addEventListener("click", () => {
    sendQuestion(videoId);
  });

  document.getElementById("rag-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendQuestion(videoId);
  });

  document.getElementById("rag-clear").addEventListener("click", async () => {
    await fetch(`${BACKEND_URL}/clear`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ video_id: videoId })
    });
    document.getElementById("rag-messages").innerHTML =
      `<div class="rag-msg system">Chat history cleared!</div>`;
  });
}

// ─── Load transcript ────────────────────────────────────────────────
async function loadVideo(videoId) {
  try {
    const res = await fetch(`${BACKEND_URL}/load`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ video_id: videoId })
    });

    if (res.ok) {
      document.getElementById("rag-input").disabled = false;
      document.getElementById("rag-send").disabled = false;
      document.getElementById("rag-status").textContent = "loaded";

      // Show a notification on the toggle button when ready
      const btn = document.getElementById("yt-rag-toggle-btn");
      if (btn) btn.classList.add("ready");

      addMessage("system", "Transcript loaded! Ask me anything.");
    } else {
      document.getElementById("rag-status").textContent = "Error ❌";
      addMessage("system", "Could not load transcript.");
    }
  } catch (error) {
    document.getElementById("rag-status").textContent = "Offline ❌";
    addMessage("system", "Backend not running. Start uvicorn first!");
  }
}

// ─── Send question ──────────────────────────────────────────────────
async function sendQuestion(videoId) {
  const input = document.getElementById("rag-input");
  const sendBtn = document.getElementById("rag-send");
  const question = input.value.trim();
  if (!question) return;

  addMessage("user", question);
  input.value = "";
  sendBtn.disabled = true;
  sendBtn.textContent = "...";

  const loadingId = addMessage("bot", "Typing...");

  try {
    const res = await fetch(`${BACKEND_URL}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ video_id: videoId, question })
    });
    const data = await res.json();
    removeMessage(loadingId);
    addMessage("bot", data.answer);
  } catch (error) {
    removeMessage(loadingId);
    addMessage("system", "Error. Is the backend running?");
  }

  sendBtn.disabled = false;
  sendBtn.textContent = "Send";
}

// ─── Helpers ────────────────────────────────────────────────────────
function addMessage(type, text) {
  const messages = document.getElementById("rag-messages");
  const id = "msg-" + Date.now();
  const div = document.createElement("div");
  div.className = `rag-msg ${type}`;
  div.id = id;
  div.textContent = text;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
  return id;
}

function removeMessage(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}
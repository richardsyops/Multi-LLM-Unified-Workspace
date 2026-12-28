const state = {
  activeSessionId: null,
  activeSessionTitle: "Start a chat",
  sessions: [],
};

const sessionsList = document.getElementById("sessionsList");
const activeSessionTitle = document.getElementById("activeSessionTitle");
const chatContainer = document.getElementById("chatContainer");
const chatForm = document.getElementById("chatForm");
const promptInput = document.getElementById("promptInput");
const webSearchToggle = document.getElementById("webSearchToggle");
const newChatBtn = document.getElementById("newChatBtn");
const typingIndicator = document.getElementById("typingIndicator");
const attachButton = document.getElementById("attachButton");
const fileInput = document.getElementById("fileInput");
const fileNameChip = document.getElementById("fileNameChip");
const personaToggle = document.getElementById("personaToggle");
const personaPanel = document.getElementById("personaPanel");
const systemPromptInput = document.getElementById("systemPromptInput");
const statusBanner = document.getElementById("statusBanner");

const md = window.markdownit({
  html: false,
  linkify: true,
  typographer: true,
  highlight: function (str, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return (
          '<pre class="hljs"><code>' +
          hljs.highlight(str, { language: lang, ignoreIllegals: true }).value +
          "</code></pre>"
        );
      } catch (__) {}
    }
    return (
      '<pre class="hljs"><code>' + md.utils.escapeHtml(str) + "</code></pre>"
    );
  },
});

md.renderer.rules.fence = function (tokens, idx, options, env, self) {
  const token = tokens[idx];
  const info = token.info ? token.info.trim().split(/\s+/g)[0] : "";
  const language = info || "code";
  const highlighted =
    options.highlight(token.content, info, options) ||
    md.utils.escapeHtml(token.content);
  return `
    <div class="code-block">
      <div class="code-header">
        <span>${language}</span>
        <button type="button" class="copy-code-button">Copy Code</button>
      </div>
      ${highlighted}
    </div>
  `;
};

async function fetchSessions() {
  const response = await fetch("/sessions");
  if (!response.ok) return;
  const data = await response.json();
  state.sessions = data.sessions;
  renderSessions();
}

async function fetchHistory(sessionId) {
  const response = await fetch("/history");
  if (!response.ok) return;
  const data = await response.json();
  const session = data.sessions.find((s) => s.session_id === sessionId);
  if (session) {
    state.activeSessionId = session.session_id;
    state.activeSessionTitle = session.chat_title;
    activeSessionTitle.textContent = session.chat_title;
    renderMessages(session.messages);
  }
}

function clearActiveSession() {
  state.activeSessionId = null;
  state.activeSessionTitle = "Start a chat";
  activeSessionTitle.textContent = state.activeSessionTitle;
  chatContainer.innerHTML =
    '<div class="rounded-3xl border border-dashed border-slate-700 bg-slate-950/80 p-6 text-center text-slate-500">Select an existing chat or create a new one.</div>';
}

async function deleteSession(sessionId) {
  const confirmed = confirm(
    "Delete this chat session and all messages? This cannot be undone.",
  );
  if (!confirmed) return;

  const response = await fetch(`/session/${sessionId}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    console.error("Failed to delete session", await response.text());
    return;
  }

  state.sessions = state.sessions.filter((s) => s.session_id !== sessionId);
  if (state.activeSessionId === sessionId) {
    clearActiveSession();
  }
  renderSessions();
}

function renderSessions() {
  sessionsList.innerHTML = "";
  state.sessions.forEach((session) => {
    const item = document.createElement("div");
    item.className = `group flex items-center justify-between gap-3 rounded-3xl border px-4 py-3 transition ${
      state.activeSessionId === session.session_id
        ? "border-indigo-500 bg-indigo-500/10 text-white"
        : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-600 hover:bg-slate-900/80"
    }`;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "flex-1 text-left";
    button.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <span class="font-semibold">${escapeHtml(session.chat_title)}</span>
        <span class="text-xs text-slate-400">${session.message_count} msgs</span>
      </div>
      <p class="mt-2 text-xs text-slate-500">Last active ${new Date(
        session.last_activity_at,
      ).toLocaleString()}</p>
    `;
    button.addEventListener("click", async () => {
      state.activeSessionId = session.session_id;
      state.activeSessionTitle = session.chat_title;
      activeSessionTitle.textContent = session.chat_title;
      await fetchHistory(session.session_id);
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className =
      "rounded-full px-2 py-1 text-slate-400 transition hover:text-rose-400";
    deleteButton.textContent = "🗑️";
    deleteButton.addEventListener("click", async (event) => {
      event.stopPropagation();
      await deleteSession(session.session_id);
    });

    item.appendChild(button);
    item.appendChild(deleteButton);
    sessionsList.appendChild(item);
  });
}

function renderMessages(messages) {
  chatContainer.innerHTML = "";
  if (!messages.length) {
    chatContainer.innerHTML =
      '<div class="rounded-3xl border border-dashed border-slate-700 bg-slate-950/80 p-6 text-center text-slate-500">No messages yet. Start typing to chat with the AI.</div>';
    return;
  }

  messages.forEach((message) => {
    const timestamp = new Date(message.timestamp).toLocaleString();

    const userBubble = document.createElement("div");
    userBubble.className =
      "rounded-[28px] rounded-br-none border border-slate-700 bg-slate-900 px-5 py-4 shadow-sm shadow-black/20";
    userBubble.innerHTML = `
      <div class="flex items-center justify-between gap-3">
        <div class="text-sm font-semibold text-white">You</div>
        <span class="text-xs text-slate-400">${timestamp}</span>
      </div>
      <div class="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-100">${escapeHtml(
        message.user_prompt,
      )}</div>
    `;
    chatContainer.appendChild(userBubble);

    const aiBubble = document.createElement("div");
    aiBubble.className =
      "rounded-[28px] rounded-tl-none border border-slate-700 bg-slate-800 px-5 py-4 shadow-sm shadow-black/20";
    aiBubble.innerHTML = `
      <div class="flex items-center justify-between gap-3">
        <div class="text-sm font-semibold text-indigo-300">AI</div>
        <span class="rounded-full bg-slate-950/80 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-400">${escapeHtml(
          message.model_used,
        )}</span>
      </div>
      <div class="mt-2 text-xs text-slate-400">${timestamp}</div>
      <div class="mt-3 text-sm leading-6 text-slate-100">${renderMarkdownToHtml(
        message.ai_response,
      )}</div>
    `;
    chatContainer.appendChild(aiBubble);
  });

  chatContainer.scrollTop = chatContainer.scrollHeight;
}

function addMessageToChat(userText, aiText, model) {
  const timestamp = new Date().toLocaleString();

  const userBubble = document.createElement("div");
  userBubble.className =
    "rounded-[28px] rounded-br-none border border-slate-700 bg-slate-900 px-5 py-4 shadow-sm shadow-black/20";
  userBubble.innerHTML = `
    <div class="flex items-center justify-between gap-3">
      <div class="text-sm font-semibold text-white">You</div>
      <span class="text-xs text-slate-400">${timestamp}</span>
    </div>
    <div class="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-100">${escapeHtml(
      userText,
    )}</div>
  `;
  chatContainer.appendChild(userBubble);

  const aiBubble = document.createElement("div");
  aiBubble.className =
    "rounded-[28px] rounded-tl-none border border-slate-700 bg-slate-800 px-5 py-4 shadow-sm shadow-black/20";
  aiBubble.innerHTML = `
    <div class="flex items-center justify-between gap-3">
      <div class="text-sm font-semibold text-indigo-300">AI</div>
      <span class="rounded-full bg-slate-950/80 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-400">${escapeHtml(
        model,
      )}</span>
    </div>
    <div class="mt-2 text-xs text-slate-400">${timestamp}</div>
    <div class="mt-3 text-sm leading-6 text-slate-100">${renderMarkdownToHtml(
      aiText,
    )}</div>
  `;
  chatContainer.appendChild(aiBubble);
  chatContainer.scrollTop = chatContainer.scrollHeight;
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function renderMarkdownToHtml(text) {
  return md.render(text || "");
}

function handleCopyCodeClick(event) {
  const button = event.target.closest(".copy-code-button");
  if (!button) return;
  const codeElement = button.closest(".code-block")?.querySelector("pre code");
  if (!codeElement) return;
  navigator.clipboard
    .writeText(codeElement.innerText)
    .then(() => {
      const original = button.textContent;
      button.textContent = "Copied!";
      setTimeout(() => {
        button.textContent = original;
      }, 1500);
    })
    .catch((error) => {
      console.error("Clipboard copy failed", error);
    });
}

let attachedFile = null;

function showStatus(message, type = "info") {
  if (!statusBanner) return;
  statusBanner.textContent = message;
  statusBanner.className = `status-banner ${type}`;
  statusBanner.classList.remove("hidden");
}

function clearStatus() {
  if (!statusBanner) return;
  statusBanner.textContent = "";
  statusBanner.className = "status-banner hidden";
}

function buildFormData(prompt) {
  const formData = new FormData();
  formData.append("prompt", prompt.trim());
  if (state.activeSessionId) {
    formData.append("session_id", String(state.activeSessionId));
  }
  if (!state.activeSessionId && state.activeSessionTitle) {
    formData.append("chat_title", state.activeSessionTitle);
  }
  formData.append(
    "use_web_search",
    webSearchToggle?.checked ? "true" : "false",
  );
  if (systemPromptInput?.value.trim()) {
    formData.append("system_prompt", systemPromptInput.value.trim());
  }
  if (attachedFile) {
    formData.append("file", attachedFile);
  }
  return formData;
}

async function submitPrompt(prompt) {
  if (!prompt.trim()) return;

  if (attachedFile && attachedFile.size > 1024 * 1024) {
    showStatus(
      "File too large. Please attach files smaller than 1 MB.",
      "error",
    );
    return;
  }

  const formData = buildFormData(prompt);
  showStatus(
    "Protected mode active: prompts and uploads are sanitized before sending, and the router will fallback across providers if needed.",
    "info",
  );

  toggleTyping(true);
  promptInput.disabled = true;
  attachButton.disabled = true;

  try {
    const response = await fetch("/chat", {
      method: "POST",
      body: formData,
    });

    toggleTyping(false);
    promptInput.disabled = false;
    attachButton.disabled = false;

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      const detail = errorData?.detail || "Chat request failed.";
      showStatus(detail, "error");
      return;
    }

    const data = await response.json();
    if (!data.success) {
      showStatus(
        data.error || "The AI request did not complete successfully.",
        "error",
      );
      return;
    }

    state.activeSessionId = data.session_id;
    state.activeSessionTitle = data.chat_title;
    activeSessionTitle.textContent = data.chat_title;

    addMessageToChat(
      prompt.trim(),
      data.response,
      data.model_used || "unknown",
    );
    promptInput.value = "";
    attachedFile = null;
    if (fileNameChip) {
      fileNameChip.classList.add("hidden");
      fileNameChip.textContent = "";
    }
    if (fileInput) {
      fileInput.value = "";
    }
    showStatus(
      "Response received successfully. Secure mode remains active.",
      "success",
    );
    await fetchSessions();
  } catch (error) {
    toggleTyping(false);
    promptInput.disabled = false;
    attachButton.disabled = false;
    showStatus(
      "A network error interrupted the request. Please try again.",
      "error",
    );
    console.error(error);
  }
}

function toggleTyping(show) {
  typingIndicator.classList.toggle("hidden", !show);
}

attachButton?.addEventListener("click", () => {
  fileInput?.click();
});

fileInput?.addEventListener("change", (event) => {
  const input = event.target;
  if (input.files && input.files.length > 0) {
    const selectedFile = input.files[0];
    const allowedTypes = [".txt", ".md", ".json", ".csv"];
    const extension = selectedFile.name
      .toLowerCase()
      .slice(selectedFile.name.lastIndexOf("."));
    if (!allowedTypes.includes(extension)) {
      showStatus(
        "Only .txt, .md, .json, and .csv files are supported.",
        "error",
      );
      input.value = "";
      attachedFile = null;
      if (fileNameChip) {
        fileNameChip.classList.add("hidden");
        fileNameChip.textContent = "";
      }
      return;
    }

    if (selectedFile.size > 1024 * 1024) {
      showStatus(
        "File too large. Please attach files smaller than 1 MB.",
        "error",
      );
      input.value = "";
      attachedFile = null;
      if (fileNameChip) {
        fileNameChip.classList.add("hidden");
        fileNameChip.textContent = "";
      }
      return;
    }

    attachedFile = selectedFile;
    if (fileNameChip) {
      fileNameChip.textContent = attachedFile.name;
      fileNameChip.classList.remove("hidden");
    }
  }
});

personaToggle?.addEventListener("click", () => {
  if (!personaPanel) return;
  personaPanel.classList.toggle("hidden");
  const label = personaToggle.querySelector("span:last-child");
  if (label) {
    label.textContent = personaPanel.classList.contains("hidden")
      ? "Expand"
      : "Collapse";
  }
});

const presetButtons = document.querySelectorAll(".preset-option");
presetButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const preset = button.dataset.preset;
    if (!systemPromptInput) return;
    if (preset === "Default Assistant") {
      systemPromptInput.value =
        "You are a helpful assistant that answers clearly and thoughtfully.";
    } else if (preset === "Expert Python Developer") {
      systemPromptInput.value =
        "You are an expert Python developer who writes clean, concise, and idiomatic code.";
    } else if (preset === "Concise Tech Writer") {
      systemPromptInput.value =
        "You are a concise technical writer who communicates clearly with minimal words.";
    } else if (preset === "Custom") {
      systemPromptInput.value = "";
      systemPromptInput.focus();
    }
  });
});

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  await submitPrompt(promptInput.value);
});

document.addEventListener("click", handleCopyCodeClick);

newChatBtn.addEventListener("click", async () => {
  state.activeSessionId = null;
  state.activeSessionTitle = "New Chat";
  activeSessionTitle.textContent = state.activeSessionTitle;
  chatContainer.innerHTML =
    '<div class="rounded-3xl border border-dashed border-slate-700 bg-slate-950/80 p-6 text-center text-slate-500">New chat ready. Send a prompt to begin.</div>';
});

async function showDemoModeNotice() {
  try {
    const response = await fetch("/config");
    if (!response.ok) return;
    const config = await response.json();
    if (!config.demo_mode) return;

    const notice = document.createElement("div");
    notice.setAttribute("role", "status");
    notice.className =
      "mb-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200";
    notice.textContent =
      "DEMO MODE: responses are local placeholders. No live AI model or web search is being called.";
    document.body.firstElementChild?.prepend(notice);
  } catch (error) {
    console.warn("Unable to read workspace configuration", error);
  }
}

window.addEventListener("load", async () => {
  await showDemoModeNotice();
  showStatus(
    "Secure mode active: uploads are treated as plain text and prompts are sanitized before sending.",
    "info",
  );
  await fetchSessions();
  chatContainer.innerHTML =
    '<div class="rounded-3xl border border-dashed border-slate-700 bg-slate-950/80 p-6 text-center text-slate-500">Select an existing chat or create a new one.</div>';
});

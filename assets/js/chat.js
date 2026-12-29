import { scenarios, getReply } from "./demo-replies.mjs";

const form = document.getElementById("demo-form");
const input = document.getElementById("demo-input");
const log = document.getElementById("demo-log");
const title = document.getElementById("demo-title");
const actions = document.getElementById("demo-actions");
const status = document.getElementById("demo-mode");
const resetButton = document.getElementById("demo-reset");
const segments = [...document.querySelectorAll("[data-segment]")];
const submitButton = form?.querySelector("button");
const maxMessages = 10;
const endpoint = "http://127.0.0.1:8787/api/demo";
const remote = ["localhost", "127.0.0.1"].includes(location.hostname)
  && new URLSearchParams(location.search).get("demo") === "integrado";
const defaultStatus = remote ? "Teste integrado local — use apenas dados fictícios." : "Modo local — respostas programadas.";
let segment = "salao", count = 0, session = "", generation = 0, controller = null;
let quickButtons = [];

function add(text, kind) {
  const paragraph = document.createElement("p");
  paragraph.className = kind;
  paragraph.textContent = text;
  log.append(paragraph);
  log.scrollTop = log.scrollHeight;
}

function syncControls() {
  const disabled = controller !== null || count >= maxMessages;
  submitButton.disabled = disabled;
  quickButtons.forEach(button => { button.disabled = disabled; });
  if (count >= maxMessages && !controller) {
    status.textContent = "Limite de 10 mensagens atingido. Reinicie a conversa para continuar.";
  }
}

function reset() {
  generation++;
  controller?.abort();
  controller = null;
  session = "";
  count = 0;
  input.value = "";
  title.textContent = scenarios[segment].title;
  log.replaceChildren();
  actions.replaceChildren();
  add("Olá! Como posso ajudar você hoje?", "demo-reply");
  quickButtons = scenarios[segment].options.map(question => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = question;
    button.addEventListener("click", () => send(question, false));
    actions.append(button);
    return button;
  });
  status.textContent = defaultStatus;
  syncControls();
}

async function send(message, focusInput) {
  const text = message.trim();
  if (!text || text.length > 300 || controller || count >= maxMessages) return;
  count++;
  add(text, "demo-user");
  if (focusInput) input.value = "";
  if (!remote) {
    add(getReply(segment, text), "demo-reply");
    syncControls();
    if (focusInput && count < maxMessages) input.focus();
    return;
  }
  const currentGeneration = generation;
  const current = new AbortController();
  controller = current;
  syncControls();
  const timer = setTimeout(() => current.abort(), 18000);
  status.textContent = "Aguardando resposta da API…";
  try {
    const response = await fetch(endpoint, {
      method: "POST", headers: { "Content-Type": "application/json" },
      credentials: "omit", signal: current.signal,
      body: JSON.stringify({ segment, message: text, session })
    });
    const result = await response.json();
    if (currentGeneration !== generation) return;
    if (!response.ok || result.ok !== true || typeof result.reply !== "string"
      || typeof result.session !== "string" || !["mock", "scripted"].includes(result.mode)) throw new Error("API");
    session = result.session;
    add(result.reply, "demo-reply");
    status.textContent = result.mode === "scripted" ? "n8n — resposta programada, sem IA" : "Teste integrado — resposta programada";
  } catch {
    if (currentGeneration === generation) {
      add("Não foi possível conectar à API. Você pode reiniciar ou testar no modo local.", "demo-reply");
      status.textContent = "Falha de conexão; nenhuma resposta do servidor foi confirmada.";
    }
  } finally {
    clearTimeout(timer);
    if (currentGeneration === generation) {
      controller = null;
      syncControls();
      if (focusInput && count < maxMessages) input.focus();
    }
  }
}

if (form && input && log && title && actions && status && submitButton) {
  form.hidden = false;
  form.addEventListener("submit", event => {
    event.preventDefault();
    send(input.value, true);
  });
  resetButton?.addEventListener("click", reset);
  segments.forEach(button => button.addEventListener("click", () => {
    if (!Object.hasOwn(scenarios, button.dataset.segment)) return;
    segment = button.dataset.segment;
    segments.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    reset();
  }));
  reset();
}

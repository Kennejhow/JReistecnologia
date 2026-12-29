import { scenarios, getReply, getSessionLimit, guideBlocks } from "./demo-replies.mjs?v=3-salao";

const form = document.getElementById("demo-form");
const input = document.getElementById("demo-input");
const log = document.getElementById("demo-log");
const title = document.getElementById("demo-title");
const actions = document.getElementById("demo-actions");
const status = document.getElementById("demo-mode");
const resetButton = document.getElementById("demo-reset");
const guidePanel = document.getElementById("demo-guide-panel");
const guide = document.getElementById("demo-guide");
const segments = [...document.querySelectorAll("[data-segment]")];
const submitButton = form?.querySelector("button");
const endpoint = "http://127.0.0.1:8787/api/demo";
const remote = ["localhost", "127.0.0.1"].includes(location.hostname)
  && new URLSearchParams(location.search).get("demo") === "integrado";
const defaultStatus = remote ? "Teste integrado local — use apenas dados fictícios." : "Modo local — respostas programadas.";
let segment = "salao", count = 0, session = "", generation = 0, controller = null;
let quickButtons = [];
let guideButtons = [];

function add(text, kind) {
  const paragraph = document.createElement("p");
  paragraph.className = kind;
  paragraph.textContent = text;
  log.append(paragraph);
  log.scrollTop = log.scrollHeight;
}

function syncControls() {
  const disabled = controller !== null || count >= getSessionLimit(segment);
  submitButton.disabled = disabled;
  [...quickButtons, ...guideButtons].forEach(button => { button.disabled = disabled; });
  if (count >= getSessionLimit(segment) && !controller) {
    status.textContent = "Limite de " + getSessionLimit(segment) + " mensagens atingido. Reinicie a conversa para continuar.";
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
  add(getReply(segment, "Oi!"), "demo-reply");
  quickButtons = scenarios[segment].options.map(question => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = question;
    button.addEventListener("click", () => send(question, false));
    actions.append(button);
    return button;
  });
  guideButtons = [];
  if (guidePanel && guide) {
    guidePanel.hidden = false;
    guide.replaceChildren();
    let list = null;
    let currentBlock;
    guideButtons = scenarios[segment].examples.map(({ question, reply, block }, index) => {
      if (!list || block !== currentBlock) {
        currentBlock = block;
        const group = document.createElement("section");
        group.className = "demo-guide-group";
        if (block) {
          const heading = document.createElement("h4");
          heading.textContent = "Bloco " + block + " — " + guideBlocks[block - 1];
          group.append(heading);
        }
        list = document.createElement("ol");
        list.setAttribute("start", String(index + 1));
        group.append(list);
        guide.append(group);
      }
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "demo-guide-question";
      button.textContent = question;
      button.addEventListener("click", () => send(question, false));
      const answer = document.createElement("p");
      answer.textContent = reply;
      item.append(button);
      item.append(answer);
      list.append(item);
      return button;
    });
  }
  status.textContent = defaultStatus;
  syncControls();
}

async function send(message, focusInput) {
  const text = message.trim();
  if (!text || text.length > 300 || controller || count >= getSessionLimit(segment)) return;
  count++;
  add(text, "demo-user");
  if (focusInput) input.value = "";
  if (!remote) {
    add(getReply(segment, text), "demo-reply");
    syncControls();
    if (focusInput && count < getSessionLimit(segment)) input.focus();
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
      if (focusInput && count < getSessionLimit(segment)) input.focus();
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

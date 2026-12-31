import { scenarios, getReply, getSessionLimit, guideBlocks } from "./demo-replies.mjs?v=20261230-maison";
import { advanceConversation, cleanState } from "./salon-flow.mjs?v=20261230-maison";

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
const assistant = document.getElementById("demo-assistant");
const sideTip = document.getElementById("demo-side-tip");
const hosted = document.querySelector?.('meta[name="jreis-api-mode"]')?.content === "same-origin";
const siteKey = document.querySelector?.('meta[name="jreis-turnstile-sitekey"]')?.content || "";
const validSiteKey = /^[A-Za-z0-9_-]{20,100}$/.test(siteKey) && !/^[123]x0{8}/.test(siteKey);
const publicDemo = !hosted && location.hostname === "kennejhow.github.io" && validSiteKey;
const previewDemo = hosted && location.hostname === "jreis-homologacao.kuvmds.easypanel.host" && new URLSearchParams(location.search).get("protecao")==="teste" && validSiteKey;
const protectedDemo = publicDemo || previewDemo;
const publicGate = document.getElementById("demo-verification");
const widgetHost = document.getElementById("demo-turnstile");
const generative = hosted || publicDemo;
const endpoint = previewDemo ? "/api/verified-preview" : hosted ? "/api/demo" : publicDemo ? "https://jreis-homologacao.kuvmds.easypanel.host/api/public-demo" : "http://127.0.0.1:8787/api/demo";
const remote = generative || ["localhost", "127.0.0.1"].includes(location.hostname)
  && new URLSearchParams(location.search).get("demo") === "integrado";
const defaultStatus = previewDemo ? "Teste privado da verificação antiabuso." : hosted ? "Homologação privada — GPT-6 Luna. Use apenas dados fictícios." : publicDemo ? "Confirme a verificação para experimentar a IA." : remote ? "Teste integrado local — use apenas dados fictícios." : "Simulação — respostas programadas, sem envio de dados.";
let segment = "salao", count = 0, session = "", generation = 0, controller = null;
let quickButtons = [];
let aiSession = generative;
let challenge = "", widgetId = null, scriptPromise = null;
const sessionLimit = () => aiSession ? 10 : getSessionLimit(segment);
let conversationState = cleanState(null);
let guideButtons = [];

function add(text, kind) {
  const paragraph = document.createElement("p");
  paragraph.className = kind;
  paragraph.textContent = text;
  log.append(paragraph);
  log.scrollTop = log.scrollHeight;
}

function syncControls() {
  const disabled = controller !== null || count >= sessionLimit() || (protectedDemo && !session && !challenge);
  submitButton.disabled = disabled;
  [...quickButtons, ...guideButtons].forEach(button => { button.disabled = disabled; });
  if (count >= sessionLimit() && !controller) {
    status.textContent = "Limite de " + sessionLimit() + " mensagens atingido. Reinicie a conversa para continuar.";
  }
}

function renderSuggestions(questions) {
  actions.replaceChildren();
  quickButtons = questions.slice(0,4).map(question => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = question;
    button.addEventListener("click", () => send(question, false));
    actions.append(button);
    return button;
  });
}
const leadProfiles = {
  salao:{title:"Quer um atendimento assim no seu salão?",benefit:"Veja como automatizar dúvidas sobre preços e serviços e organizar pedidos de horário.",niche:"salão de beleza"},
  clinica:{title:"Quer organizar o atendimento da sua clínica?",benefit:"Veja como responder dúvidas administrativas, organizar consultas e encaminhar casos que exigem atenção humana.",niche:"clínica odontológica"},
  restaurante:{title:"Quer organizar as reservas do seu restaurante?",benefit:"Veja como responder dúvidas sobre o cardápio e organizar pedidos de reserva sem interromper a equipe.",niche:"restaurante"},
  loja:{title:"Quer dar mais agilidade ao atendimento da sua loja?",benefit:"Veja como responder dúvidas sobre produtos, tamanhos e entrega e organizar as escolhas dos clientes.",niche:"loja de roupas"}
};
function updateLead(){
  const profile=leadProfiles[segment]||leadProfiles.salao;
  const title=document.getElementById("demo-lead-title");
  const benefit=document.getElementById("demo-lead-benefit");
  const link=document.getElementById("demo-lead-link");
  if(title)title.textContent=profile.title;
  if(benefit)benefit.textContent=profile.benefit;
  if(link){
    const text="Olá! Vi a demonstração de atendimento para "+profile.niche+" no site da J Reis Tecnologia. Gostaria de um diagnóstico gratuito para entender como automatizar meu negócio.";
    link.setAttribute("href","https://wa.me/5513992117985?text="+encodeURIComponent(text));
    link.setAttribute("data-wa","demo-"+segment);
  }
}

function loadTurnstile() {
  if (globalThis.turnstile) return Promise.resolve();
  if (!scriptPromise) scriptPromise = new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async=true;
    script.onload=resolve;
    script.onerror=()=>{scriptPromise=null;script.remove();reject(new Error("verification unavailable"));};
    document.head.append(script);
  });
  return scriptPromise;
}
async function startVerification() {
  if (!protectedDemo || !publicGate || !widgetHost) return;
  challenge="";
  publicGate.hidden=false;
  if(widgetId!==null){globalThis.turnstile?.remove(widgetId);widgetId=null;}
  const runGeneration=generation;
  syncControls();
  try{
    await loadTurnstile();
    if(runGeneration!==generation)return;
    widgetId=globalThis.turnstile.render(widgetHost,{
      sitekey:siteKey, action:"jreis_demo", appearance:"interaction-only", theme:"auto",
      callback:token=>{if(runGeneration!==generation)return;challenge=token;status.textContent="Experimente a IA. Use apenas dados fictícios.";syncControls();},
      "expired-callback":()=>{if(runGeneration!==generation || session)return;challenge="";status.textContent="Renove a verificação para continuar.";syncControls();globalThis.turnstile.reset(widgetId);},
      "error-callback":()=>{if(runGeneration!==generation || session)return;challenge="";status.textContent="Verificação indisponível. Reinicie para tentar novamente.";syncControls();}
    });
  }catch{if(runGeneration===generation)status.textContent="Verificação indisponível. Reinicie para tentar novamente.";}
}
function reset() {
  updateLead();
  generation++;
  controller?.abort();
  controller = null;
  session = "";
  count = 0;
  aiSession = generative;
  challenge = "";
  conversationState = cleanState(null);
  input.value = "";
  title.textContent = scenarios[segment].title;
  log.replaceChildren();
  actions.replaceChildren();
  const personas={salao:"Sofia",clinica:"Clara",restaurante:"Bia",loja:"Lia"};
  add(generative?"Olá! Sou "+personas[segment]+". Como posso ajudar?":getReply(segment, "Oi!"), "demo-reply");
  if(assistant) assistant.textContent = generative ? personas[segment]+" · assistente virtual de demonstração" : segment==="salao" ? "Sofia · assistente virtual de demonstração" : "Assistente virtual de demonstração";
  if(sideTip) sideTip.textContent = segment==="salao" ? "Experimente agendar manicure e pedicure, escolher um horário e confirmar. A assistente lembra o que você escolheu na conversa." : "Faça uma pergunta sobre o negócio ou experimente as sugestões.";
  const opening = advanceConversation(segment,"Oi!",conversationState);
  conversationState = opening.state;
  renderSuggestions(generative?({salao:["Quero agendar","Quanto custa?","Quais serviços?"],clinica:["Quero agendar avaliação","Quanto custa a limpeza?","Aceita convênio?"],restaurante:["Ver cardápio","Reservar uma mesa","Vocês fazem delivery?"],loja:["Quais produtos?","Tem camiseta preta M?","Como funciona a entrega?"]})[segment]:opening.suggestions);
  guideButtons = [];
  if (guidePanel && guide) {
    guidePanel.hidden = generative;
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
      button.addEventListener("click", () => { send(question, false); if (typeof log.scrollIntoView === "function") log.scrollIntoView({block:"nearest",behavior:"auto"}); });
      const reference = document.createElement("details");
      reference.className = "demo-guide-reference";
      const summary = document.createElement("summary");
      summary.textContent = "Ver resposta de referência";
      const answer = document.createElement("p");
      answer.textContent = reply;
      reference.append(summary);
      reference.append(answer);
      item.append(button);
      item.append(reference);
      list.append(item);
      return button;
    });
  }
  status.textContent = defaultStatus;
  if(publicGate)publicGate.hidden=!protectedDemo;
  const checklist=document.getElementById("demo-consumption");
  if(checklist&&generative)checklist.textContent="IA com limite de uso; dados fictícios apenas";
  syncControls();
  if(protectedDemo)startVerification();
}

async function send(message, focusInput) {
  const text = message.trim();
  if (!text || text.length > 300 || controller || count >= sessionLimit() || (protectedDemo && !session && !challenge)) return;
  count++;
  add(text, "demo-user");
  if (focusInput) input.value = "";
  if (!remote) {
    const next = advanceConversation(segment,text,conversationState);
    conversationState = next.state;
    add(next.reply, "demo-reply");
    renderSuggestions(next.suggestions);
    syncControls();
    if (focusInput && count < sessionLimit()) input.focus();
    return;
  }
  const currentGeneration = generation;
  const current = new AbortController();
  controller = current;
  syncControls();
  const timer = setTimeout(() => current.abort(), 18000);
  status.textContent = "Aguardando resposta da API…";
  const submittedChallenge = protectedDemo && !session ? challenge : "";
  if(submittedChallenge)challenge="";
  try {
    const response = await fetch(endpoint, {
      method: "POST", headers: { "Content-Type": "application/json" },
      credentials: hosted ? "same-origin" : "omit",
      ...(hosted ? { mode: "same-origin", referrerPolicy: "same-origin" } : {}), signal: current.signal,
      body: JSON.stringify({ segment, message: text, session, ...(submittedChallenge?{challenge:submittedChallenge}:{}) })
    });
    if (response.status === 401) { add("Seu acesso à homologação expirou. Atualize a página e entre novamente.", "demo-reply"); status.textContent="Acesso necessário (401)."; return; }
    if (response.status === 403 && !protectedDemo) { add("O navegador bloqueou a conexão. Atualize a página e teste novamente. (403)", "demo-reply"); status.textContent="Conexão bloqueada (403)."; return; }
    const result = await response.json();
    if (currentGeneration !== generation) return;
    if(protectedDemo && result.error==="verification_required"){session="";add("A verificação expirou. Reinicie para começar uma nova conversa.", "demo-reply");status.textContent="Verificação necessária.";return;}
    if (["budget_exhausted","public_budget_exhausted","credit_exhausted"].includes(result.error)) {
      aiSession = true;
      add(result.error==="public_budget_exhausted"?"O limite de uso público foi atingido. Volte mais tarde ou fale com nossa equipe.":result.error==="budget_exhausted"?"O limite mensal da demonstração com IA foi atingido. Nenhum novo crédito foi consumido.":"O saldo disponível da demonstração com IA acabou. Nenhum novo pagamento será solicitado aqui.","demo-reply");
      status.textContent="Demonstração generativa temporariamente indisponível.";
      return;
    }
    if(!response.ok || result.ok!==true){ add("Não foi possível concluir o atendimento. Aguarde e tente novamente. ("+response.status+")", "demo-reply"); status.textContent="Falha da API ("+response.status+")."; return; }
    if (typeof result.reply !== "string"
      || typeof result.session !== "string" || !["mock", "scripted", "ai", "screened"].includes(result.mode)) throw new Error("API");
    session = result.session;
    if(protectedDemo && publicGate){
      publicGate.hidden=true;
      if(widgetId!==null){globalThis.turnstile?.remove(widgetId);widgetId=null;}
    }
    if(["ai","screened"].includes(result.mode)) aiSession=true;
    add(result.reply, "demo-reply");
    renderSuggestions(Array.isArray(result.suggestions) && result.suggestions.every(x=>typeof x==="string") ? result.suggestions : scenarios[segment].options);
    if(result.mode==="ai"){
      if(assistant) assistant.textContent=({salao:"Sofia",clinica:"Clara",restaurante:"Bia",loja:"Lia"})[segment]+" · assistente virtual de demonstração";
      if(guidePanel)guidePanel.hidden=true;
    }
    status.textContent = result.mode === "ai" ? "GPT-6 Luna — simulação com dados fictícios" : result.mode === "screened" ? "Orientação de segurança, sem chamada à IA" : result.mode === "scripted" ? "n8n — resposta programada, sem IA" : "Teste integrado — resposta programada";
  } catch {
    if (currentGeneration === generation) {
      add("Não foi possível conectar à API. Tente novamente depois de reiniciar a conversa.", "demo-reply");
      status.textContent = "Falha de conexão; nenhuma resposta do servidor foi confirmada.";
    }
  } finally {
    clearTimeout(timer);
    if (currentGeneration === generation) {
      controller = null;
      syncControls();
      if(protectedDemo&&!session&&submittedChallenge){status.textContent += " Reinicie para tentar novamente.";}
      if (focusInput && count < sessionLimit()) input.focus();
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

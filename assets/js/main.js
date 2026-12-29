const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();
const items = document.querySelectorAll(".reveal");
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  items.forEach(item => {
    observer.observe(item);
    item.classList.add("pending");
  });
}
document.querySelectorAll("[data-wa]").forEach(link => {
  link.addEventListener("click", () => {
    const origem = link.getAttribute("data-wa");
    try {
      if (typeof gtag === "function") gtag("event", "click_whatsapp", { origem });
      if (typeof fbq === "function") fbq("track", "Contact", { origem });
    } catch (error) { /* Analytics must not interrupt navigation. */ }
  });
});

// Menu progressivo e demonstração local (sem rede ou armazenamento).
const menu=document.querySelector(".menu-toggle"), nav=document.getElementById("primary-nav");
if(menu&&nav){const mq=window.matchMedia("(max-width:1050px)");const sync=()=>{menu.hidden=!mq.matches;menu.setAttribute("aria-expanded","false");nav.dataset.collapsed=String(mq.matches)};sync();if(mq.addEventListener)mq.addEventListener("change",sync);else if(mq.addListener)mq.addListener(sync);menu.addEventListener("click",()=>{const open=menu.getAttribute("aria-expanded")!=="true";menu.setAttribute("aria-expanded",String(open));nav.dataset.collapsed=String(!open)});nav.addEventListener("click",e=>{if(mq.matches&&e.target.closest("a"))sync()});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.getAttribute("aria-expanded")==="true"){sync();menu.focus()}})}
const scenarios={salao:{title:"Salão de beleza",options:[["Quais serviços?","Exemplo: corte, escova e manicure. Posso encaminhar você à equipe."],["Quero agendar","Posso orientar sobre o agendamento. Nesta simulação nenhum horário é reservado."]]},clinica:{title:"Clínica",options:[["Como marcar consulta?","A equipe pode confirmar especialidades e horários disponíveis. Esta demonstração não oferece orientação médica."],["Qual o horário?","Exemplo: segunda a sexta, das 8h às 18h. Confirme com a clínica real."]]},restaurante:{title:"Restaurante",options:[["Ver cardápio","Exemplo: pratos executivos, massas e sobremesas. O cardápio real seria integrado aqui."],["Fazer reserva","A equipe pode confirmar disponibilidade. Nenhuma reserva real foi realizada."]]},loja:{title:"Loja",options:[["Quais produtos?","Posso apresentar categorias e encaminhar dúvidas sobre estoque."],["Como comprar?","A equipe pode confirmar preço, disponibilidade e entrega. Nenhuma compra foi realizada."]]}};
const log=document.getElementById("demo-log"),actions=document.getElementById("demo-actions"),title=document.getElementById("demo-title");let segment="salao";if(log&&actions&&title){function addMessage(text,kind){const p=document.createElement("p");p.className=kind;p.textContent=text;log.append(p);log.scrollTop=log.scrollHeight}function reset(){const s=scenarios[segment];if(!s)return;title.textContent=s.title;log.replaceChildren();actions.replaceChildren();addMessage("Olá! Como posso ajudar você hoje?","demo-reply");for(const [q,a] of s.options){const b=document.createElement("button");b.type="button";b.textContent=q;b.addEventListener("click",()=>{addMessage(q,"demo-user");addMessage(a,"demo-reply")});actions.append(b)}}document.querySelectorAll("[data-segment]").forEach(b=>b.addEventListener("click",()=>{if(!Object.hasOwn(scenarios,b.dataset.segment))return;segment=b.dataset.segment;document.querySelectorAll("[data-segment]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));reset()}));document.getElementById("demo-reset")?.addEventListener("click",reset);reset()}
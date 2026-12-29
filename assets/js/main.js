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

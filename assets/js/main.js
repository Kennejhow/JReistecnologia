document.getElementById("year").textContent = new Date().getFullYear();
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

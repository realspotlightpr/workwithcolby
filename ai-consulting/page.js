const nav = document.getElementById("nav");
const menuButton = nav.querySelector(".menu-btn");
const mobileMenu = document.getElementById("mobile-navigation");
function syncScroll() {
  nav.classList.toggle("scrolled", window.scrollY > 30);
}
function setMenu(open, restoreFocus = false) {
  nav.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  if (restoreFocus) menuButton.focus();
}
syncScroll();
window.addEventListener("scroll", syncScroll, { passive: true });
menuButton.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
mobileMenu.addEventListener("click", event => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) setMenu(false, true);
});
const desktop = window.matchMedia("(min-width: 981px)");
desktop.addEventListener("change", event => { if (event.matches) setMenu(false); });

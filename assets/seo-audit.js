(() => {
  const modal = document.querySelector("[data-seo-audit-modal]");
  if (!modal) return;

  const dialog = modal.querySelector("[role='dialog']");
  let returnFocus = null;

  function openModal(event) {
    if (event) event.preventDefault();
    returnFocus = event && event.currentTarget;
    modal.hidden = false;
    document.body.classList.add("seo-audit-open");
    requestAnimationFrame(() => modal.querySelector("input[name='name']").focus());
  }

  function closeModal() {
    modal.hidden = true;
    document.body.classList.remove("seo-audit-open");
    if (returnFocus) returnFocus.focus();
  }

  document.querySelectorAll("[data-seo-audit-open]").forEach((button) => button.addEventListener("click", openModal));
  modal.querySelectorAll("[data-seo-audit-close]").forEach((button) => button.addEventListener("click", closeModal));
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !modal.hidden) closeModal(); });

  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusable = [...dialog.querySelectorAll("button:not([disabled]), input:not([disabled]):not([type=hidden]):not([aria-hidden=true]), a[href]")];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

})();

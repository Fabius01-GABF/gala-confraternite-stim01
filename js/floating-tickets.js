import { icon } from "./main.js";

export function mountFloatingTickets(content, opts = {}) {
  const target = opts.target ? (typeof opts.target === "string" ? document.querySelector(opts.target) : opts.target) : null;
  const inBilletterieSection = !!(target && target.closest && target.closest("#pass, #billetterie, [data-billetterie-section]"));
  if (!inBilletterieSection) return;
  if (document.querySelector("[data-floating-tickets]")) return;

  const passes = content.passes || [];
  const root = document.createElement("div");
  root.className = "floating-tickets floating-tickets--section";
  root.setAttribute("data-floating-tickets", "");
  root.innerHTML = `
    <div class="floating-tickets__visuals" aria-hidden="true">
      ${passes.map((p, i) => `
        <span class="ft-ticket ft-ticket--${p.id}" style="--i:${i}">
          <img src="${p.image || p.ticketImage || ''}" alt="" loading="lazy" width="220" height="140">
          <span class="ft-ticket__shine"></span>
        </span>
      `).join("")}
    </div>
    <button class="floating-tickets__toggle" type="button" aria-expanded="false" aria-controls="floating-tickets-panel">
      ${icon("ticket")}<span>Pass dès 6 000 F</span>
    </button>
    <div class="floating-tickets__panel" id="floating-tickets-panel">
      <div class="floating-tickets__head">
        <span class="floating-tickets__title">Choisir un pass</span>
        <button class="floating-tickets__close" type="button" data-ft-close aria-label="Fermer">${icon("close")}</button>
      </div>
      <div class="floating-tickets__list">
        ${passes.map((p) => `
          <a class="floating-tickets__item floating-tickets__item--${p.id}" href="/billetterie.html?pass=${p.id}">
            <span class="floating-tickets__item-media">
              <img src="${p.image || ''}" alt="" loading="lazy" width="72" height="46">
            </span>
            <span class="floating-tickets__item-body">
              <span class="floating-tickets__item-name">${p.name}</span>
              <span class="floating-tickets__item-meta">${p.people}</span>
            </span>
            <span class="floating-tickets__item-price">${p.priceLabel}</span>
          </a>
        `).join("")}
      </div>
      <a class="floating-tickets__all" href="/billetterie.html">Voir tous les détails</a>
    </div>
  `;
  if (target) {
    target.style.position = target.style.position || "relative";
    target.appendChild(root);
  } else {
    document.body.appendChild(root);
    document.body.classList.add("has-floating-bar");
  }

  const toggle = root.querySelector(".floating-tickets__toggle");
  const closeBtn = root.querySelector("[data-ft-close]");

  const close = () => {
    root.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  };
  const open = () => {
    root.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
  };

  toggle.addEventListener("click", () => (root.classList.contains("is-open") ? close() : open()));
  closeBtn.addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("is-open")) { close(); toggle.focus(); } });
  document.addEventListener("click", (e) => {
    if (root.classList.contains("is-open") && !root.contains(e.target)) close();
  });

  if (!target) {
    let lastY = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      const y = window.scrollY;
      const down = y > lastY;
      const delta = Math.abs(y - lastY);
      const menuOpen = document.querySelector("[data-mobile-menu]")?.classList.contains("is-open");
      if (!menuOpen) {
        if (y < 80) {
          root.classList.remove("is-scroll-hidden");
        } else if (delta > 8) {
          if (down) { close(); root.classList.add("is-scroll-hidden"); }
          else root.classList.remove("is-scroll-hidden");
        }
      }
      lastY = y;
      ticking = false;
    };
    window.addEventListener("scroll", () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });

    const mobileMenu = document.querySelector("[data-mobile-menu]");
    if (mobileMenu) {
      const obs = new MutationObserver(() => {
        const open = mobileMenu.classList.contains("is-open");
        root.hidden = open;
        if (open) close();
      });
      obs.observe(mobileMenu, { attributes: true, attributeFilter: ["class"] });
    }

    document.addEventListener("dialog:open", () => { root.hidden = true; close(); });
    document.addEventListener("dialog:close", () => {
      const menuOpen = mobileMenu && mobileMenu.classList.contains("is-open");
      if (!menuOpen) root.hidden = false;
    });
  }
}

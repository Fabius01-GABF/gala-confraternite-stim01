import { icon } from "./main.js";
import { isPostGala } from "./jj-flyers.js?v=9";

function passArtwork(pass) {
  return pass.image || pass.ticketImage || "/assets/webp/ticket-solo.webp";
}

function passPrice(pass) {
  return pass.priceLabel || (pass.price ? new Intl.NumberFormat("fr-FR").format(pass.price) + " F CFA" : "");
}

function passOldPrice(pass) {
  return pass.oldPriceLabel || (pass.oldPrice ? new Intl.NumberFormat("fr-FR").format(pass.oldPrice) + " F CFA" : "");
}

function buildRows(passes) {
  return passes.map((pass) => {
    const color = ["simple", "binome", "groupe"].includes(pass.id) ? pass.id : "simple";
    const href = `/billetterie.html?pass=${encodeURIComponent(pass.id)}`;
    const art = passArtwork(pass);
    const price = passPrice(pass);
    const oldPrice = passOldPrice(pass);
    return `
      <div class="ft-ticket-row ft-ticket-row--${color}">
        <div class="ft-ticket-row__left">
          <img class="ft-ticket-row__thumb" src="${art}" alt="${pass.name}" width="42" height="54" loading="lazy">
          <div>
            <span class="ft-ticket-row__name">${pass.name}</span>
            <span class="ft-ticket-row__price">${price}${oldPrice ? ` <s class="ft-ticket-row__old-price">${oldPrice}</s>` : ""} · ${pass.people || ""}</span>
          </div>
        </div>
        <span class="ft-ticket-row__perf" aria-hidden="true"></span>
        <a class="btn btn--primary btn--sm" href="${href}" aria-label="Choisir ${pass.name} — ${price} (${pass.people || ""})">Choisir</a>
      </div>`;
  }).join("");
}

export function mountFloatingTickets(content, opts = {}) {
  if (isPostGala(content?.event?.date)) return;
  const target = opts.target ? (typeof opts.target === "string" ? document.querySelector(opts.target) : opts.target) : null;
  const inBilletterieSection = !!(target && target.closest && target.closest("#pass, #billetterie, [data-billetterie-section]"));
  if (!inBilletterieSection) return;
  if (target.querySelector("[data-floating-tickets]")) return;

  const passes = content.passes || [];
  if (!passes.length) return;

  const solo = passes.find((p) => p.id === "simple") || passes[0];
  const binome = passes.find((p) => p.id === "binome") || passes[1] || passes[0];
  const groupe = passes.find((p) => p.id === "groupe") || passes[2] || passes[0];
  const rowsHtml = buildRows(passes);
  const minPrice = passes.reduce((m, p) => Math.min(m, p.price || m), Infinity);
  const minLabel = Number.isFinite(minPrice) ? new Intl.NumberFormat("fr-FR").format(minPrice) : "";
  const pill = minLabel ? `Pass à partir de ${minLabel} F` : "Pass disponibles";
  const mobilePill = minLabel ? `Pass dès ${minLabel} F` : "Pass disponibles";
  const title = "Les trois pass du gala";
  const sub = "Sélectionne une formule pour accéder à la billetterie.";

  const root = document.createElement("div");
  root.className = "ft-root ft-root--section";
  root.setAttribute("data-floating-tickets", "");
  root.innerHTML = `
    <div class="ft-desktop">
      <div class="ft-popover" id="ft-section-popover" role="dialog" aria-modal="false" aria-labelledby="ft-section-title" hidden>
        <div class="ft-popover__header">
          <div>
            <h2 class="ft-popover__title" id="ft-section-title">${title}</h2>
            <p class="ft-popover__sub">${sub}</p>
          </div>
          <button type="button" class="ft-close-btn" data-ft-close aria-label="Fermer la fenêtre des pass">${icon("close")}</button>
        </div>
        <div class="ft-stack">${rowsHtml}</div>
      </div>
      <button type="button" class="ft-trigger" aria-expanded="false" aria-controls="ft-section-popover" aria-label="${pill} — Voir les trois formules de pass">
        <span class="ft-art-fan" aria-hidden="true">
          <img class="ft-art-ticket ft-art-ticket--binome" src="${passArtwork(binome)}" alt="" width="64" height="86">
          <img class="ft-art-ticket ft-art-ticket--simple" src="${passArtwork(solo)}" alt="" width="68" height="90">
          <img class="ft-art-ticket ft-art-ticket--groupe" src="${passArtwork(groupe)}" alt="" width="64" height="86">
        </span>
        <span class="ft-trigger__pill">${pill}</span>
      </button>
    </div>

    <div class="ft-mobile-inline">
      <button type="button" class="ft-mobile-inline__btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="ft-section-sheet">
        <span class="ft-mobile-inline__info">
          <span class="ft-mini-fan-img" aria-hidden="true">
            <img src="${passArtwork(binome)}" alt="" width="28" height="38">
            <img src="${passArtwork(solo)}" alt="" width="30" height="40">
            <img src="${passArtwork(groupe)}" alt="" width="28" height="38">
          </span>
          <span class="ft-mobile-inline__text">${mobilePill}</span>
        </span>
        <span class="ft-mobile-inline__cta">Choisir</span>
      </button>
    </div>

    <div class="ft-sheet-backdrop" id="ft-section-sheet" role="dialog" aria-modal="true" aria-labelledby="ft-sheet-title" hidden>
      <div class="ft-sheet">
        <div class="ft-sheet__handle" aria-hidden="true"></div>
        <div class="ft-sheet__header">
          <div>
            <h2 class="ft-popover__title" id="ft-sheet-title">${title}</h2>
            <p class="ft-popover__sub">${sub}</p>
          </div>
          <button type="button" class="ft-close-btn" data-ft-sheet-close aria-label="Fermer la fenêtre des pass">${icon("close")}</button>
        </div>
        <div class="ft-stack">${rowsHtml}</div>
      </div>
    </div>`;

  const host = target;
  host.style.position = host.style.position || "relative";
  host.appendChild(root);

  setupDesktop(root);
  setupSheet(root);
}

function setupDesktop(root) {
  const wrap = root.querySelector(".ft-desktop");
  const trigger = root.querySelector(".ft-trigger");
  const popover = root.querySelector(".ft-popover");
  const closeBtn = root.querySelector("[data-ft-close]");
  if (!wrap || !trigger || !popover || !closeBtn) return;
  let pinned = false;
  let hoverTimer = null;
  const open = (pin = false) => { if (pin) pinned = true; popover.hidden = false; trigger.setAttribute("aria-expanded", "true"); };
  const close = (restore = false) => { pinned = false; popover.hidden = true; trigger.setAttribute("aria-expanded", "false"); if (restore) trigger.focus(); };
  trigger.addEventListener("click", () => { if (!popover.hidden && pinned) close(false); else { open(true); closeBtn.focus(); } });
  wrap.addEventListener("mouseenter", () => { clearTimeout(hoverTimer); if (window.matchMedia("(hover:hover)").matches) open(false); });
  wrap.addEventListener("mouseleave", () => { if (!pinned) hoverTimer = setTimeout(() => { if (!pinned) close(false); }, 180); });
  closeBtn.addEventListener("click", () => close(true));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !popover.hidden) close(true); });
  document.addEventListener("click", (e) => { if (!popover.hidden && !wrap.contains(e.target)) close(false); });
}

function setupSheet(root) {
  const openBtn = root.querySelector(".ft-mobile-inline__btn");
  const backdrop = root.querySelector(".ft-sheet-backdrop");
  const sheet = root.querySelector(".ft-sheet");
  const closeBtn = root.querySelector("[data-ft-sheet-close]");
  if (!openBtn || !backdrop || !sheet || !closeBtn) return;
  let startY = 0;
  const focusable = () => Array.from(sheet.querySelectorAll('a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])'));
  const onKeydown = (e) => {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "Tab") {
      const f = focusable(); if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  const open = () => { backdrop.hidden = false; requestAnimationFrame(() => backdrop.classList.add("is-open")); openBtn.setAttribute("aria-expanded", "true"); document.body.style.overflow = "hidden"; document.addEventListener("keydown", onKeydown); closeBtn.focus(); };
  const close = () => { backdrop.classList.remove("is-open"); backdrop.hidden = true; openBtn.setAttribute("aria-expanded", "false"); document.body.style.overflow = ""; document.removeEventListener("keydown", onKeydown); openBtn.focus(); };
  openBtn.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });
  sheet.addEventListener("touchstart", (e) => { if (e.touches.length === 1) startY = e.touches[0].clientY; }, { passive: true });
  sheet.addEventListener("touchend", (e) => { if (e.changedTouches.length === 1 && e.changedTouches[0].clientY - startY > 64 && sheet.scrollTop <= 0) close(); }, { passive: true });
}

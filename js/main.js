import { CONFIG } from "../config.js";

export async function loadContent() {
  try {
    const res = await fetch(CONFIG.contentPath, { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.json();
  } catch (e) {
    console.error("Chargement content.json", e);
    const main = document.getElementById('main');
    if (main) main.insertAdjacentHTML('afterbegin', '<div class="container" style="padding:1rem 0"><p class="notice notice--warn">Impossible de charger certaines données. Recharge la page ou vérifie ta connexion.</p></div>');
    return { event:{}, navigation:[], homeAnchors:[], hero:{titleLines:[]}, marquee:{items:[]}, facts:[], about:{stats:[],body:[]}, program:{items:[]}, passes:[], ticketFlow:{steps:[]}, ticketInfo:{items:[]}, dressCode:{tips:[],gallery:[]}, generator:{steps:[],tips:[]}, committee:{poles:[]}, institutions:[], sponsors:{featured:{},levels:[]}, gallery:{items:[]}, news:{items:[]}, downloads:[], faq:[], contact:{subjects:[]}, legal:{}, footer:{note:'',credit:''} };
  }
}

const ICONS = {
  calendar: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
  location: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.5 7-11a7 7 0 1 0-14 0c0 4.5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>`,
  dress: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 3 4-2-2 6v13H7V9L5 3l4 2 3-3z"/></svg>`,
  ticket: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8z"/><path d="M9 6v12"/></svg>`,
  arrow: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
  plus: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  close: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6l-12 12"/></svg>`,
  menu: `<svg class="icon icon--menu" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.2" cy="7" r="1.45" fill="var(--or-clair)" stroke="none"/><path d="M9.5 7h10"/><circle cx="5.2" cy="12" r="1.45" fill="var(--or-clair)" stroke="none"/><path d="M9.5 12h10"/><circle cx="5.2" cy="17" r="1.45" fill="var(--or-clair)" stroke="none"/><path d="M9.5 17h10"/></svg>`,
  phone: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1A19.5 19.5 0 0 1 3.2 8.8 2 2 0 0 1 5.2 6h3a2 2 0 0 1 2 1.7c.1.9.4 1.7.7 2.5a2 2 0 0 1-.5 2.1L9.1 13a16 16 0 0 0 6.9 6.9l.7-1.3a2 2 0 0 1 2.1-.5c.8.3 1.6.6 2.5.7a2 2 0 0 1 1.7 2z"/></svg>`,
  download: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0l4-4m-4 4l-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>`,
  check: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>`
};
export function icon(name) { return ICONS[name] || ""; }

/** Construit la carte ticket perforee avec visuel flottant (utilisee sur #pass et billetterie). */
export function buildTicketCardHtml(pass, actionHtml) {
  const code = pass.codeAffiche || pass.name;
  const art = pass.image || pass.ticketImage || "/assets/webp/ticket-solo.webp";
  const price = pass.priceLabel || `${pass.price.toLocaleString("fr-FR")} F CFA`;
  const list = (pass.includes || [])
    .map((item) => `<li>${icon("check")}<span>${item}</span></li>`)
    .join("");
  return `
    <article class="tcard tcard--${pass.id}" data-pass-id="${pass.id}">
      <header class="tcard__band">
        <span class="tcard__code">${code}</span>
        <span class="tcard__status">Disponible</span>
      </header>
      <div class="tcard__stage">
        <img class="tcard__artwork" src="${art}" alt="Visuel ${pass.name}" loading="lazy" width="220" height="280">
      </div>
      <div class="tcard__top">
        <h3 class="tcard__name">${pass.name}</h3>
        <div class="tcard__price">${price}</div>
        <div class="tcard__people">${pass.people || ""}</div>
      </div>
      <div class="tcard__perforation" aria-hidden="true"><div class="tcard__perforation-line"></div></div>
      <div class="tcard__bottom">
        <ul class="tcard__list">${list}</ul>
        <div class="tcard__action">${actionHtml}</div>
      </div>
    </article>`;
}

function headerHTML(content, currentPath) {
  const nav = content.navigation.slice(0, 7);
  const navLinks = nav.map((item) => {
    const current = currentPath.endsWith(item.href) ? ' aria-current="page"' : "";
    return `<a href="${item.href}"${current}>${item.label}</a>`;
  }).join("");
  return `
  <a class="skip-link" href="#main">Aller au contenu</a>
  <header class="site-header" data-header>
    <div class="container">
      <a class="brand" href="/index.html" aria-label="Accueil Gala de Confraternité des STIM">
        <span class="brand__badge">
          <span class="brand__type-wrap">
            <span class="brand__ghost" aria-hidden="true">Gala de Confraternité des STIM<span class="brand__cursor"></span></span>
            <span class="brand__typed" data-brand-typed aria-hidden="true">Gala de Confraternité <span class="brand__typed-gold">des STIM</span></span>
          </span>
        </span>
      </a>
      <nav class="nav" aria-label="Navigation principale">${navLinks}</nav>
      <div class="header-actions">
        <a class="btn btn--primary btn--sm header-cta" href="/billetterie.html">Prendre mon pass</a>
        <button class="menu-toggle" type="button" data-menu-toggle aria-expanded="false" aria-controls="mobile-menu" aria-label="Ouvrir le menu">
          ${icon("menu")}
        </button>
      </div>
    </div>
  </header>
  <div class="mobile-menu" id="mobile-menu" data-mobile-menu aria-hidden="true">
    <div class="mobile-menu__inner">
      <div class="mobile-menu__head">
        <div>
          <span class="mobile-menu__title">Navigation · Gala STIM 1.0</span>
          <p class="mobile-menu__tagline">Accède rapidement à chaque rubrique</p>
        </div>
        <button class="mobile-menu__close" type="button" data-menu-close aria-label="Fermer le menu">${icon("close")}</button>
      </div>
      <nav class="mobile-menu__nav" aria-label="Navigation mobile">
        ${content.navigation.map((item, i) => {
          const current = currentPath.endsWith(item.href) ? ' aria-current="page"' : "";
          return `<a href="${item.href}"${current}>
            <span class="mobile-menu__link-main">
              <span class="mobile-menu__num">${String(i + 1).padStart(2, "0")}</span>
              <span class="mobile-menu__label">${item.label}</span>
            </span>
            <span class="mobile-menu__arrow" aria-hidden="true">${icon("arrow")}</span>
          </a>`;
        }).join("")}
      </nav>
      <div class="mobile-menu__cta">
        <a class="btn btn--primary" href="/billetterie.html">Prendre mon pass</a>
        <a class="btn btn--ghost" href="/j-y-serai.html">Créer mon affiche « J’y serai »</a>
        <p class="mobile-menu__meta">${content.event.dateLabel} · ${content.event.timeLabel || "22h00"} · Dress code traditionnel</p>
      </div>
    </div>
  </div>`;
}

function footerHTML(content) {
  const year = new Date().getFullYear();
  return `
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <a class="brand" href="/index.html" aria-label="Accueil Gala de Confraternité des STIM">
            <span class="brand__badge">
              <span class="brand__type-wrap">
                <span class="brand__ghost" aria-hidden="true">Gala de Confraternité des STIM<span class="brand__cursor"></span></span>
                <span class="brand__typed" data-brand-typed aria-hidden="true">Gala de Confraternité <span class="brand__typed-gold">des STIM</span></span>
              </span>
            </span>
          </a>
          <p class="footer-brand__quote">${content.footer.note}</p>
          <p class="footer-brand__org">${content.event.organizers}</p>
          <div class="footer-chips">
            <span class="footer-chip">19 déc. 2026 · 22h00</span>
            <span class="footer-chip">Dress code : ${content.event.dressCode || "Traditionnel"}</span>
          </div>
          <div class="footer-brand__actions">
            <a class="btn btn--primary btn--sm" href="/billetterie.html">Prendre mon pass</a>
            <a class="btn btn--ghost btn--sm" href="/j-y-serai.html">J’y serai</a>
          </div>
        </div>
        <div class="footer-col">
          <h3>Navigation</h3>
          <ul>
            <li><a href="/a-propos.html">À propos</a></li>
            <li><a href="/programme.html">Programme</a></li>
            <li><a href="/billetterie.html">Billetterie</a></li>
            <li><a href="/j-y-serai.html">J’y serai</a></li>
            <li><a href="/sponsors.html">Sponsors</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h3>Ressources</h3>
          <ul>
            <li><a href="/etablissements.html">Établissements</a></li>
            <li><a href="/galerie.html">Galerie</a></li>
            <li><a href="/actualites.html">Actualités</a></li>
            <li><a href="/telechargements.html">Téléchargements</a></li>
            <li><a href="/lieu.html">Lieu & accès</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h3>Contact</h3>
          <ul>
            <li><a href="${content.event.whatsapp}" target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
            <li><a href="/contact.html">Formulaire de contact</a></li>
            <li><a href="/mentions-legales.html">Mentions légales</a></li>
            <li><a href="/confidentialite.html">Confidentialité</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${year} Gala de Confraternité des STIM. Tous droits réservés.</span>
        <span class="footer-credit">Conçu avec <svg class="footer-heart" viewBox="0 0 24 24" role="img" aria-label="❤️"><defs><linearGradient id="footer-heart-grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFD93A"/><stop offset="50%" stop-color="#F5A623"/><stop offset="100%" stop-color="#E53935"/></linearGradient></defs><path fill="url(#footer-heart-grad)" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg> par gabf graphika</span>
      </div>
    </div>
  </footer>`;
}

function setupMenu() {
  const toggle = document.querySelector("[data-menu-toggle]");
  const menu = document.querySelector("[data-mobile-menu]");
  if (!toggle || !menu) return;
  const close = () => {
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Ouvrir le menu");
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    document.querySelector("[data-header]")?.classList.remove("is-hidden");
  };
  const open = () => {
    document.querySelector("[data-header]")?.classList.remove("is-hidden");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Fermer le menu");
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };
  const closeBtn = menu.querySelector("[data-menu-close]");
  toggle.addEventListener("click", () => (menu.classList.contains("is-open") ? close() : open()));
  closeBtn?.addEventListener("click", close);
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("is-open")) close(); });
}

function mountAmbientMotes() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const bg = document.querySelector(".site-bg");
  if (!bg || bg.querySelector(".site-bg__mote")) return;
  const motes = [
    { left: "8%", size: 4, dur: 17, delay: -3, dx: 22, op: 0.42 },
    { left: "18%", size: 3, dur: 22, delay: -11, dx: -18, op: 0.32 },
    { left: "29%", size: 5, dur: 19, delay: -7, dx: 28, op: 0.38 },
    { left: "41%", size: 3, dur: 24, delay: -15, dx: -24, op: 0.3 },
    { left: "53%", size: 4, dur: 16, delay: -5, dx: 20, op: 0.45 },
    { left: "64%", size: 5, dur: 21, delay: -13, dx: -26, op: 0.35 },
    { left: "75%", size: 3, dur: 18, delay: -9, dx: 18, op: 0.4 },
    { left: "86%", size: 4, dur: 23, delay: -2, dx: -20, op: 0.36 },
    { left: "93%", size: 3, dur: 20, delay: -14, dx: 16, op: 0.32 },
  ];
  bg.innerHTML = motes.map((m) =>
    `<span class="site-bg__mote" style="left:${m.left};width:${m.size}px;height:${m.size}px;--dur-mote:${m.dur}s;animation-delay:${m.delay}s;--mote-dx:${m.dx}px;--mote-op:${m.op}"></span>`
  ).join("");
}

function initCardSpotlight() {
  if (document.documentElement.dataset.spotlightInit) return;
  if (!window.matchMedia("(hover: hover)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.dataset.spotlightInit = "1";
  const selector = ".card, .program-card, .info-card, .inst-mini, .sponsor-feature, .quote-card, .cta-banner, .fact, .tcard";
  let rafId = 0;
  let lastEv = null;
  document.addEventListener("pointermove", (e) => {
    lastEv = e;
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      const card = lastEv?.target?.closest?.(selector);
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${lastEv.clientX - r.left}px`);
      card.style.setProperty("--my", `${lastEv.clientY - r.top}px`);
    });
  }, { passive: true });
}

function initMusicPlayer() {
  if (document.querySelector("[data-music-player]")) return;
  const playSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="7,5 19,12 7,19"/></svg>`;
  const pauseSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`;

  const audio = document.createElement("audio");
  audio.loop = true;
  audio.preload = "auto";
  audio.volume = 0.4;
  audio.innerHTML = `<source src="/musique/single.mp3?v=2" type="audio/mpeg"><source src="/musique/single.mpeg?v=2" type="audio/mpeg">`;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "music-player";
  btn.setAttribute("data-music-player", "");
  btn.setAttribute("aria-pressed", "false");
  btn.setAttribute("aria-label", "Lire la musique d’ambiance");
  btn.innerHTML = `
    <span class="music-player__btn" aria-hidden="true">${playSvg}</span>
    <span class="music-player__meta">
      <span class="music-player__title">Bamanou · Stan Tohon</span>
      <span class="music-player__sub" data-music-state>Écouter</span>
    </span>
    <span class="music-eq" aria-hidden="true"><span></span><span></span><span></span></span>`;

  const actions = document.querySelector(".header-actions");
  document.body.appendChild(audio);
  if (actions) actions.prepend(btn);
  else document.body.appendChild(btn);

  const iconWrap = btn.querySelector(".music-player__btn");
  const stateEl = btn.querySelector("[data-music-state]");
  const KEY_STATE = "gala-stim-music-playing";
  const KEY_TIME = "gala-stim-music-time";
  const KEY_TRACK = "gala-stim-music-track";
  const TRACK_ID = "bamanou-v2";

  if (sessionStorage.getItem(KEY_TRACK) !== TRACK_ID) {
    sessionStorage.setItem(KEY_TRACK, TRACK_ID);
    sessionStorage.removeItem(KEY_TIME);
  }

  const syncUI = (playing) => {
    btn.classList.toggle("is-playing", playing);
    btn.setAttribute("aria-pressed", playing ? "true" : "false");
    btn.setAttribute("aria-label", playing ? "Mettre en pause la musique d’ambiance" : "Lire la musique d’ambiance");
    iconWrap.innerHTML = playing ? pauseSvg : playSvg;
    stateEl.textContent = playing ? "En lecture" : "Écouter";
  };

  audio.addEventListener("play", () => syncUI(true));
  audio.addEventListener("playing", () => syncUI(true));
  audio.addEventListener("pause", () => syncUI(false));
  audio.addEventListener("error", () => syncUI(false));
  audio.addEventListener("ended", () => {
    if (sessionStorage.getItem(KEY_STATE) !== "0") {
      try { audio.currentTime = 0; } catch {}
      audio.play().catch(() => syncUI(false));
    }
  });

  const savedTime = parseFloat(sessionStorage.getItem(KEY_TIME) || "0");
  if (Number.isFinite(savedTime) && savedTime > 0) {
    audio.addEventListener("canplay", () => {
      try {
        if (!Number.isFinite(audio.duration) || savedTime >= audio.duration - 1) return;
        for (let i = 0; i < audio.seekable.length; i++) {
          if (savedTime >= audio.seekable.start(i) && savedTime <= audio.seekable.end(i)) {
            audio.currentTime = savedTime;
            break;
          }
        }
      } catch {
        // Ignore seek errors on servers without byte-range support
      }
    }, { once: true });
  }
  let lastSavedAt = 0;
  audio.addEventListener("timeupdate", () => {
    if (audio.paused) return;
    const now = Date.now();
    if (now - lastSavedAt > 1000) {
      lastSavedAt = now;
      sessionStorage.setItem(KEY_TIME, String(audio.currentTime || 0));
    }
  });
  window.addEventListener("pagehide", () => {
    if (!audio.paused) sessionStorage.setItem(KEY_TIME, String(audio.currentTime || 0));
  });

  const UNLOCK_EVENTS = ["click", "touchend", "keydown"];
  const disarmUnlock = () => {
    UNLOCK_EVENTS.forEach((evt) => document.removeEventListener(evt, unlock, true));
  };

  let pendingPlay = null;
  const startPlayback = async () => {
    if (pendingPlay) return pendingPlay;
    pendingPlay = (async () => {
      try {
        if (audio.error) audio.load();
        await audio.play();
        sessionStorage.setItem(KEY_STATE, "1");
        syncUI(true);
        disarmUnlock();
        return true;
      } catch {
        syncUI(false);
        return false;
      } finally {
        pendingPlay = null;
      }
    })();
    return pendingPlay;
  };

  const pausePlayback = () => {
    disarmUnlock();
    audio.pause();
    sessionStorage.setItem(KEY_STATE, "0");
    sessionStorage.setItem(KEY_TIME, String(audio.currentTime || 0));
    syncUI(false);
  };

  const unlock = (e) => {
    if (btn.contains(e.target)) return;
    if (sessionStorage.getItem(KEY_STATE) === "0") {
      disarmUnlock();
      return;
    }
    if (audio.paused) startPlayback();
    else disarmUnlock();
  };

  btn.addEventListener("click", () => {
    if (audio.paused) startPlayback();
    else pausePlayback();
  });

  const pref = sessionStorage.getItem(KEY_STATE);
  if (pref !== "0") {
    startPlayback().then((ok) => {
      if (ok || sessionStorage.getItem(KEY_STATE) === "0") return;
      UNLOCK_EVENTS.forEach((evt) => document.addEventListener(evt, unlock, { capture: true, passive: true }));
    });
  }
}

function initHeaderTypewriter() {
  const els = [...document.querySelectorAll("[data-brand-typed]")].filter((el) => !el.dataset.twBound);
  if (!els.length) return;
  els.forEach((el) => { el.dataset.twBound = "1"; });
  const prefix = "Gala de Confraternité ";
  const full = `${prefix}des STIM`;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const html = `${prefix}<span class="brand__typed-gold">des STIM</span>`;
    els.forEach((el) => { el.innerHTML = html; });
    return;
  }

  let len = 0;
  let deleting = false;
  let timerId = 0;

  const draw = () => {
    const slice = full.slice(0, len);
    const whitePart = slice.slice(0, prefix.length);
    const goldPart = slice.slice(prefix.length);
    const html = `${whitePart}${goldPart ? `<span class="brand__typed-gold">${goldPart}</span>` : ""}<span class="brand__cursor" aria-hidden="true"></span>`;
    els.forEach((el) => { el.innerHTML = html; });
  };

  const step = () => {
    if (!deleting) {
      if (len < full.length) {
        len += 1;
        draw();
        timerId = setTimeout(step, 68);
      } else {
        deleting = true;
        timerId = setTimeout(step, 2200);
      }
    } else if (len > 0) {
      len -= 1;
      draw();
      timerId = setTimeout(step, 38);
    } else {
      deleting = false;
      timerId = setTimeout(step, 420);
    }
  };

  draw();
  timerId = setTimeout(step, 180);
  window.addEventListener("pagehide", () => clearTimeout(timerId), { once: true });
}

export function mountShell(content) {
  const mountHeader = document.querySelector("[data-mount-header]");
  const mountFooter = document.querySelector("[data-mount-footer]");
  const path = window.location.pathname.replace(/\/$/, "") || "/index.html";
  if (mountHeader) mountHeader.innerHTML = headerHTML(content, path);
  if (mountFooter) mountFooter.innerHTML = footerHTML(content);
  setupMenu();
  initHeaderTypewriter();
  mountAmbientMotes();
  initCardSpotlight();
  initMusicPlayer();

  let progress = document.querySelector(".scroll-progress");
  if (!progress) {
    progress = document.createElement("div");
    progress.className = "scroll-progress";
    progress.setAttribute("aria-hidden", "true");
    document.body.prepend(progress);
  }

  const header = document.querySelector('[data-header]');
  let lastY = window.scrollY;
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    progress.style.setProperty("--scroll-p", String(Math.min(1, Math.max(0, y / maxScroll))));
    if (header) {
      const down = y > lastY;
      const delta = Math.abs(y - lastY);
      header.classList.toggle('scrolled', y > 12);
      if (y <= 12) {
        header.classList.remove('is-hidden');
      } else if (delta > 6 && !document.querySelector('[data-mobile-menu].is-open')) {
        header.classList.toggle('is-hidden', down);
      }
    }
    lastY = y;
    ticking = false;
  };
  onScroll();
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  requestAnimationFrame(() => initReveal());
}

export function initAccordions(root = document) {
  const targets = root.matches?.("[data-accordion]") ? [root] : [...root.querySelectorAll("[data-accordion]")];
  targets.forEach((acc) => {
    acc.querySelectorAll(".accordion__trigger").forEach((btn) => {
      if (btn.dataset.accBound) return;
      btn.dataset.accBound = "1";
      btn.addEventListener("click", () => {
        const expanded = btn.getAttribute("aria-expanded") === "true";
        const panel = document.getElementById(btn.getAttribute("aria-controls"));
        btn.setAttribute("aria-expanded", String(!expanded));
        if (panel) panel.hidden = expanded;
      });
    });
  });
}

export function initReveal(root = document) {
  const autoCandidates = root.querySelectorAll(".section__head, .fact, .program-card, .info-card, .inst-mini, .sponsor-feature, .tcard, .step");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && "IntersectionObserver" in window) {
    autoCandidates.forEach((el) => {
      if (!el.hasAttribute("data-reveal") && !el.closest("[data-reveal]") && el.getBoundingClientRect().top > window.innerHeight * 0.92) {
        el.setAttribute("data-reveal", "");
      }
    });
  }
  const items = [...root.querySelectorAll("[data-reveal]:not([data-reveal-bound])")];
  if (!items.length) return;
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach((el) => { el.setAttribute("data-reveal-bound", "1"); el.classList.add("is-visible"); });
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } });
  }, { threshold: 0.1 });
  items.forEach((el, i) => {
    el.setAttribute("data-reveal-bound", "1");
    if (!el.style.getPropertyValue("--reveal-delay")) el.style.setProperty("--reveal-delay", `${(i % 6) * 55}ms`);
    if (el.getBoundingClientRect().top <= window.innerHeight * 0.92) {
      el.classList.add("is-visible");
    } else {
      io.observe(el);
    }
  });
}

export function formatPrice(value) {
  return new Intl.NumberFormat("fr-FR").format(value) + " F CFA";
}
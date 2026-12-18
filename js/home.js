import { icon, buildTicketCardHtml } from "./main.js";
import { getBeninDaysLeft, resolveProgramDescription, resolveProgramData } from "./jj-flyers.js?v=8";

function fmt(n) { return String(n).padStart(2, "0"); }

export function initCountdown(targetDate) {
  const root = document.getElementById("countdown");
  if (!root || !targetDate) return;
  root.classList.add("countdown--enhanced");

  const isoTarget = String(targetDate).includes("T") ? String(targetDate) : `${targetDate}T21:00:00+01:00`;
  const target = new Date(isoTarget).getTime();
  if (!Number.isFinite(target)) return;

  const targetDay = String(targetDate).slice(0, 10);
  const els = {
    days: root.querySelector('[data-count="days"]'),
    hours: root.querySelector('[data-count="hours"]'),
    minutes: root.querySelector('[data-count="minutes"]'),
    seconds: root.querySelector('[data-count="seconds"]'),
  };
  const prev = {};
  let timerId = null;

  const setVal = (key, val) => {
    const el = els[key];
    if (!el) return;
    const v = fmt(val);
    if (prev[key] === v) return;
    prev[key] = v;
    el.textContent = v;
    const unit = el.closest(".countdown__unit");
    if (unit) {
      unit.classList.remove("is-tick");
      void unit.offsetWidth;
      unit.classList.add("is-tick");
    }
  };

  const render = () => {
    const now = Date.now();
    const diff = target - now;
    if (diff <= 0) {
      // Compare in Benin time (UTC+1) so midnight transitions match the event timezone.
      const todayBenin = new Date(now + 3600000).toISOString().slice(0, 10);
      root.classList.add("is-ended");
      root.innerHTML = `<p class="countdown__message">${todayBenin === targetDay ? "C’est aujourd’hui. Tous STIM, une même soirée." : "L’Édition 1.0 a eu lieu. Merci d’avoir été là."}</p>`;
      return 0;
    }
    const s = Math.floor(diff / 1000);
    setVal("days", Math.floor(s / 86400));
    setVal("hours", Math.floor((s % 86400) / 3600));
    setVal("minutes", Math.floor((s % 3600) / 60));
    setVal("seconds", s % 60);
    return (diff % 1000) || 1000;
  };

  const scheduleNext = () => {
    clearTimeout(timerId);
    const delay = render();
    if (delay > 0) timerId = setTimeout(scheduleNext, delay + 10);
  };

  const onVisibility = () => {
    if (!document.hidden) scheduleNext();
  };

  scheduleNext();
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    clearTimeout(timerId);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

function renderMarquee(content) {
  const track = document.getElementById("marquee-track");
  if (!track) return;
  const items = content.marquee?.items || [];
  const chunk = items.map((t) => `<span class="marquee__item">${t}</span>`).join("");
  track.innerHTML = chunk + chunk;
}

function renderAnchorNav(content) {
  const root = document.getElementById("anchor-nav");
  if (!root) return;
  root.innerHTML = (content.homeAnchors || []).map((a) =>
    `<a class="anchor-nav__link" href="${a.href}"><span>${a.num}</span>${a.label}</a>`
  ).join("") + `<a class="anchor-nav__cta btn btn--primary btn--sm" href="/billetterie.html">Prendre mon pass</a>`;
}

function renderFacts(content) {
  const grid = document.getElementById("facts-grid");
  if (!grid) return;
  grid.innerHTML = (content.facts || []).map((f) => `
    <div class="fact">
      ${icon(f.icon)}
      <div>
        <div class="fact__label">${f.label}</div>
        <div class="fact__value">${f.href ? `<a href="${f.href}" style="text-decoration:underline;text-decoration-color:rgba(245,166,35,.35);text-underline-offset:3px">${f.value}</a>` : f.value}</div>
        <div class="fact__note">${f.note}</div>
      </div>
    </div>
  `).join("");
}

function renderAbout(content) {
  const stats = document.getElementById("about-stats");
  if (stats) {
    stats.innerHTML = (content.about?.stats || []).map((s) => `
      <div class="stat"><span class="stat__value">${s.value}</span><span class="stat__label">${s.label}</span></div>
    `).join("");
  }
  const toggle = document.getElementById("about-toggle");
  const more = document.getElementById("about-more");
  if (toggle && more) {
    toggle.addEventListener("click", () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
      more.hidden = expanded;
      toggle.textContent = expanded ? "En savoir plus" : "Réduire";
    });
  }
}

function renderProgram(content) {
  const grid = document.getElementById("program-grid");
  if (!grid) return;
  const prog = resolveProgramData(content.program, content.event?.date);
  const items = prog.items || [];
  const hostReady = getBeninDaysLeft(content.event?.date) <= 11;
  const titleEl = document.getElementById("home-program-title");
  const leadEl = document.getElementById("home-program-lead");
  if (prog.revealed) {
    if (titleEl) titleEl.innerHTML = `Les temps forts de la <span class="gold-text">journée</span>`;
    if (leadEl && prog.intro) leadEl.textContent = prog.intro;
  }
  const ctaWrap = grid.parentElement?.querySelector(".section-cta");
  if (hostReady && ctaWrap && !ctaWrap.querySelector("[data-host-cta]")) {
    ctaWrap.insertAdjacentHTML("beforeend", `<a class="btn btn--ghost" href="/programme.html#invites" data-host-cta>${prog.revealed ? "Artistes, animateur &amp; DJ" : "Animateur &amp; invités"}</a>`);
  }
  grid.innerHTML = items.map((it) => `
    <article class="program-card">
      ${it.image ? `<div class="program-card__media"><img src="${it.image}" alt="${it.title}" loading="lazy" decoding="async"></div>` : ""}
      <div class="program-card__meta">
        <span class="program-card__time">${it.time}</span>
        <span class="badge-status ${it.status === "confirme" ? "badge-status--ok" : "badge-status--soon"}">${it.status === "confirme" ? "Confirmé" : "Bientôt"}</span>
      </div>
      <h3 class="program-card__title">${it.title}</h3>
      <p class="program-card__desc">${resolveProgramDescription(it, content.event?.date)}</p>
    </article>
  `).join("");
}

function renderPasses(content) {
  const grid = document.getElementById("pass-grid");
  if (!grid) return;
  grid.innerHTML = (content.passes || [])
    .map((p) => buildTicketCardHtml(p, `<a class="btn btn--primary" href="/billetterie.html?pass=${encodeURIComponent(p.id)}">Choisir ${p.name}</a>`))
    .join("");
}

function renderTicketInfo(content) {
  const info = document.getElementById("ticket-info");
  if (info) {
    info.innerHTML = (content.ticketInfo?.items || []).map((it) => `
      <div class="info-card"><h3>${it.title}</h3><p>${it.text}</p></div>
    `).join("");
  }
  const flow = document.getElementById("ticket-flow");
  if (flow) {
    flow.innerHTML = (content.ticketFlow?.steps || []).map((s, i) => `
      <li class="step"><span class="step__num">${i + 1}</span><div><strong>${s.title}</strong><p>${s.text}</p></div></li>
    `).join("");
  }
}

function renderInstitutions(content) {
  const root = document.getElementById("institutions-mini");
  if (!root) return;
  root.innerHTML = (content.institutions || []).map((inst) => `
    <div class="inst-mini">
      <div class="inst-mini__logo">${inst.logo ? `<img src="${inst.logo}" alt="Logo ${inst.name}" loading="lazy" decoding="async" width="56" height="40">` : `<span style="font-size:.65rem;color:var(--muted);font-weight:700">À venir</span>`}</div>
      <div>
        <div class="inst-mini__name">${inst.name}</div>
        <div class="inst-mini__full">${inst.fullName}</div>
      </div>
    </div>
  `).join("");
}

function renderSponsors(content) {
  const confirmedRoot = document.getElementById("sponsor-confirmed");
  const allSponsors = [
    ...(content.sponsors?.featured ? [content.sponsors.featured] : []),
    ...(content.sponsors?.confirmed || [])
  ];
  if (confirmedRoot) {
    confirmedRoot.innerHTML = allSponsors.map((i) => {
      const action = i.url ? `<a class="btn btn--ghost btn--sm" href="${i.url}" target="_blank" rel="noopener noreferrer">${i.urlLabel || "Voir"}</a>` : `<span class="badge-status badge-status--soon">${i.urlLabel || "Lien à confirmer"}</span>`;
      return `
      <article class="sponsor-feature sponsor-feature--card">
        <div class="sponsor-feature__logo"><img src="${i.logo}" alt="Logo ${i.name}" loading="lazy" decoding="async" width="96" height="96"></div>
        <div>
          <p class="sponsor-feature__label">${i.label || "Sponsor confirmé"}</p>
          <h3 class="sponsor-feature__name">${i.name}</h3>
          <p class="sponsor-feature__text">${i.text || ""}</p>
        </div>
        <div>${action}</div>
      </article>`;
    }).join("");
  }
  const logosRoot = document.getElementById("sponsor-logos");
  if (logosRoot) {
    const partners = content.sponsors?.partners || [];
    logosRoot.innerHTML = partners.map((p) => `
      <div class="partner-logo-tile" title="${p.name}">
        <div class="partner-logo-tile__img"><img src="${p.logo}" alt="Logo ${p.name}" loading="lazy" decoding="async" width="96" height="96"></div>
        <span class="partner-logo-tile__name">${p.name}</span>
      </div>`).join("");
  }
}

function renderFaq(content) {
  const root = document.getElementById("home-faq");
  if (!root) return;
  const items = (content.faq || []).slice(0, 5);
  root.innerHTML = items.map((item, i) => {
    const id = `faq-h-${i}`;
    return `
      <div class="accordion__item">
        <button class="accordion__trigger" id="${id}-q" aria-expanded="false" aria-controls="${id}-a">
          <span>${item.q}</span>
          ${icon("plus")}
        </button>
        <div class="accordion__panel" id="${id}-a" role="region" aria-labelledby="${id}-q" hidden>
          <p>${item.a}</p>
        </div>
      </div>`;
  }).join("");
}

function initAnchorSpy() {
  const links = [...document.querySelectorAll(".anchor-nav__link[href^='#']")];
  if (!links.length || !("IntersectionObserver" in window)) return;
  const sections = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if (!sections.length) return;
  const setActive = (id) => {
    links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${id}`));
  };
  const io = new IntersectionObserver((entries) => {
    const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
    if (visible[0]?.target?.id) setActive(visible[0].target.id);
  }, { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.4] });
  sections.forEach((s) => io.observe(s));
}

export async function initHome(content) {
  renderMarquee(content);
  renderAnchorNav(content);
  renderFacts(content);
  renderAbout(content);
  renderProgram(content);
  renderPasses(content);
  renderTicketInfo(content);
  renderInstitutions(content);
  renderSponsors(content);
  renderFaq(content);
  initCountdown(content.event?.countdownTarget || content.event?.date || "2026-12-19T21:00:00+01:00");
  initAnchorSpy();
  const passSection = document.querySelector("#pass .container") || document.getElementById("pass");
  if (passSection) {
    const { mountFloatingTickets } = await import("./floating-tickets.js");
    mountFloatingTickets(content, { target: passSection });
  }
}
import { icon, buildTicketCardHtml } from "./main.js";
import { getBeninDaysLeft, isPostGala, resolveProgramDescription, resolveProgramData } from "./jj-flyers.js?v=9";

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
      root.closest("[data-reveal]")?.classList.add("is-visible");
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
  const postGala = isPostGala(content.event?.date);
  const items = postGala
    ? [
        "Merci à tous pour cette magnifique Édition 1.0 !",
        "Gala de Confraternité des STIM",
        "19 décembre 2026 · Princesse Hôtel",
        "Retour en images dans la galerie",
        "Rendez-vous à la prochaine édition",
        "Tous STIM, une même soirée.",
      ]
    : content.marquee?.items || [];
  const chunk = items.map((t) => `<span class="marquee__item">${t}</span>`).join("");
  track.innerHTML = chunk + chunk;
}

function renderAnchorNav(content) {
  const root = document.getElementById("anchor-nav");
  if (!root) return;
  const postGala = isPostGala(content.event?.date);
  const ctaHref = postGala ? "/galerie.html" : "/billetterie.html";
  const ctaLabel = postGala ? "Voir la galerie" : "Prendre mon pass";
  root.innerHTML = (content.homeAnchors || []).map((a) => {
    const label = postGala && a.href === "#j-y-serai" ? "Merci" : a.label;
    return `<a class="anchor-nav__link" href="${a.href}"><span>${a.num}</span>${label}</a>`;
  }).join("") + `<a class="anchor-nav__cta btn btn--primary btn--sm" href="${ctaHref}">${ctaLabel}</a>`;
}

function renderFacts(content) {
  const grid = document.getElementById("facts-grid");
  if (!grid) return;
  const postGala = isPostGala(content.event?.date);
  const facts = (content.facts || []).map((f) => {
    if (!postGala) return f;
    if (f.label === "Pass") {
      return {
        label: "Édition 1.0",
        value: "Clôturée avec succès",
        note: "Voir la galerie & souvenirs",
        icon: "ticket",
        href: "/galerie.html",
      };
    }
    if (f.label === "Lieu") {
      return { ...f, note: "Abomey · Samedi 19 déc. 2026" };
    }
    return f;
  });
  grid.innerHTML = facts.map((f) => `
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
  const postGala = isPostGala(content.event?.date);
  grid.innerHTML = (content.passes || [])
    .map((p) =>
      buildTicketCardHtml(
        p,
        postGala
          ? `<span class="btn btn--ghost" aria-disabled="true" style="opacity:.6;pointer-events:none">Billetterie clôturée</span>`
          : `<a class="btn btn--primary" href="/billetterie.html?pass=${encodeURIComponent(p.id)}">Choisir ${p.name}</a>`,
        { closed: postGala }
      )
    )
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

function applyPostGalaHome(content) {
  if (!isPostGala(content.event?.date)) return;

  const promo = document.querySelector(".hero .promo-banner");
  if (promo) {
    promo.setAttribute("href", "/galerie.html");
    promo.innerHTML = `
      <span class="promo-banner__badge">Édition 1.0 · Clôturée</span>
      <span class="promo-banner__text">Merci d’avoir illuminé la soirée du <strong>19 décembre</strong> à Princesse Hôtel !</span>
      <span class="promo-banner__cta">Voir la galerie →</span>`;
  }

  const heroLead = document.querySelector(".hero__lead");
  if (heroLead) {
    heroLead.textContent = "Merci à tous les étudiants des STIM du centre universitaire d’Abomey, artistes, animateurs et partenaires qui ont fait de cette Édition 1.0 une soirée inoubliable.";
  }

  const heroActions = document.querySelector(".hero .hero__actions");
  if (heroActions) {
    heroActions.innerHTML = `
      <a class="btn btn--primary" href="/galerie.html">Voir la galerie</a>
      <a class="btn btn--ghost" href="/actualites.html">Bilan &amp; remerciements</a>`;
  }

  const aboutTitle = document.querySelector("#a-propos h2");
  if (aboutTitle) aboutTitle.innerHTML = `Une première soirée qui a rassemblé les <span class="gold-text">STIM</span>`;
  const aboutLead = document.querySelector("#a-propos .lead");
  if (aboutLead) {
    aboutLead.textContent = "Le Gala de Confraternité des STIM a rassemblé, le 19 décembre 2026 à Princesse Hôtel, les étudiants des STIM du centre universitaire d’Abomey autour de la fraternité et de l’élégance traditionnelle.";
  }

  const progTitle = document.getElementById("home-program-title");
  if (progTitle) progTitle.innerHTML = `Les temps forts de <span class="gold-text">l’Édition 1.0</span>`;
  const progLead = document.getElementById("home-program-lead");
  if (progLead) {
    progLead.textContent = "Revivez les trois grands rendez-vous qui ont rythmé la journée et la soirée du samedi 19 décembre 2026.";
  }

  const passTitle = document.querySelector("#pass .section__head h2");
  if (passTitle) passTitle.innerHTML = `Billetterie <span class="gold-text">clôturée</span>`;
  const passLead = document.querySelector("#pass .section__head .lead");
  if (passLead) {
    passLead.textContent = "Les réservations pour l’Édition 1.0 sont désormais terminées. Voici le récapitulatif des trois formules qui étaient proposées.";
  }
  const passNotice = document.querySelector("#pass .promo-note");
  if (passNotice) {
    passNotice.classList.remove("notice--warn");
    passNotice.classList.add("notice--ok");
    passNotice.innerHTML = `<span class="promo-banner__badge">Édition 1.0 terminée</span><span><strong>Billetterie clôturée :</strong> merci à toutes celles et ceux qui ont réservé leur pass ! Les meilleurs moments arrivent bientôt dans la galerie.</span>`;
  }

  const ticketLead = document.querySelector("#ton-ticket .lead");
  if (ticketLead) ticketLead.textContent = "Rappel du parcours de billetterie utilisé lors de l’Édition 1.0.";

  const jysSection = document.getElementById("j-y-serai");
  if (jysSection) {
    const split = jysSection.querySelector(".split");
    if (split) {
      split.innerHTML = `
        <div class="is-visible" data-reveal>
          <p class="eyebrow">04 — Remerciements</p>
          <h2>À tous ceux qui ont fait vibrer <span class="gold-text">cette soirée</span></h2>
          <p class="lead" style="margin-top:1rem">Participants, partenaires, invités et équipes d’organisation : votre présence et votre soutien ont fait de ce gala un moment de partage, d’unité et de fierté pour toute la communauté des STIM. Du fond du cœur, <strong>merci</strong>.</p>
          <ol class="steps" style="margin:1.5rem 0">
            <li class="step"><span class="step__num">★</span><div><strong>Merci · Akpé · Echeoun · Kuché</strong><p class="muted" style="font-size:.9rem">Thank you everyone · Gracias a todos.</p></div></li>
            <li class="step"><span class="step__num">★</span><div><strong>&amp; À l’année prochaine…</strong><p class="muted" style="font-size:.9rem">Cap vers l’Édition 2.0 du Gala de Confraternité des STIM.</p></div></li>
          </ol>
          <div style="display:flex;gap:.75rem;flex-wrap:wrap">
            <a class="btn btn--primary" href="/galerie.html">Voir la galerie</a>
            <a class="btn btn--ghost" href="/assets/affiches/MERCI_EDITION_1.jpg" download>Télécharger l’affiche Merci</a>
          </div>
        </div>
        <div class="is-visible" data-reveal>
          <div class="poster-preview">
            <img src="/assets/affiches/MERCI_EDITION_1.jpg" alt="Affiche officielle de remerciement du Gala de Confraternité des STIM — MERCI et À l’année prochaine" loading="lazy" decoding="async" width="1080" height="1080">
          </div>
        </div>`;
    }
  }

  const spTitle = document.querySelector("#sponsors .section__head h2");
  if (spTitle) spTitle.innerHTML = `Ils ont soutenu la <span class="gold-text">première édition</span>`;
  const spCallTitle = document.querySelector("#sponsors .sponsor-call h3");
  if (spCallTitle) spCallTitle.textContent = "Partenaires pour la prochaine édition";
  const spCallText = document.querySelector("#sponsors .sponsor-call .muted");
  if (spCallText) {
    spCallText.textContent = "Merci aux sponsors de l’Édition 1.0 ! Vous souhaitez associer votre marque à la prochaine édition du Gala des STIM ?";
  }

  const contactBanner = document.querySelector("#contact-teaser .cta-banner");
  if (contactBanner) {
    const cSub = contactBanner.querySelector(".muted");
    const cActions = contactBanner.querySelector(".cta-banner__actions");
    if (cSub) {
      cSub.textContent = "Le formulaire en ligne est clôturé ; contactez directement le comité sur WhatsApp ou par téléphone.";
    }
    if (cActions) {
      cActions.innerHTML = `
        <a class="btn btn--primary" href="${content.event?.whatsapp || "https://wa.me/2290162382449"}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <a class="btn btn--ghost" href="${content.event?.contactPhoneHref || "tel:+2290162382449"}">Appeler le comité</a>`;
    }
  }

  const finalCta = document.querySelector(".final-cta__inner");
  if (finalCta) {
    const fH2 = finalCta.querySelector("h2");
    const fLead = finalCta.querySelector(".lead");
    const fBtns = finalCta.querySelector(".hero__actions");
    if (fH2) fH2.innerHTML = `Merci d’avoir <span class="gold-text">été là !</span>`;
    if (fLead) fLead.textContent = "Retrouvez toutes les affiches officielles, la rétrospective complète et bientôt les photos souvenirs de cette Édition 1.0.";
    if (fBtns) {
      fBtns.innerHTML = `
        <a class="btn btn--primary" href="/galerie.html">Voir la galerie</a>
        <a class="btn btn--ghost" href="/actualites.html">Lire les actualités</a>`;
    }
  }
}

export async function initHome(content) {
  applyPostGalaHome(content);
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
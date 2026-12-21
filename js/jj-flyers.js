export const JJ_AVAILABLE_DAYS = Object.freeze([6, 5, 4, 3, 2, 1]);

/**
 * Calcule le nombre de jours calendaires restants jusqu'au gala (fuseau horaire Bénin UTC+1).
 */
export function getBeninDaysLeft(targetDate = "2026-12-19", nowMs = Date.now()) {
  const dayStr = String(targetDate || "2026-12-19").slice(0, 10);
  const [ey, em, ed] = dayStr.split("-").map(Number);
  const benin = new Date(nowMs + 3600000);
  const todayUtc = Date.UTC(benin.getUTCFullYear(), benin.getUTCMonth(), benin.getUTCDate());
  const eventUtc = Date.UTC(ey, em - 1, ed);
  return Math.round((eventUtc - todayUtc) / 86400000);
}

/**
 * Indique si la date du gala est dépassée (mode après-gala dès J+1, heure du Bénin).
 */
export function isPostGala(targetDate = "2026-12-19", nowMs = Date.now()) {
  return getBeninDaysLeft(targetDate, nowMs) < 0;
}

/**
 * Formate la date courante au fuseau horaire du Bénin.
 */
export function formatBeninDate(nowMs = Date.now()) {
  const dateStr = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Porto-Novo"
  }).format(new Date(nowMs));
  return dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
}

/**
 * Retourne le flyer JJ- actif pendant toute la journée concernée, ou null.
 */
export function getActiveJjFlyer(targetDate = "2026-12-19", nowMs = Date.now()) {
  const daysLeft = getBeninDaysLeft(targetDate, nowMs);
  if (!JJ_AVAILABLE_DAYS.includes(daysLeft)) return null;
  return {
    day: daysLeft,
    src: `/assets/jj_flyers/JJ-${daysLeft}.jpg?v=7`,
    caption: `Compte à rebours J-${daysLeft}`,
    alt: `Affiche compte à rebours J-${daysLeft} du Gala de Confraternité des STIM`
  };
}

/**
 * Retourne les flyers JJ- dont la journée est déjà clôturée (dans l'ordre chronologique J-14 -> J-1).
 */
export function getClosedJjFlyers(targetDate = "2026-12-19", nowMs = Date.now()) {
  const daysLeft = getBeninDaysLeft(targetDate, nowMs);
  return JJ_AVAILABLE_DAYS
    .filter((d) => d > daysLeft)
    .map((d) => ({
      day: d,
      src: `/assets/jj_flyers/JJ-${d}.jpg?v=7`,
      caption: `Compte à rebours J-${d}`,
      alt: `Affiche compte à rebours J-${d} du Gala de Confraternité des STIM`
    }));
}

/**
 * Filtre les éléments possédant une contrainte revealAtDaysLeft (visibles dès que J-N est atteint).
 */
export function filterScheduledItems(items = [], targetDate = "2026-12-19", nowMs = Date.now()) {
  const daysLeft = getBeninDaysLeft(targetDate, nowMs);
  return (items || []).filter((it) => it?.revealAtDaysLeft == null || daysLeft <= Number(it.revealAtDaysLeft));
}

/**
 * Résout la description d'un élément de programme selon sa date de révélation éventuelle.
 */
export function resolveProgramDescription(item, targetDate = "2026-12-19", nowMs = Date.now()) {
  if (item?.revealAtDaysLeft != null && item?.revealedDescription) {
    if (getBeninDaysLeft(targetDate, nowMs) <= Number(item.revealAtDaysLeft)) {
      return item.revealedDescription;
    }
  }
  return item?.description || "";
}

/**
 * Résout le programme complet (version par défaut ou révélée à partir de J-scheduledAtDaysLeft).
 */
export function resolveProgramData(program = {}, targetDate = "2026-12-19", nowMs = Date.now()) {
  const daysLeft = getBeninDaysLeft(targetDate, nowMs);
  const threshold = program?.scheduledAtDaysLeft;
  const revealed = threshold != null && daysLeft <= Number(threshold) && Array.isArray(program?.scheduledItems);
  return {
    revealed,
    intro: revealed ? (program.scheduledIntro || program.intro || "") : (program.intro || ""),
    poster: revealed ? (program.scheduledPoster || null) : null,
    items: revealed ? program.scheduledItems : (program.items || []),
  };
}

/**
 * Fusionne les flyers JJ- clôturés dans la liste d'éléments de la galerie sans doublon.
 */
export function mergeClosedJjIntoGallery(baseItems = [], targetDate = "2026-12-19", nowMs = Date.now()) {
  const items = filterScheduledItems(baseItems, targetDate, nowMs);
  const seenDays = new Set();
  let lastJjIdx = -1;

  items.forEach((it, idx) => {
    const m = String(it?.src || "").match(/JJ-(\d+)\./i);
    if (m) {
      seenDays.add(Number(m[1]));
      lastJjIdx = idx;
    }
  });

  const closedToAdd = getClosedJjFlyers(targetDate, nowMs)
    .filter((f) => !seenDays.has(f.day))
    .map(({ src, alt, caption }) => ({ src, alt, caption }));

  if (!closedToAdd.length) return items;
  const insertAt = lastJjIdx >= 0 ? lastJjIdx + 1 : 1;
  items.splice(insertAt, 0, ...closedToAdd);
  return items;
}

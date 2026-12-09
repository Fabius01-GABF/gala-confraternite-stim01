export const CARD_TEMPLATES = Object.freeze({
  v1: {
    id: "v1",
    label: "Modèle 1 · Invitation cursive",
    src: "/assets/affiches/invitation-vierge.jpg",
    overlayTopPct: 39.8,
  },
  v2: {
    id: "v2",
    label: "Modèle 2 · INVITATION SPÉCIALE",
    src: "/assets/affiches/invitation-vierge-v2.jpg",
    overlayTopPct: 37.5,
  },
});

const AUTH_KEY = "gala-stim-inv-auth";
const AUTH_HASH = "798134ac218d0f4d43c20d10541f2f3d62377b933be070537f98987336c3ff9a";
const EXPORT_W = 2048;
const EXPORT_H = 1024;

export const DEFAULT_FIELDS = Object.freeze({
  p1: "Aux Présidents des Bureaux BSFE,",
  p2: "Les **Bureaux de Sections Fédérales d'Entités** ont l'honneur de vous convier au Gala de Confraternité des STIM, Édition 1.0, première rencontre officielle qui rassemble, dans une même soirée, les étudiants des STIM du centre universitaire d'Abomey.",
  p3: "La soirée se tiendra le **samedi 19 décembre 2026**. Lieu et heure : à confirmer par le comité. Dress code traditionnel",
  p4: "Votre présence distinguée contribuera à rehausser l'éclat de cette première édition.",
});

const $ = (s) => document.querySelector(s);

function sha256Fallback(ascii) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
  const maxWord = 2 ** 32;
  const words = [];
  const bytes = new TextEncoder().encode(ascii);
  const bitLen = bytes.length * 8;
  const hash = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  for (let i = 0; i < bytes.length; i++) words[i >> 2] |= bytes[i] << ((3 - (i % 4)) * 8);
  words[bytes.length >> 2] |= 0x80 << ((3 - (bytes.length % 4)) * 8);
  const paddedLen = (((bytes.length + 8) >> 6) + 1) * 16;
  while (words.length < paddedLen - 2) words.push(0);
  words.push(Math.floor(bitLen / maxWord), bitLen >>> 0);

  for (let j = 0; j < words.length; j += 16) {
    const w = words.slice(j, j + 16);
    for (let i = 16; i < 64; i++) {
      const s0 = rightRotate(w[i - 15], 7) ^ rightRotate(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rightRotate(w[i - 2], 17) ^ rightRotate(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = hash;
    for (let i = 0; i < 64; i++) {
      const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + k[i] + (w[i] | 0)) | 0;
      const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, idx) => { hash[idx] = (hash[idx] + v) | 0; });
  }
  return hash.map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("");
}

async function hashCode(raw) {
  const normalized = String(raw || "").trim().toUpperCase();
  if (window.crypto?.subtle) {
    const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  return sha256Fallback(normalized);
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function parseBoldSegments(text) {
  const str = String(text || "");
  const out = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  let m;
  while ((m = re.exec(str)) !== null) {
    if (m.index > last) out.push({ text: str.slice(last, m.index), bold: false });
    out.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < str.length) out.push({ text: str.slice(last), bold: false });
  return out;
}

function formatPreviewHtml(text) {
  return parseBoldSegments(text)
    .map((seg) => {
      const safe = escapeHtml(seg.text).replace(/\n/g, "<br>");
      return seg.bold ? `<strong>${safe}</strong>` : safe;
    })
    .join("");
}

function setStatus(msg, type = "") {
  const el = $("#inv-status");
  if (!el) return;
  el.textContent = msg;
  el.className = "inv-status" + (type ? " is-" + type : "");
}

function setInputs(values) {
  $("#inv-p1").value = values.p1;
  $("#inv-p2").value = values.p2;
  $("#inv-p3").value = values.p3;
  $("#inv-p4").value = values.p4;
}

function getInputs() {
  return {
    p1: $("#inv-p1")?.value ?? DEFAULT_FIELDS.p1,
    p2: $("#inv-p2")?.value ?? DEFAULT_FIELDS.p2,
    p3: $("#inv-p3")?.value ?? DEFAULT_FIELDS.p3,
    p4: $("#inv-p4")?.value ?? DEFAULT_FIELDS.p4,
  };
}

function syncPreview() {
  const vals = getInputs();
  $("#inv-out-1").innerHTML = formatPreviewHtml(vals.p1);
  $("#inv-out-2").innerHTML = formatPreviewHtml(vals.p2);
  $("#inv-out-3").innerHTML = formatPreviewHtml(vals.p3);
  $("#inv-out-4").innerHTML = formatPreviewHtml(vals.p4);
}

function buildFont(italic, bold, sizePx) {
  return `${italic ? "italic " : ""}${bold ? 700 : 400} ${sizePx}px "Bricolage Grotesque", "Montserrat", Arial, sans-serif`;
}

function wrapRichLines(ctx, rawText, maxWidth, sizePx, italic, baseBold) {
  const rawLines = String(rawText || "").split("\n");
  const lines = [];

  for (const rawLine of rawLines) {
    const tokens = [];
    for (const seg of parseBoldSegments(rawLine)) {
      const bold = baseBold || seg.bold;
      for (const piece of seg.text.split(/(\s+)/)) {
        if (!piece) continue;
        tokens.push({ text: piece, bold, isSpace: /^\s+$/.test(piece) });
      }
    }

    let current = [];
    let currentWidth = 0;

    const pushCurrent = () => {
      while (current.length && current[current.length - 1].isSpace) {
        const dropped = current.pop();
        ctx.font = buildFont(italic, dropped.bold, sizePx);
        currentWidth -= ctx.measureText(dropped.text).width;
      }
      lines.push({ tokens: current, width: currentWidth });
      current = [];
      currentWidth = 0;
    };

    for (const tok of tokens) {
      ctx.font = buildFont(italic, tok.bold, sizePx);
      const w = ctx.measureText(tok.text).width;
      if (!current.length && tok.isSpace) continue;
      if (current.length && !tok.isSpace && currentWidth + w > maxWidth) {
        pushCurrent();
      }
      if (!current.length && tok.isSpace) continue;
      current.push(tok);
      currentWidth += w;
    }
    pushCurrent();
  }
  return lines;
}

function loadBgImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Impossible de charger le modèle d’invitation."));
    img.src = src;
  });
}

const MM_TO_PT = 72 / 25.4;

/**
 * Calcule la mise en page A4 proportionnelle à une largeur de base (ratio 2:1 strictement conservé).
 */
export function computeProportionalA4Layout(cardWidthCm = 12, orient = "auto") {
  const safeCm = Math.max(8, Math.min(19, Number(cardWidthCm) || 12));
  const cardW = safeCm * 10;
  const cardH = cardW / 2;
  const margin = 8;
  const gap = 5;

  const fit = (pageW, pageH, label) => {
    const cols = Math.max(0, Math.floor((pageW - 2 * margin + gap) / (cardW + gap)));
    const rows = Math.max(0, Math.floor((pageH - 2 * margin + gap) / (cardH + gap)));
    return {
      count: cols * rows,
      pageW,
      pageH,
      cols,
      rows,
      cardW,
      cardH,
      gapX: gap,
      gapY: gap,
      orientLabel: label,
    };
  };

  const portrait = fit(210, 297, "Portrait");
  const landscape = fit(297, 210, "Paysage");
  if (orient === "portrait") return portrait;
  if (orient === "landscape") return landscape;
  return landscape.count > portrait.count ? landscape : portrait;
}

function getSelectedTemplate() {
  const checked = document.querySelector('input[name="invTemplate"]:checked')?.value || "v1";
  return CARD_TEMPLATES[checked] || CARD_TEMPLATES.v1;
}

function syncTemplate() {
  const tpl = getSelectedTemplate();
  const img = $("#inv-bg-img");
  const overlay = $(".inv-overlay");
  if (img && !img.getAttribute("src")?.endsWith(tpl.src)) img.src = tpl.src;
  if (overlay) overlay.style.top = `${tpl.overlayTopPct}%`;
}

async function renderInvitationCanvas() {
  const tpl = getSelectedTemplate();
  await Promise.allSettled([
    document.fonts.load('400 30px "Bricolage Grotesque"'),
    document.fonts.load('700 30px "Bricolage Grotesque"'),
    document.fonts.ready,
  ]);
  const bgImg = await loadBgImage(tpl.src);
  const canvas = document.createElement("canvas");
  canvas.width = EXPORT_W;
  canvas.height = EXPORT_H;
  const ctx = canvas.getContext("2d");

  ctx.drawImage(bgImg, 0, 0, EXPORT_W, EXPORT_H);

  const boxLeft = 0.368 * EXPORT_W;
  const boxWidth = 0.546 * EXPORT_W;
  const cx = boxLeft + boxWidth / 2;
  let y = (tpl.overlayTopPct / 100) * EXPORT_H;

  const vals = getInputs();
  const specs = [
    { text: vals.p1, size: 0.0156 * EXPORT_W, lineH: 1.28, italic: false, baseBold: true, gap: 0.0235 * EXPORT_W },
    { text: vals.p2, size: 0.0148 * EXPORT_W, lineH: 1.36, italic: true, baseBold: false, gap: 0.0205 * EXPORT_W },
    { text: vals.p3, size: 0.0148 * EXPORT_W, lineH: 1.36, italic: true, baseBold: false, gap: 0.0205 * EXPORT_W },
    { text: vals.p4, size: 0.0148 * EXPORT_W, lineH: 1.36, italic: true, baseBold: false, gap: 0 },
  ];

  ctx.fillStyle = "#fff4df";
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  for (const spec of specs) {
    const lines = wrapRichLines(ctx, spec.text, boxWidth, spec.size, spec.italic, spec.baseBold);
    const stepY = spec.size * spec.lineH;
    for (const line of lines) {
      let x = cx - line.width / 2;
      for (const tok of line.tokens) {
        ctx.font = buildFont(spec.italic, tok.bold, spec.size);
        ctx.fillText(tok.text, x, y);
        x += ctx.measureText(tok.text).width;
      }
      y += stepY;
    }
    y += spec.gap;
  }

  const slug = (vals.p1 || "invite")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "invite";

  return { canvas, slug };
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Assemble un document PDF 1.4 A4 intégrant N copies proportionnelles de taille fixe du JPEG HD avec traits de coupe.
 */
export function buildA4MultiCardPdf(jpegBytes, layoutOrCm = 12, orient = "auto") {
  const cfg = typeof layoutOrCm === "object" && layoutOrCm !== null
    ? layoutOrCm
    : computeProportionalA4Layout(layoutOrCm, orient);
  const pageWPt = (cfg.pageW * MM_TO_PT).toFixed(2);
  const pageHPt = (cfg.pageH * MM_TO_PT).toFixed(2);
  const totalW = cfg.cols * cfg.cardW + (cfg.cols - 1) * cfg.gapX;
  const totalH = cfg.rows * cfg.cardH + (cfg.rows - 1) * cfg.gapY;
  const startX = (cfg.pageW - totalW) / 2;
  const startTop = (cfg.pageH - totalH) / 2;
  const wPt = cfg.cardW * MM_TO_PT;
  const hPt = cfg.cardH * MM_TO_PT;
  const tick = 2.6 * MM_TO_PT;
  const pad = 0.7 * MM_TO_PT;

  const ops = [];
  for (let r = 0; r < cfg.rows; r++) {
    for (let c = 0; c < cfg.cols; c++) {
      const xMm = startX + c * (cfg.cardW + cfg.gapX);
      const bottomMm = cfg.pageH - (startTop + (r + 1) * cfg.cardH + r * cfg.gapY);
      const x = xMm * MM_TO_PT;
      const y = bottomMm * MM_TO_PT;
      const x2 = x + wPt;
      const y2 = y + hPt;

      ops.push(`q ${wPt.toFixed(2)} 0 0 ${hPt.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im1 Do Q`);
      ops.push(
        `q 0.55 0.55 0.55 RG 0.35 w ` +
        `${(x - pad - tick).toFixed(2)} ${y.toFixed(2)} m ${(x - pad).toFixed(2)} ${y.toFixed(2)} l ` +
        `${x.toFixed(2)} ${(y - pad - tick).toFixed(2)} m ${x.toFixed(2)} ${(y - pad).toFixed(2)} l ` +
        `${(x2 + pad).toFixed(2)} ${y.toFixed(2)} m ${(x2 + pad + tick).toFixed(2)} ${y.toFixed(2)} l ` +
        `${x2.toFixed(2)} ${(y - pad - tick).toFixed(2)} m ${x2.toFixed(2)} ${(y - pad).toFixed(2)} l ` +
        `${(x - pad - tick).toFixed(2)} ${y2.toFixed(2)} m ${(x - pad).toFixed(2)} ${y2.toFixed(2)} l ` +
        `${x.toFixed(2)} ${(y2 + pad).toFixed(2)} m ${x.toFixed(2)} ${(y2 + pad + tick).toFixed(2)} l ` +
        `${(x2 + pad).toFixed(2)} ${y2.toFixed(2)} m ${(x2 + pad + tick).toFixed(2)} ${y2.toFixed(2)} l ` +
        `${x2.toFixed(2)} ${(y2 + pad).toFixed(2)} m ${x2.toFixed(2)} ${(y2 + pad + tick).toFixed(2)} l S Q`
      );
    }
  }

  const enc = new TextEncoder();
  const contentBytes = enc.encode(ops.join("\n"));
  const parts = [];
  const offsets = [0];
  let len = 0;

  const pushBytes = (u8) => {
    parts.push(u8);
    len += u8.length;
  };
  const pushText = (txt) => pushBytes(enc.encode(txt));

  pushText("%PDF-1.4\n");
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const objStart = () => offsets.push(len);

  objStart();
  pushText("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  objStart();
  pushText("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  objStart();
  pushText(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWPt} ${pageHPt}] ` +
    `/Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  objStart();
  pushText(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${EXPORT_W} /Height ${EXPORT_H} ` +
    `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushText("\nendstream\nendobj\n");

  objStart();
  pushText(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushText("\nendstream\nendobj\n");

  const xrefPos = len;
  pushText(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (let i = 1; i < offsets.length; i++) {
    pushText(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  pushText(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

  const out = new Uint8Array(len);
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
}

async function exportInvitationPng() {
  setStatus("Génération de l’invitation HD…");
  try {
    const { canvas, slug } = await renderInvitationCanvas();
    canvas.toBlob((blob) => {
      if (!blob) {
        setStatus("Export PNG impossible sur ce navigateur.", "error");
        return;
      }
      triggerDownload(blob, `invitation-${slug}.png`);
      setStatus("Invitation HD téléchargée (2048 × 1024 PNG).", "ok");
    }, "image/png");
  } catch (err) {
    setStatus(err?.message || "Erreur lors de l’export de l’invitation.", "error");
  }
}

function getCurrentPdfLayout() {
  const wCm = parseFloat($("#inv-card-width")?.value || "12");
  const orient = $("#inv-pdf-orient")?.value || "auto";
  return computeProportionalA4Layout(wCm, orient);
}

function syncPdfSummary() {
  const cfg = getCurrentPdfLayout();
  const sizeEl = $("#inv-card-size-val");
  const sumEl = $("#inv-pdf-summary");
  const wStr = (cfg.cardW / 10).toFixed(1).replace(".", ",");
  const hStr = (cfg.cardH / 10).toFixed(1).replace(".", ",");
  if (sizeEl) sizeEl.textContent = `${wStr} × ${hStr} cm`;
  if (sumEl) {
    sumEl.textContent = cfg.count > 0
      ? `${cfg.count} carte${cfg.count > 1 ? "s" : ""} sur 1 feuille A4 (${cfg.orientLabel} · ${cfg.cols} × ${cfg.rows})`
      : "Taille trop grande pour cette orientation A4.";
  }
}

async function exportInvitationPdf() {
  const cfg = getCurrentPdfLayout();
  if (cfg.count < 1) {
    setStatus("Réduis la largeur ou passe en orientation automatique pour tenir sur A4.", "error");
    return;
  }
  setStatus(`Génération de la planche A4 (${cfg.count} cartes · ${(cfg.cardW / 10).toFixed(1)} × ${(cfg.cardH / 10).toFixed(1)} cm)…`);
  try {
    const { canvas, slug } = await renderInvitationCanvas();
    const jpegBlob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.94));
    if (!jpegBlob) {
      setStatus("Export PDF impossible sur ce navigateur.", "error");
      return;
    }
    const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
    const pdfBytes = buildA4MultiCardPdf(jpegBytes, cfg);
    const pdfBlob = new Blob([pdfBytes], { type: "application/pdf" });
    triggerDownload(pdfBlob, `planche-${cfg.count}x-${(cfg.cardW / 10).toFixed(1)}cm-A4-${slug}.pdf`);
    setStatus(`Planche PDF A4 téléchargée (${cfg.count} cartes · ${(cfg.cardW / 10).toFixed(1)} × ${(cfg.cardH / 10).toFixed(1)} cm).`, "ok");
  } catch (err) {
    setStatus(err?.message || "Erreur lors de la génération du PDF.", "error");
  }
}

export function initInvitation() {
  const gate = $("#inv-gate");
  const workspace = $("#inv-workspace");
  const form = $("#inv-gate-form");
  const codeInput = $("#inv-admin-code");
  const errEl = $("#inv-gate-error");
  const toggleBtn = $("#inv-toggle-vis");

  const setUnlocked = (unlocked) => {
    if (gate) gate.hidden = unlocked;
    if (workspace) workspace.hidden = !unlocked;
    if (unlocked) {
      syncPreview();
      setStatus("Modèle prêt. Personnalise les champs puis télécharge ton invitation.");
    } else if (codeInput) {
      codeInput.value = "";
      codeInput.focus();
    }
  };

  setInputs(DEFAULT_FIELDS);
  setUnlocked(sessionStorage.getItem(AUTH_KEY) === AUTH_HASH);

  toggleBtn?.addEventListener("click", () => {
    if (!codeInput) return;
    const show = codeInput.type === "password";
    codeInput.type = show ? "text" : "password";
    toggleBtn.setAttribute("aria-pressed", String(show));
    toggleBtn.textContent = show ? "Masquer" : "Afficher";
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (errEl) errEl.textContent = "";
    const digest = await hashCode(codeInput?.value || "");
    if (digest === AUTH_HASH) {
      sessionStorage.setItem(AUTH_KEY, AUTH_HASH);
      setUnlocked(true);
    } else {
      if (errEl) errEl.textContent = "Code identifiant admin incorrect.";
      codeInput?.focus();
    }
  });

  $("#inv-lock-btn")?.addEventListener("click", () => {
    sessionStorage.removeItem(AUTH_KEY);
    setUnlocked(false);
  });

  ["#inv-p1", "#inv-p2", "#inv-p3", "#inv-p4"].forEach((sel) => {
    $(sel)?.addEventListener("input", syncPreview);
  });

  $("#inv-reset")?.addEventListener("click", () => {
    setInputs(DEFAULT_FIELDS);
    syncPreview();
    setStatus("Textes par défaut restaurés.", "ok");
  });

  $("#inv-download")?.addEventListener("click", exportInvitationPng);
  $("#inv-download-pdf")?.addEventListener("click", exportInvitationPdf);
  $("#inv-card-width")?.addEventListener("input", syncPdfSummary);
  $("#inv-pdf-orient")?.addEventListener("change", syncPdfSummary);
  document.querySelectorAll('input[name="invTemplate"]').forEach((r) =>
    r.addEventListener("change", () => {
      syncTemplate();
      setStatus(`${getSelectedTemplate().label} sélectionné.`, "ok");
    })
  );
  syncTemplate();
  syncPdfSummary();
}

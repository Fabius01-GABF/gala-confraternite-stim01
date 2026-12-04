const TEMPLATE_SRC = "/assets/affiches/J_Y_SERAI.jpg";
const SIZE = 1080;
// Green zone bounds detected from template (safe inner area)
const ZONE = { x: 315, y: 433, w: 497, h: 371 };
// Name box (gold rectangle on template)
const NAME_BOX = { x: 565, y: 822, w: 361, h: 51 };

const state = {
  img: null, imgW: 0, imgH: 0,
  zoom: 1, offsetX: 0, offsetY: 0, baseScale: 1,
  name: "", nameColor: "#2C120B",
  template: null, dragging: false, dragStart: null, pointers: new Map(), pinchStart: null,
};

const $ = (s) => document.querySelector(s);
const statusEl = () => $("#gen-status");

function setStatus(msg, type = "") {
  const el = statusEl();
  if (!el) return;
  el.textContent = msg;
  el.className = "gen-status" + (type ? " is-" + type : "");
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Impossible de charger l’image."));
    img.src = src;
  });
}

async function ensureTemplate() {
  if (state.template) return state.template;
  state.template = await loadImage(TEMPLATE_SRC);
  return state.template;
}

function fitCover() {
  if (!state.img) return;
  const scale = Math.max(ZONE.w / state.imgW, ZONE.h / state.imgH);
  state.baseScale = scale;
  state.zoom = 1;
  state.offsetX = 0;
  state.offsetY = 0;
  syncControls();
}

function syncControls() {
  const z = $("#gen-zoom"), x = $("#gen-x"), y = $("#gen-y");
  if (z) { z.value = String(state.zoom); $("#gen-zoom-val").textContent = Math.round(state.zoom * 100) + " %"; }
  if (x) { x.value = String(state.offsetX); $("#gen-x-val").textContent = String(state.offsetX); }
  if (y) { y.value = String(state.offsetY); $("#gen-y-val").textContent = String(state.offsetY); }
}

function clampOffsets() {
  if (!state.img) return;
  const scale = state.baseScale * state.zoom;
  const dw = state.imgW * scale;
  const dh = state.imgH * scale;
  const maxX = Math.max(0, (dw - ZONE.w) / 2);
  const maxY = Math.max(0, (dh - ZONE.h) / 2);
  state.offsetX = Math.min(maxX, Math.max(-maxX, state.offsetX));
  state.offsetY = Math.min(maxY, Math.max(-maxY, state.offsetY));
}

function draw() {
  const canvas = $("#gen-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const t = state.template;
  if (!t) return;

  ctx.clearRect(0, 0, SIZE, SIZE);
  // 1) Draw template
  ctx.drawImage(t, 0, 0, SIZE, SIZE);

  if (state.img) {
    // 2) Draw user photo into an offscreen canvas at full size
    const off = document.createElement("canvas");
    off.width = SIZE; off.height = SIZE;
    const o = off.getContext("2d");

    const scale = state.baseScale * state.zoom;
    const dw = state.imgW * scale;
    const dh = state.imgH * scale;
    const dx = ZONE.x + (ZONE.w - dw) / 2 + state.offsetX;
    const dy = ZONE.y + (ZONE.h - dh) / 2 + state.offsetY;

    o.save();
    o.beginPath();
    o.rect(ZONE.x, ZONE.y, ZONE.w, ZONE.h);
    o.clip();
    o.drawImage(state.img, dx, dy, dw, dh);
    o.restore();

    // 3) Chroma key: replace green pixels in the ZONE with user photo pixels
    const tplData = ctx.getImageData(ZONE.x, ZONE.y, ZONE.w, ZONE.h);
    const usrData = o.getImageData(ZONE.x, ZONE.y, ZONE.w, ZONE.h);
    const td = tplData.data;
    const ud = usrData.data;
    const bottomFadeStart = ZONE.h * 0.62;

    for (let py = 0; py < ZONE.h; py++) {
      for (let px = 0; px < ZONE.w; px++) {
        const i = (py * ZONE.w + px) * 4;
        const r = td[i], g = td[i + 1], b = td[i + 2];
        const maxRB = Math.max(r, b);
        const dominance = g - maxRB;
        // Soft alpha: 0 at low dominance, 1 at strong green
        let alpha = (dominance - 20) / 45;
        alpha = Math.max(0, Math.min(1, alpha));
        // Only consider greenish pixels
        const greenish = g > 90 && g > r * 0.95;
        if (!greenish) alpha = 0;

        if (alpha > 0) {
          let ur = ud[i], ug = ud[i + 1], ub = ud[i + 2];
          // Darken in bottom gradient area to match template shadow
          if (py > bottomFadeStart) {
            const tFade = (py - bottomFadeStart) / (ZONE.h - bottomFadeStart);
            const darkness = 1 - tFade * 0.72;
            const tplLum = (r + g + b) / 3 / 255;
            const blend = darkness * (0.55 + 0.45 * Math.min(1, tplLum + 0.2));
            ur *= blend; ug *= blend; ub *= blend;
          }
          td[i] = Math.round(ur * alpha + r * (1 - alpha));
          td[i + 1] = Math.round(ug * alpha + g * (1 - alpha));
          td[i + 2] = Math.round(ub * alpha + b * (1 - alpha));
          td[i + 3] = 255;
        }
      }
    }
    ctx.putImageData(tplData, ZONE.x, ZONE.y);
  }

  // 4) Draw name in the gold rectangle
  drawName(ctx);
}

function drawName(ctx) {
  const raw = (state.name || "").trim();
  if (!raw) return;
  const text = raw.toUpperCase();
  const box = NAME_BOX;
  const padding = 16;
  const maxW = box.w - padding * 2;
  let size = 34;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = state.nameColor;
  // Fit font size
  while (size > 14) {
    ctx.font = `800 ${size}px Montserrat, Arial, sans-serif`;
    if (ctx.measureText(text).width <= maxW) break;
    size -= 1;
  }
  ctx.font = `800 ${size}px Montserrat, Arial, sans-serif`;
  // Subtle shadow for readability
  ctx.shadowColor = state.nameColor === "#FFFFFF" ? "rgba(0,0,0,0.35)" : "rgba(255,255,255,0.15)";
  ctx.shadowBlur = 2;
  ctx.fillText(text, box.x + box.w / 2, box.y + box.h / 2 + 1, maxW);
  ctx.restore();
}

async function handleFile(file) {
  if (!file) return;
  const okTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!okTypes.includes(file.type)) { setStatus("Format non pris en charge. Utilise un fichier JPG, PNG ou WebP.", "error"); return; }
  if (file.size > 20 * 1024 * 1024) { setStatus("Image trop volumineuse (20 Mo max).", "error"); return; }
  setStatus("Chargement de la photo…");
  try {
    let source;
    if ("createImageBitmap" in window) {
      source = await createImageBitmap(file, { imageOrientation: "from-image" });
    } else {
      const url = URL.createObjectURL(file);
      source = await loadImage(url);
      URL.revokeObjectURL(url);
    }
    let w = source.width || source.naturalWidth;
    let h = source.height || source.naturalHeight;
    const maxDim = 2000;
    if (w > maxDim || h > maxDim) {
      const s = maxDim / Math.max(w, h);
      const c = document.createElement("canvas");
      c.width = Math.round(w * s); c.height = Math.round(h * s);
      c.getContext("2d").drawImage(source, 0, 0, c.width, c.height);
      if (source.close) source.close();
      const small = await loadImage(c.toDataURL("image/jpeg", 0.92));
      state.img = small; state.imgW = small.naturalWidth; state.imgH = small.naturalHeight;
    } else {
      // Normalize to Image for consistent drawImage
      if (source instanceof ImageBitmap) {
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        c.getContext("2d").drawImage(source, 0, 0);
        source.close();
        const img = await loadImage(c.toDataURL("image/png"));
        state.img = img; state.imgW = w; state.imgH = h;
      } else {
        state.img = source; state.imgW = w; state.imgH = h;
      }
    }
    fitCover();
    draw();
    setStatus("Photo chargée. Ajuste le cadrage puis télécharge ton affiche.", "ok");
  } catch (e) {
    setStatus("Impossible de lire cette image. Essaie avec un autre fichier.", "error");
  }
}

function bindControls() {
  $("#gen-file").addEventListener("change", (e) => handleFile(e.target.files?.[0]));
  $("#gen-name").addEventListener("input", (e) => { state.name = e.target.value; draw(); });
  $("#gen-zoom").addEventListener("input", (e) => { state.zoom = parseFloat(e.target.value); clampOffsets(); syncControls(); draw(); });
  $("#gen-x").addEventListener("input", (e) => { state.offsetX = parseFloat(e.target.value); clampOffsets(); syncControls(); draw(); });
  $("#gen-y").addEventListener("input", (e) => { state.offsetY = parseFloat(e.target.value); clampOffsets(); syncControls(); draw(); });
  document.querySelectorAll('input[name="nameColor"]').forEach((r) => r.addEventListener("change", (e) => { state.nameColor = e.target.value; draw(); }));
  $("#gen-reset").addEventListener("click", () => { if (!state.img) return; fitCover(); draw(); setStatus("Cadrage réinitialisé.", "ok"); });
  $("#gen-download").addEventListener("click", downloadPoster);
  $("#gen-share").addEventListener("click", sharePoster);
  bindPointer();
}

function bindPointer() {
  const wrap = $("#gen-canvas-wrap");
  const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  wrap.addEventListener("pointerdown", (e) => {
    if (!state.img) return;
    wrap.setPointerCapture(e.pointerId);
    state.pointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
    if (state.pointers.size === 1) {
      state.dragging = true;
      state.dragStart = { x: e.clientX, y: e.clientY, ox: state.offsetX, oy: state.offsetY };
      wrap.classList.add("is-dragging");
    } else if (state.pointers.size === 2) {
      const [p1, p2] = [...state.pointers.values()];
      state.pinchStart = { dist: dist(p1, p2), zoom: state.zoom, ox: state.offsetX, oy: state.offsetY };
      state.dragging = false;
    }
  });
  wrap.addEventListener("pointermove", (e) => {
    if (!state.pointers.has(e.pointerId)) return;
    state.pointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
    if (state.pointers.size === 2 && state.pinchStart) {
      const [p1, p2] = [...state.pointers.values()];
      const d = dist(p1, p2);
      if (state.pinchStart.dist > 0) {
        state.zoom = Math.min(4, Math.max(1, state.pinchStart.zoom * (d / state.pinchStart.dist)));
        clampOffsets(); syncControls(); draw();
      }
      return;
    }
    if (state.dragging && state.dragStart && state.pointers.size === 1) {
      const rect = wrap.getBoundingClientRect();
      const ratio = SIZE / rect.width;
      state.offsetX = state.dragStart.ox + (e.clientX - state.dragStart.x) * ratio;
      state.offsetY = state.dragStart.oy + (e.clientY - state.dragStart.y) * ratio;
      clampOffsets(); syncControls(); draw();
    }
  });
  const endDrag = (e) => {
    state.pointers.delete(e.pointerId);
    if (state.pointers.size < 2) state.pinchStart = null;
    if (state.pointers.size === 1) {
      const [p] = [...state.pointers.values()];
      state.dragging = true;
      state.dragStart = { x: p.clientX, y: p.clientY, ox: state.offsetX, oy: state.offsetY };
    } else if (state.pointers.size === 0) {
      state.dragging = false; wrap.classList.remove("is-dragging");
    }
  };
  wrap.addEventListener("pointerup", endDrag);
  wrap.addEventListener("pointercancel", endDrag);
  wrap.addEventListener("wheel", (e) => {
    if (!state.img) return;
    e.preventDefault();
    const delta = -e.deltaY * 0.0015;
    state.zoom = Math.min(4, Math.max(1, state.zoom + delta));
    clampOffsets(); syncControls(); draw();
  }, { passive: false });
}

function downloadPoster() {
  if (!state.img) { setStatus("Ajoute d’abord ta photo avant de télécharger.", "error"); return; }
  draw();
  const canvas = $("#gen-canvas");
  const name = (state.name || "gala-stim").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "gala-stim";
  canvas.toBlob((blob) => {
    if (!blob) { setStatus("Export impossible sur ce navigateur. Essaie avec une capture d’écran.", "error"); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `j-y-serai-${name}.png`;
    a.click();
    URL.revokeObjectURL(a.href);
    setStatus("Affiche téléchargée. Partage-la avec le hashtag du gala.", "ok");
  }, "image/png");
}

async function sharePoster() {
  if (!state.img) { setStatus("Ajoute d’abord ta photo avant de partager.", "error"); return; }
  draw();
  const canvas = $("#gen-canvas");
  const name = (state.name || "Gala STIM").trim();
  const text = `${name ? name + " — " : ""}Tous STIM, une même soirée. #GalaSTIM`;
  if (navigator.share && navigator.canShare) {
    try {
      const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
      const file = new File([blob], "j-y-serai-gala-stim.png", { type: "image/png" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "J’y serai — Gala des STIM", text });
        setStatus("Partage lancé.", "ok"); return;
      }
    } catch (_) { /* fallback */ }
  }
  try {
    await navigator.clipboard?.writeText(text);
    setStatus("Texte de partage copié. Télécharge l’affiche puis partage-la.", "ok");
  } catch (_) {
    setStatus("Télécharge l’affiche puis partage-la sur tes réseaux.", "ok");
  }
}

export async function initGenerator() {
  setStatus("Chargement du modèle d’affiche…");
  try {
    await ensureTemplate();
    draw();
    bindControls();
    setStatus("Importe ta photo pour commencer.");
  } catch (e) {
    setStatus("Impossible de charger le modèle d’affiche. Vérifie ta connexion ou recharge la page.", "error");
  }
}

const TEMPLATE_SRC = "/assets/affiches/J_Y_SERAI.jpg?v=7";
const SIZE = 1080;
const ZONE = Object.freeze({ x: 306, y: 388, w: 506, h: 534, scanH: 579, shadeStartY: 680 });
const GOLD_BOX = Object.freeze({ x: 565, y: 777, w: 360, h: 50, cx: 745, cy: 802, padX: 16 });

const state = {
  templateReady: false, fgCanvas: null, userLayer: null, userCanvas: null,
  zoom: 1, offsetX: 0, offsetY: 0, name: "", nameColor: "#2C120B",
  pointers: new Map(), lastPinchDist: null, lastDragPos: null,
};

const $ = (s) => document.querySelector(s);
const statusEl = () => $("#gen-status");

function setStatus(msg, type = "") {
  const el = statusEl();
  if (!el) return;
  el.textContent = msg;
  el.className = "gen-status" + (type ? " is-" + type : "");
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Impossible de charger l’image."));
    img.src = src;
  });
}

async function loadTemplate() {
  const img = await loadImage(TEMPLATE_SRC);
  buildChromaLayers(img);
  state.templateReady = true;
}

function buildChromaLayers(tplImg) {
  const size = SIZE;
  const tplCanvas = document.createElement("canvas");
  tplCanvas.width = size; tplCanvas.height = size;
  const tctx = tplCanvas.getContext("2d", { willReadFrequently: true });
  tctx.drawImage(tplImg, 0, 0, size, size);
  const imgData = tctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  const fadeEndY = ZONE.y + ZONE.h;
  const scanEndY = ZONE.y + ZONE.scanH;

  for (let y = ZONE.y; y <= scanEndY; y += 1) {
    const lIdx = (y * size + (ZONE.x - 8)) * 4;
    const rIdx = (y * size + (ZONE.x + ZONE.w + 8)) * 4;
    for (let x = ZONE.x; x <= ZONE.x + ZONE.w; x += 1) {
      const idx = (y * size + x) * 4;
      const r = d[idx], g = d[idx + 1], b = d[idx + 2];
      if ((r > 120 && r >= g) || (b > 170 && r > 170)) continue;
      if (y >= fadeEndY) {
        const t = (x - ZONE.x) / ZONE.w;
        d[idx] = Math.round(d[lIdx] + (d[rIdx] - d[lIdx]) * t);
        d[idx + 1] = Math.round(d[lIdx + 1] + (d[rIdx + 1] - d[lIdx + 1]) * t);
        d[idx + 2] = Math.round(d[lIdx + 2] + (d[rIdx + 2] - d[lIdx + 2]) * t);
        d[idx + 3] = 255;
        continue;
      }
      const domB = g - b;
      const domR = g - r;
      if (domB > 12 && domR > -28) {
        const fgAlpha = Math.max(0, Math.min(1, (b - 12) / 145));
        if (fgAlpha > 0.05) d[idx + 1] = Math.min(g, Math.round(0.5 * (r + b)) + 12);
        d[idx + 3] = Math.round(fgAlpha * 255);
      }
    }
  }

  const fgCanvas = document.createElement("canvas");
  fgCanvas.width = size; fgCanvas.height = size;
  fgCanvas.getContext("2d").putImageData(imgData, 0, 0);

  const userLayer = document.createElement("canvas");
  userLayer.width = size; userLayer.height = size;

  state.fgCanvas = fgCanvas;
  state.userLayer = userLayer;
}

async function decodeImage(file) {
  const maxDim = 2000;
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const off = document.createElement("canvas");
      off.width = w; off.height = h;
      off.getContext("2d").drawImage(bitmap, 0, 0, w, h);
      bitmap.close();
      return off;
    } catch (_) {}
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    let w = img.naturalWidth, h = img.naturalHeight;
    const s = Math.min(1, maxDim / Math.max(w, h));
    w = Math.max(1, Math.round(w * s)); h = Math.max(1, Math.round(h * s));
    const off = document.createElement("canvas");
    off.width = w; off.height = h;
    off.getContext("2d").drawImage(img, 0, 0, w, h);
    return off;
  } finally { URL.revokeObjectURL(url); }
}

async function handleFile(file) {
  if (!file) return;
  const ok = ["image/jpeg", "image/png", "image/webp"];
  if (!ok.includes(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) { setStatus("Format non pris en charge. Utilise JPG, PNG ou WebP.", "error"); return; }
  if (file.size > 20 * 1024 * 1024) { setStatus("Image trop volumineuse (20 Mo max).", "error"); return; }
  setStatus("Chargement de la photo…");
  try {
    state.userCanvas = await decodeImage(file);
    state.zoom = 1; state.offsetX = 0; state.offsetY = 0;
    syncControls();
    draw();
    setStatus("Photo chargée. Zoome, dézoome et ajuste le cadrage directement sur l’aperçu puis télécharge ton affiche.", "ok");
  } catch (e) {
    setStatus("Impossible de lire cette image. Essaie avec un autre fichier.", "error");
  }
}

function getMaxOffsets() {
  if (!state.userCanvas) return { maxX: 400, maxY: 400 };
  const baseScale = Math.max(ZONE.w / state.userCanvas.width, ZONE.h / state.userCanvas.height);
  const scale = baseScale * state.zoom;
  const dw = state.userCanvas.width * scale;
  const dh = state.userCanvas.height * scale;
  return { maxX: Math.max(0, (dw - ZONE.w) / 2), maxY: Math.max(0, (dh - ZONE.h) / 2) };
}

function syncControls() {
  const z = $("#gen-zoom"), x = $("#gen-x"), y = $("#gen-y");
  const { maxX, maxY } = getMaxOffsets();
  if (z) { z.value = String(state.zoom); $("#gen-zoom-val").textContent = Math.round(state.zoom * 100) + " %"; }
  if (x) { x.min = String(-Math.ceil(maxX)); x.max = String(Math.ceil(maxX)); x.value = String(Math.round(state.offsetX)); $("#gen-x-val").textContent = String(Math.round(state.offsetX)); }
  if (y) { y.min = String(-Math.ceil(maxY)); y.max = String(Math.ceil(maxY)); y.value = String(Math.round(state.offsetY)); $("#gen-y-val").textContent = String(Math.round(state.offsetY)); }
}

function clampOffsets() {
  if (!state.userCanvas) return;
  const { maxX, maxY } = getMaxOffsets();
  state.offsetX = clamp(state.offsetX, -maxX, maxX);
  state.offsetY = clamp(state.offsetY, -maxY, maxY);
}

function drawName(ctx) {
  const raw = (state.name || "").trim();
  if (!raw) return;
  const text = raw.toUpperCase();
  const maxWidth = GOLD_BOX.w - GOLD_BOX.padX * 2;
  let fontSize = 29;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = state.nameColor;
  while (fontSize > 12) {
    ctx.font = `800 ${fontSize}px "Montserrat", Arial, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
    fontSize -= 1;
  }
  ctx.font = `800 ${fontSize}px "Montserrat", Arial, sans-serif`;
  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, GOLD_BOX.cx, GOLD_BOX.cy, maxWidth);
  } else {
    const words = text.split(/\s+/);
    let l1 = "", l2 = "";
    words.forEach((w) => {
      const test = l1 ? l1 + " " + w : w;
      if (!l2 && ctx.measureText(test).width <= maxWidth) l1 = test;
      else l2 = l2 ? l2 + " " + w : w;
    });
    if (!l1) { l1 = text.slice(0, Math.ceil(text.length / 2)); l2 = text.slice(Math.ceil(text.length / 2)); }
    ctx.fillText(l1, GOLD_BOX.cx, GOLD_BOX.cy - fontSize * 0.62, maxWidth);
    ctx.fillText(l2, GOLD_BOX.cx, GOLD_BOX.cy + fontSize * 0.62, maxWidth);
  }
  ctx.restore();
}

function draw() {
  const canvas = $("#gen-canvas");
  if (!canvas || !state.templateReady) return;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, SIZE, SIZE);
  ctx.fillStyle = "#2D0803";
  ctx.fillRect(0, 0, SIZE, SIZE);

  if (state.userCanvas && state.userLayer) {
    const uctx = state.userLayer.getContext("2d");
    uctx.clearRect(0, 0, SIZE, SIZE);
    uctx.save();
    uctx.beginPath();
    uctx.rect(ZONE.x, ZONE.y, ZONE.w, ZONE.h);
    uctx.clip();
    const baseScale = Math.max(ZONE.w / state.userCanvas.width, ZONE.h / state.userCanvas.height);
    const scale = baseScale * state.zoom;
    const dw = state.userCanvas.width * scale;
    const dh = state.userCanvas.height * scale;
    const dx = ZONE.x + (ZONE.w - dw) / 2 + state.offsetX;
    const dy = ZONE.y + (ZONE.h - dh) / 2 + state.offsetY;
    uctx.drawImage(state.userCanvas, dx, dy, dw, dh);
    uctx.globalCompositeOperation = "destination-in";
    const fadeEnd = ZONE.y + ZONE.h;
    const stopStart = (ZONE.shadeStartY - ZONE.y) / ZONE.h;
    const grad = uctx.createLinearGradient(0, ZONE.y, 0, fadeEnd);
    grad.addColorStop(0, "rgba(0, 0, 0, 1)");
    grad.addColorStop(stopStart, "rgba(0, 0, 0, 1)");
    grad.addColorStop(stopStart + (1 - stopStart) * 0.55, "rgba(0, 0, 0, 0.52)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    uctx.fillStyle = grad;
    uctx.fillRect(ZONE.x, ZONE.y, ZONE.w, ZONE.h);
    uctx.restore();
    ctx.drawImage(state.userLayer, 0, 0);
  }

  ctx.drawImage(state.fgCanvas, 0, 0);
  drawName(ctx);
}

function bindControls() {
  $("#gen-file")?.addEventListener("change", (e) => handleFile(e.target.files?.[0]));
  $("#gen-name")?.addEventListener("input", (e) => { state.name = e.target.value; draw(); });
  $("#gen-zoom")?.addEventListener("input", (e) => { state.zoom = parseFloat(e.target.value); clampOffsets(); syncControls(); draw(); });
  $("#gen-x")?.addEventListener("input", (e) => { state.offsetX = parseFloat(e.target.value); clampOffsets(); syncControls(); draw(); });
  $("#gen-y")?.addEventListener("input", (e) => { state.offsetY = parseFloat(e.target.value); clampOffsets(); syncControls(); draw(); });
  document.querySelectorAll('input[name="nameColor"]').forEach((r) => r.addEventListener("change", (e) => { state.nameColor = e.target.value; draw(); }));
  $("#gen-reset")?.addEventListener("click", () => { if (!state.userCanvas) return; state.zoom = 1; state.offsetX = 0; state.offsetY = 0; syncControls(); draw(); setStatus("Cadrage réinitialisé.", "ok"); });
  $("#gen-download")?.addEventListener("click", downloadPoster);
  $("#gen-share")?.addEventListener("click", sharePoster);
  bindPointer();
}

function bindPointer() {
  const wrap = $("#gen-canvas-wrap");
  const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  wrap.addEventListener("pointerdown", (e) => {
    if (!state.userCanvas) return;
    wrap.setPointerCapture(e.pointerId);
    state.pointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
    if (state.pointers.size === 1) state.lastDragPos = { x: e.clientX, y: e.clientY, ox: state.offsetX, oy: state.offsetY };
    else if (state.pointers.size === 2) { const [p1, p2] = [...state.pointers.values()]; state.lastPinchDist = dist(p1, p2); state.pinchZoom = state.zoom; }
  });
  wrap.addEventListener("pointermove", (e) => {
    if (!state.pointers.has(e.pointerId)) return;
    state.pointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
    if (state.pointers.size === 2 && state.lastPinchDist) {
      const [p1, p2] = [...state.pointers.values()];
      const d = dist(p1, p2);
      if (state.lastPinchDist > 0) { state.zoom = clamp(state.pinchZoom * (d / state.lastPinchDist), 1, 4); clampOffsets(); syncControls(); draw(); }
      return;
    }
    if (state.pointers.size === 1 && state.lastDragPos) {
      const rect = wrap.getBoundingClientRect();
      const ratio = SIZE / rect.width;
      state.offsetX = state.lastDragPos.ox + (e.clientX - state.lastDragPos.x) * ratio;
      state.offsetY = state.lastDragPos.oy + (e.clientY - state.lastDragPos.y) * ratio;
      clampOffsets(); syncControls(); draw();
    }
  });
  const end = (e) => {
    state.pointers.delete(e.pointerId);
    if (state.pointers.size < 2) state.lastPinchDist = null;
    if (state.pointers.size === 1) { const [p] = [...state.pointers.values()]; state.lastDragPos = { x: p.clientX, y: p.clientY, ox: state.offsetX, oy: state.offsetY }; }
    else state.lastDragPos = null;
  };
  wrap.addEventListener("pointerup", end);
  wrap.addEventListener("pointercancel", end);
  wrap.addEventListener("wheel", (e) => {
    if (!state.userCanvas) return;
    e.preventDefault();
    state.zoom = clamp(state.zoom + (-e.deltaY * 0.0015), 1, 4);
    clampOffsets(); syncControls(); draw();
  }, { passive: false });
}

function downloadPoster() {
  if (!state.userCanvas) { setStatus("Ajoute d’abord ta photo avant de télécharger.", "error"); return; }
  draw();
  const canvas = $("#gen-canvas");
  const name = (state.name || "gala-stim").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "gala-stim";
  canvas.toBlob((blob) => {
    if (!blob) { setStatus("Export impossible sur ce navigateur.", "error"); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `j-y-serai-${name}.png`;
    a.click();
    URL.revokeObjectURL(a.href);
    setStatus("Affiche téléchargée. Partage-la avec #GalaSTIM.", "ok");
  }, "image/png");
}

async function sharePoster() {
  if (!state.userCanvas) { setStatus("Ajoute d’abord ta photo avant de partager.", "error"); return; }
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
    } catch (_) {}
  }
  try { await navigator.clipboard?.writeText(text); setStatus("Texte de partage copié. Télécharge l’affiche puis partage-la.", "ok"); }
  catch (_) { setStatus("Télécharge l’affiche puis partage-la sur tes réseaux.", "ok"); }
}

export async function initGenerator() {
  setStatus("Chargement du modèle d’affiche…");
  try {
    await loadTemplate();
    draw();
    bindControls();
    setStatus("Importe ta photo pour commencer.");
  } catch (e) {
    setStatus("Impossible de charger le modèle d’affiche. Recharge la page.", "error");
  }
}

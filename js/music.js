const TRACK_SRC = "/musique/single.mp3?v=3";
const TRACK_TITLE = "Bamanou · Stan Tohon";
const TRACK_ID = "bamanou-v3";
const KEY_STATE = "gala-stim-music-playing";
const KEY_TIME = "gala-stim-music-time";
const KEY_TRACK = "gala-stim-music-track";
const UNLOCK_EVENTS = [
  "pointerdown",
  "pointerup",
  "mousedown",
  "touchstart",
  "touchend",
  "click",
  "keydown",
];

const PLAY_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="7,5 19,12 7,19"/></svg>`;
const PAUSE_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`;

function getEngine() {
  if (window.__galaStimMusic) return window.__galaStimMusic;

  if (sessionStorage.getItem(KEY_TRACK) !== TRACK_ID) {
    sessionStorage.setItem(KEY_TRACK, TRACK_ID);
    sessionStorage.removeItem(KEY_TIME);
  }

  const audio = document.createElement("audio");
  audio.src = TRACK_SRC;
  audio.loop = true;
  audio.preload = "auto";
  audio.volume = 0.4;
  (document.body || document.documentElement).appendChild(audio);

  let btn = null;
  let iconWrap = null;
  let stateEl = null;
  let pendingPlay = null;
  let unlockArmed = false;
  let errorRetries = 0;

  const updateDatasets = () => {
    if (!btn) return;
    btn.dataset.musicTime = String(Math.floor(audio.currentTime || 0));
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      btn.dataset.musicDuration = String(Math.round(audio.duration));
    }
  };

  const syncUI = (playing) => {
    if (!btn) return;
    btn.classList.toggle("is-playing", playing);
    btn.setAttribute("aria-pressed", playing ? "true" : "false");
    btn.setAttribute(
      "aria-label",
      playing ? "Mettre en pause la musique d’ambiance" : "Lire la musique d’ambiance"
    );
    if (iconWrap) iconWrap.innerHTML = playing ? PAUSE_SVG : PLAY_SVG;
    if (stateEl) stateEl.textContent = playing ? "En lecture" : "Écouter";
    updateDatasets();
  };

  const savePosition = () => {
    if (Number.isFinite(audio.currentTime) && audio.currentTime >= 0) {
      sessionStorage.setItem(KEY_TIME, String(audio.currentTime));
    }
  };

  const savedTime = parseFloat(sessionStorage.getItem(KEY_TIME) || "0");
  let restored = !(Number.isFinite(savedTime) && savedTime > 0);
  const tryRestoreTime = () => {
    updateDatasets();
    if (restored) return;
    if (!Number.isFinite(audio.duration) || savedTime >= audio.duration - 1) {
      restored = true;
      return;
    }
    try {
      for (let i = 0; i < audio.seekable.length; i++) {
        if (savedTime >= audio.seekable.start(i) && savedTime <= audio.seekable.end(i)) {
          audio.currentTime = savedTime;
          restored = true;
          updateDatasets();
          return;
        }
      }
    } catch {
      // Ignore seek errors on hosts without byte-range support
    }
  };

  const disarmUnlock = () => {
    if (!unlockArmed) return;
    unlockArmed = false;
    UNLOCK_EVENTS.forEach((evt) => document.removeEventListener(evt, onUnlock, true));
  };

  const armUnlock = () => {
    if (unlockArmed || sessionStorage.getItem(KEY_STATE) === "0") return;
    unlockArmed = true;
    UNLOCK_EVENTS.forEach((evt) =>
      document.addEventListener(evt, onUnlock, { capture: true, passive: true })
    );
  };

  // Keep audio.play() synchronous on the user gesture stack so Safari/Chrome mobile accept it.
  const startPlayback = () => {
    if (pendingPlay) return pendingPlay;
    try {
      if (audio.error) audio.load();
      const p = audio.play();
      if (!p || typeof p.then !== "function") {
        errorRetries = 0;
        sessionStorage.setItem(KEY_STATE, "1");
        syncUI(true);
        disarmUnlock();
        return Promise.resolve(true);
      }
      pendingPlay = p
        .then(
          () => {
            errorRetries = 0;
            sessionStorage.setItem(KEY_STATE, "1");
            syncUI(true);
            disarmUnlock();
            return true;
          },
          () => {
            syncUI(false);
            return false;
          }
        )
        .finally(() => {
          pendingPlay = null;
        });
      return pendingPlay;
    } catch {
      pendingPlay = null;
      syncUI(false);
      return Promise.resolve(false);
    }
  };

  const pausePlayback = () => {
    disarmUnlock();
    savePosition();
    audio.pause();
    sessionStorage.setItem(KEY_STATE, "0");
    syncUI(false);
  };

  function onUnlock(e) {
    if (btn && btn.contains(e.target)) return;
    if (sessionStorage.getItem(KEY_STATE) === "0") {
      disarmUnlock();
      return;
    }
    if (audio.paused) startPlayback();
    else disarmUnlock();
  }

  audio.addEventListener("loadedmetadata", tryRestoreTime);
  audio.addEventListener("canplay", tryRestoreTime);
  audio.addEventListener("play", () => syncUI(true));
  audio.addEventListener("playing", () => syncUI(true));
  audio.addEventListener("pause", () => syncUI(false));

  audio.addEventListener("ended", () => {
    if (sessionStorage.getItem(KEY_STATE) === "0") {
      syncUI(false);
      return;
    }
    try {
      audio.currentTime = 0;
    } catch {}
    sessionStorage.setItem(KEY_TIME, "0");
    startPlayback();
  });

  audio.addEventListener("error", () => {
    syncUI(false);
    if (sessionStorage.getItem(KEY_STATE) === "1" && errorRetries < 2) {
      errorRetries += 1;
      setTimeout(() => {
        if (sessionStorage.getItem(KEY_STATE) === "1" && audio.paused) {
          audio.load();
          startPlayback();
        }
      }, 800 * errorRetries);
    }
  });

  let lastSavedAt = 0;
  let lastIntSec = -1;
  audio.addEventListener("timeupdate", () => {
    if (audio.paused) return;
    const sec = Math.floor(audio.currentTime || 0);
    if (btn && sec !== lastIntSec) {
      lastIntSec = sec;
      btn.dataset.musicTime = String(sec);
    }
    const now = Date.now();
    if (now - lastSavedAt >= 250) {
      lastSavedAt = now;
      savePosition();
    }
  });

  window.addEventListener("pagehide", () => {
    if (!audio.paused) savePosition();
  });
  window.addEventListener("beforeunload", () => {
    if (!audio.paused) savePosition();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !audio.paused) savePosition();
  });

  if (sessionStorage.getItem(KEY_STATE) !== "0") {
    startPlayback().then((ok) => {
      if (!ok) armUnlock();
    });
  }

  const attachButton = () => {
    if (btn && document.body.contains(btn)) {
      syncUI(!audio.paused);
      return;
    }
    const existing = document.querySelector("[data-music-player]");
    if (existing) {
      btn = existing;
      iconWrap = btn.querySelector(".music-player__btn");
      stateEl = btn.querySelector("[data-music-state]");
      syncUI(!audio.paused);
      return;
    }

    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "music-player";
    btn.setAttribute("data-music-player", "");
    btn.setAttribute("aria-pressed", "false");
    btn.setAttribute("aria-label", "Lire la musique d’ambiance");
    btn.innerHTML = `
      <span class="music-player__btn" aria-hidden="true">${PLAY_SVG}</span>
      <span class="music-player__meta">
        <span class="music-player__title">${TRACK_TITLE}</span>
        <span class="music-player__sub" data-music-state>Écouter</span>
      </span>
      <span class="music-eq" aria-hidden="true"><span></span><span></span><span></span></span>`;

    iconWrap = btn.querySelector(".music-player__btn");
    stateEl = btn.querySelector("[data-music-state]");

    btn.addEventListener("click", () => {
      if (audio.paused) startPlayback();
      else pausePlayback();
    });

    const actions = document.querySelector(".header-actions");
    if (actions) actions.prepend(btn);
    else document.body.appendChild(btn);

    syncUI(!audio.paused);
  };

  const engine = { audio, startPlayback, pausePlayback, attachButton };
  window.__galaStimMusic = engine;
  return engine;
}

export function bootMusic() {
  return getEngine();
}

export function mountMusicPlayer() {
  return getEngine().attachButton();
}

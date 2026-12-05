import { CONFIG, whatsappLink } from "../config.js";

function getVal(form, name) { return (form.elements[name]?.value || "").trim(); }
function setError(form, name, msg) {
  const el = form.querySelector(`[data-error-for="${name}"]`);
  if (el) el.textContent = msg || "";
  const input = form.elements[name];
  if (input && input.setAttribute) input.setAttribute("aria-invalid", msg ? "true" : "false");
}
function clearErrors(form) { form.querySelectorAll("[data-error-for]").forEach(e => e.textContent = ""); form.querySelectorAll("[aria-invalid]").forEach(e => e.setAttribute("aria-invalid","false")); }

export function validateEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
export function validatePhone(v){ return /^[+]?[\d\s().-]{8,20}$/.test(v); }

export async function submitForm(form, { subject = "Formulaire site Gala STIM", mode, buildMessage, onSuccess } = {}) {
  clearErrors(form);
  const hp = getVal(form, "company");
  if (hp) return { ok: true, spam: true };
  const data = Object.fromEntries(new FormData(form).entries());
  delete data.company;
  const status = form.querySelector("[data-form-status]");
  const btn = form.querySelector('button[type="submit"], [data-submit]');
  const setStatus = (msg, type="") => { if (status) { status.textContent = msg; status.className = "gen-status" + (type ? " is-"+type : ""); } };
  if (btn) btn.disabled = true;
  setStatus("Envoi en cours…");
  try {
    if (mode === "whatsapp") {
      const message = buildMessage
        ? buildMessage(data)
        : [subject, "", ...Object.entries(data).filter(([, v]) => String(v).trim()).map(([k, v]) => `- ${k} : ${String(v).trim()}`)].join("\n");
      const waUrl = whatsappLink(message);
      if (status) {
        status.textContent = "Redirection vers WhatsApp… ";
        const link = document.createElement("a");
        link.href = waUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Ouvrir WhatsApp";
        link.style.cssText = "color:var(--or);text-decoration:underline";
        status.appendChild(link);
        status.className = "gen-status is-ok";
      }
      onSuccess?.(data, waUrl);
      window.location.assign(waUrl);
      return { ok: true, whatsapp: true, waUrl };
    }
    if (CONFIG.forms.mode === "endpoint" && CONFIG.forms.endpoint) {
      const res = await fetch(CONFIG.forms.endpoint, { method:"POST", headers:{ "Content-Type":"application/json", "Accept":"application/json" }, body: JSON.stringify({ ...data, _subject: subject }) });
      if (!res.ok) throw new Error("endpoint");
      setStatus("Message envoyé. Merci, nous te répondrons dès que possible.", "ok");
      form.reset(); onSuccess?.(data);
      return { ok: true };
    }
    if (CONFIG.forms.mode === "mailto") {
      const body = Object.entries(data).map(([k,v]) => `${k}: ${v}`).join("%0D%0A");
      window.location.href = `mailto:${CONFIG.forms.mailto}?subject=${encodeURIComponent(subject)}&body=${body}`;
      setStatus("Ton client e-mail va s’ouvrir pour envoyer le message.", "ok");
      onSuccess?.(data); return { ok: true };
    }
    await new Promise(r => setTimeout(r, 500));
    console.info("[simulate form]", subject, data);
    setStatus("Message enregistré en mode simulation. Branche un endpoint dans config.js pour l’envoi réel.", "ok");
    form.reset(); onSuccess?.(data);
    return { ok: true, simulated: true };
  } catch (e) {
    setStatus("L’envoi a échoué. Réessaie ou contacte-nous via WhatsApp.", "error");
    return { ok: false, error: e };
  } finally {
    if (btn) btn.disabled = false;
  }
}

export function bindSimpleForm(form, { required = [], validators = {}, subject, mode, buildMessage, onSuccess } = {}) {
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors(form);
    let bad = false;
    for (const name of required) {
      const v = getVal(form, name);
      if (!v) { setError(form, name, "Ce champ est obligatoire."); bad = true; }
    }
    for (const [name, fn] of Object.entries(validators)) {
      const v = getVal(form, name);
      if (v && !fn(v)) { setError(form, name, "Format invalide."); bad = true; }
    }
    if (bad) { form.querySelector("[aria-invalid='true']")?.focus(); return; }
    await submitForm(form, { subject, mode, buildMessage, onSuccess });
  });
}
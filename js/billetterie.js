import { CONFIG, whatsappLink } from "../config.js";
import { buildTicketCardHtml } from "./main.js";
import { isPostGala } from "./jj-flyers.js?v=9";

const fmt = (n) => new Intl.NumberFormat("fr-FR").format(n) + " F CFA";
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];

function getPasses(content) { return content.passes || []; }
function getPass(content, id) { return getPasses(content).find(p => p.id === id); }

function selectedQty() {
  const q = {};
  $$(".qty-row").forEach(row => { q[row.dataset.pass] = parseInt(row.querySelector(".qty-val").textContent, 10) || 0; });
  return q;
}
function total(content) {
  const qty = selectedQty();
  return getPasses(content).reduce((sum,p) => sum + (qty[p.id]||0) * p.price, 0);
}

function renderCards(content, postGala = false) {
  const root = $("#ticket-cards");
  root.innerHTML = getPasses(content)
    .map((p) =>
      buildTicketCardHtml(
        p,
        postGala
          ? `<span class="btn btn--ghost" aria-disabled="true" style="opacity:.6;pointer-events:none">Billetterie clôturée</span>`
          : `<button class="btn btn--primary" type="button" data-choose="${p.id}">Prendre ${p.name}</button>`,
        { closed: postGala }
      )
    )
    .join("");
  if (postGala) return;
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-choose]");
    if (!btn) return;
    const id = btn.dataset.choose;
    $$(".qty-row").forEach(r => { if (r.dataset.pass === id) { const v = r.querySelector(".qty-val"); if ((parseInt(v.textContent,10)||0)===0) v.textContent = "1"; } });
    updateSummary(content);
    $("#flow").scrollIntoView({ behavior: "smooth", block: "start" });
    setStep(1);
  });
}

function renderQty(content) {
  const root = $("#qty-list");
  root.innerHTML = getPasses(content).map(p => `
    <div class="qty-row" data-pass="${p.id}" data-price="${p.price}">
      <div><div class="qty-name">${p.name}</div><div class="qty-meta">${p.people} · ${p.priceLabel}${p.oldPriceLabel ? ` <s class="qty-old-price">${p.oldPriceLabel}</s>` : ""}</div></div>
      <div class="qty-ctrl">
        <button class="qty-btn" type="button" data-qty="-1" aria-label="Retirer un ${p.name}">−</button>
        <span class="qty-val" aria-live="polite">0</span>
        <button class="qty-btn" type="button" data-qty="1" aria-label="Ajouter un ${p.name}">+</button>
      </div>
    </div>`).join("");
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-qty]");
    if (!btn) return;
    const row = btn.closest(".qty-row");
    const val = row.querySelector(".qty-val");
    let n = parseInt(val.textContent,10) || 0;
    n = Math.min(10, Math.max(0, n + parseInt(btn.dataset.qty,10)));
    val.textContent = String(n);
    updateSummary(content);
  });
}

function updateSummary(content) {
  const qty = selectedQty();
  const rows = $("#summary-rows");
  const items = getPasses(content).filter(p => (qty[p.id]||0) > 0);
  rows.innerHTML = items.length ? items.map(p => `<div class="summary__row"><span>${p.name} × ${qty[p.id]}</span><strong>${fmt(p.price * qty[p.id])}</strong></div>`).join("") : `<p class="muted" style="font-size:.9rem">Aucun pass sélectionné.</p>`;
  $("#summary-total").textContent = fmt(total(content));
  const hasGroupe = (qty.groupe || 0) > 0;
  $("#groupe-fields").hidden = !hasGroupe;
  $("#pay-btn").disabled = total(content) <= 0;
}

function setStep(n) {
  $$(".flow-step").forEach((s,i) => { s.classList.toggle("is-active", i+1===n); s.classList.toggle("is-done", i+1<n); });
  $$(".flow-section").forEach(s => { s.hidden = parseInt(s.dataset.step,10) !== n; });
  $("#flow").dataset.currentStep = String(n);
}

function validateStep1(content) {
  if (total(content) <= 0) { setFlowStatus("Choisis au moins un pass pour continuer.", "error"); return false; }
  setFlowStatus(""); return true;
}
function setFlowStatus(msg, type="") { const el=$("#flow-status"); el.textContent=msg; el.className="gen-status"+(type?" is-"+type:""); }
function fieldErr(name,msg){ const el=document.querySelector(`[data-error-for="${name}"]`); if(el) el.textContent=msg||""; const i=document.querySelector(`[name="${name}"]`); if(i) i.setAttribute("aria-invalid", msg?"true":"false"); }
function clearErrs(){ $$(".field__error").forEach(e=>e.textContent=""); $$("[aria-invalid]").forEach(e=>e.setAttribute("aria-invalid","false")); }

function validateStep2(content) {
  clearErrs();
  const form = $("#buyer-form");
  let bad = false;
  const req = ["fullname","status"];
  const qty = selectedQty();
  if ((qty.groupe||0)>0) req.push("groupe_lead","groupe_members");
  for (const n of req) { const v = (form.elements[n]?.value||"").trim(); if(!v){ fieldErr(n,"Ce champ est obligatoire."); bad=true; } }
  const hp = (form.elements.company?.value||"").trim();
  if (hp) bad = true;
  if (bad) { form.querySelector('[aria-invalid="true"]')?.focus(); setFlowStatus("Vérifie les champs indiqués.", "error"); return false; }
  setFlowStatus(""); return true;
}

function orderPayload(content) {
  const form = $("#buyer-form");
  const qty = selectedQty();
  const items = getPasses(content).filter(p => (qty[p.id]||0)>0).map(p => ({ id:p.id, name:p.name, qty:qty[p.id], unit:p.price, subtotal:p.price*qty[p.id] }));
  const delivery = (form.querySelector('input[name="delivery"]:checked')||{}).value || "Livraison";
  return {
    items, total: total(content), currency: "XOF",
    delivery,
    deliveryAddress: delivery === "Livraison" ? (form.elements.delivery_address?.value || "").trim() : "",
    buyer: {
      fullname: form.elements.fullname.value.trim(),
      status: form.elements.status.value,
      establishment: form.elements.establishment.value.trim(),
      groupeLead: form.elements.groupe_lead.value.trim(),
      groupeMembers: form.elements.groupe_members.value.trim(),
    },
    paymentMethod: (document.querySelector('input[name="payment"]:checked')||{}).value || "Mobile Money (MTN / Moov / Celtiis)",
  };
}

function buildWhatsappTicketMessage(order) {
  const lines = [
    "Bonjour le comité du Gala de Confraternité des STIM,",
    "",
    "Je souhaite commander un ticket pour l’Édition 1.0 (demande de paiement de ticket).",
    "",
    "Pass choisis :",
    ...order.items.map((i) => `- ${i.name} × ${i.qty} : ${fmt(i.subtotal)}`),
    `Total : ${fmt(order.total)}`,
    `Mode de réception souhaité : ${order.delivery}${order.deliveryAddress ? ` (${order.deliveryAddress})` : ""}`,
    `Moyen de règlement souhaité : ${order.paymentMethod}`,
    "",
    "Mes informations :",
    `- Nom complet : ${order.buyer.fullname}`,
    `- Statut : ${order.buyer.status}`,
  ];
  if (order.buyer.establishment) {
    lines.push(`- Établissement / organisation : ${order.buyer.establishment}`);
  }
  if (order.buyer.groupeLead) {
    lines.push(`- Responsable du groupe : ${order.buyer.groupeLead}`);
  }
  if (order.buyer.groupeMembers) {
    const members = order.buyer.groupeMembers.split(/\r?\n/).map((m) => m.trim()).filter(Boolean).join(", ");
    if (members) lines.push(`- Participants du groupe : ${members}`);
  }
  lines.push("", "Merci de me confirmer le règlement et les modalités de livraison ou de retrait de mon ticket.");
  return lines.join("\n");
}

function showConfirmation(order, waUrl) {
  setStep(4);
  $("#confirm-delivery").textContent = order.deliveryAddress ? `${order.delivery} — ${order.deliveryAddress}` : order.delivery;
  $("#confirm-total").textContent = fmt(order.total);
  $("#confirm-items").innerHTML = order.items.map(i => `<li>${i.name} × ${i.qty} — ${fmt(i.subtotal)}</li>`).join("");
  $("#confirm-wa").href = waUrl;
  setFlowStatus("Redirection vers WhatsApp en cours…", "ok");
}

function handlePayment(content) {
  if (!validateStep1(content)) { setStep(1); return; }
  if (!validateStep2(content)) { setStep(2); return; }
  const order = orderPayload(content);
  const payStatus = $("#pay-status");
  const btn = $("#pay-btn");
  btn.disabled = true;
  payStatus.textContent = "Redirection vers WhatsApp…";
  payStatus.className = "gen-status is-ok";
  try {
    const waUrl = whatsappLink(buildWhatsappTicketMessage(order));
    showConfirmation(order, waUrl);
    window.location.assign(waUrl);
  } catch (e) {
    payStatus.textContent = "Impossible d’ouvrir WhatsApp automatiquement. Clique sur le bouton WhatsApp ci-dessous.";
    payStatus.className = "gen-status is-error";
  } finally {
    btn.disabled = false;
  }
}

function bindFlow(content) {
  $("#to-step-2").addEventListener("click", () => { if (validateStep1(content)) { setStep(2); $("#buyer-form [name=fullname]").focus(); } });
  $("#back-step-1").addEventListener("click", () => setStep(1));
  $("#to-step-3").addEventListener("click", () => { if (validateStep2(content)) setStep(3); });
  $("#back-step-2").addEventListener("click", () => setStep(2));
  $("#pay-btn").addEventListener("click", () => handlePayment(content));
  const addrField = $("#delivery-address-field");
  $$('#buyer-form input[name="delivery"]').forEach((r) => {
    r.addEventListener("change", () => {
      if (addrField) addrField.hidden = r.value !== "Livraison" || !r.checked;
    });
  });
}

export function initBilletterie(content) {
  const postGala = isPostGala(content?.event?.date);
  renderCards(content, postGala);
  if (postGala) {
    const heroLead = $(".page-hero .lead");
    if (heroLead) {
      heroLead.textContent = "La billetterie de l’Édition 1.0 est clôturée depuis le 19 décembre 2026. Retrouvez le récapitulatif des pass et les souvenirs de la soirée.";
    }
    const promo = $(".promo-note");
    if (promo) {
      promo.classList.remove("notice--warn");
      promo.classList.add("notice--ok");
      promo.innerHTML = `<span class="promo-banner__badge">Billetterie clôturée</span><span><strong>Édition 1.0 terminée :</strong> les ventes de tickets sont fermées. Merci à toutes celles et ceux qui ont participé à la soirée du 19 décembre !</span>`;
    }
    const flow = $("#flow");
    if (flow) {
      flow.outerHTML = `
        <div class="card" style="margin-top:2rem;max-width:780px">
          <span class="badge-status badge-status--soon" style="width:fit-content;margin-bottom:.75rem">Édition 1.0 clôturée</span>
          <h2 class="h3">Les réservations en ligne sont fermées</h2>
          <p class="card__text" style="margin-top:.5rem">L’Édition 1.0 du Gala de Confraternité des STIM a eu lieu le samedi 19 décembre 2026 à Princesse Hôtel. Retrouvez les affiches et bientôt les photos souvenirs dans la galerie, ou contactez le comité pour préparer l’Édition 2.0.</p>
          <div style="margin-top:1.25rem;display:flex;gap:.75rem;flex-wrap:wrap">
            <a class="btn btn--primary" href="/galerie.html">Voir la galerie</a>
            <a class="btn btn--ghost" href="/actualites.html">Bilan &amp; actualités</a>
            <a class="btn btn--ghost" href="https://wa.me/2290162382449" target="_blank" rel="noopener noreferrer">Contacter le comité (WhatsApp)</a>
          </div>
        </div>`;
    }
    return;
  }
  renderQty(content);
  updateSummary(content);
  bindFlow(content);
  const params = new URLSearchParams(location.search);
  const pre = params.get("pass");
  if (pre && getPass(content, pre)) {
    const row = document.querySelector(`.qty-row[data-pass="${pre}"] .qty-val`);
    if (row && row.textContent === "0") row.textContent = "1";
    updateSummary(content);
  }
  setStep(1);
}
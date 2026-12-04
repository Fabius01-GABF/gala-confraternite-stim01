/**
 * Configuration centralisée du site Gala de Confraternité des STIM.
 * Modifier ces valeurs pour brancher les services sans toucher aux pages.
 */
export const CONFIG = {
  siteUrl: "https://gala-stim.example",
  contentPath: "/content.json",
  contact: {
    phone: "+229 01 62 38 24 49",
    phoneHref: "tel:+2290162382449",
    whatsappNumber: "2290162382449",
    whatsappBase: "https://wa.me/2290162382449",
    email: "contact@gala-stim.bj"
  },
  forms: {
    mode: "simulate", // simulate | endpoint | mailto
    endpoint: "",
    mailto: "contact@gala-stim.bj",
    alertSubject: "Alerte Gala STIM"
  },
  payments: {
    mode: "simulate", // simulate | external | manual
    provider: "fedapay", // fedapay | kkiapay | external
    publicKey: "",
    currency: "XOF",
    links: {
      simple: "",
      binome: "",
      groupe: ""
    },
    manualWhatsapp: true
  },
  tickets: {
    verificationMode: "local", // local | endpoint
    endpoint: ""
  },
  analytics: {
    enabled: false,
    provider: "plausible",
    domain: ""
  },
  features: {
    floatingTickets: true,
    countdown: true,
    generator: true,
    newsletter: true
  }
};

export function whatsappLink(message) {
  const text = encodeURIComponent(message);
  return `${CONFIG.contact.whatsappBase}?text=${text}`;
}

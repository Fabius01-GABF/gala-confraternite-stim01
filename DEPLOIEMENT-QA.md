# Déploiement & QA — Gala de Confraternité des STIM

## Avant mise en ligne
- [ ] **Domaine** : remplacer `siteUrl` dans `config.js`, `robots.txt`, `sitemap.xml`, et régénérer les canonical/OG si nécessaire.
- [ ] **Lieu / heure** : confirmer dans `content.json` (`event.location`, `event.timeLabel`, `program`).
- [ ] **Comité** : compléter `committee.poles[].members` (nom, rôle, contact).
- [ ] **Sponsors** : confirmer lien Facebook FEUA, ajouter logos/URLs partenaires confirmés.
- [ ] **Billetterie** : configurer `config.js > payments` (mode, provider, clés publiques, liens), tester flux réel en sandbox.
- [ ] **Formulaires** : configurer `config.js > forms` (endpoint Formspree/Netlify/Apps Script ou mailto), tester réception.
- [ ] **WhatsApp** : confirmer numéro officiel dans `config.js` et `content.json`.
- [ ] **Légal** : faire valider `mentions-legales.html` et `confidentialite.html` (éditeur, hébergeur, directeur publication, conservation, droits).
- [ ] **Conditions vente** : publier politique remboursement/transfert/accès avant vente définitive.
- [ ] **Assets** : fournir logos HD manquants (ENSGMM nom complet, 4e établissement), visuels compressés WebP/AVIF si possible.

## QA technique
- [x] Pages principales/secondaires créées, contenu piloté par `content.json`.
- [x] Tickets flottants : présents desktop/mobile, absents sur `billetterie.html`.
- [x] Générateur J’y serai : import local, zoom/glisser, nom, export PNG 1080×1080, pas d’upload serveur.
- [x] Billetterie : 3 pass, prix exacts, pass groupe 10 personnes, validation front, QR/référence locale, mode paiement configurable.
- [x] Formulaires : validation, honeypot, états loading/succès/erreur, simulation configurable.
- [x] SEO base : title/description, canonical, OG/Twitter, JSON-LD Event/FAQ/Organization, `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, favicon.
- [x] Accessibilité de base : skip link, labels, focus visible, accordéons ARIA, lightbox Échap, `prefers-reduced-motion`.
- [ ] **Test manuel requis** : clavier complet, mobile réel iOS/Android, lecteur d’écran, export/download sur mobile, paiement réel sandbox, formulaires réels.

## Déploiement statique
- Hébergement recommandé : Netlify / Vercel static / GitHub Pages / hébergeur Apache-Nginx.
- Build : aucun (site statique). Publier la racine du dépôt.
- Vérifier redirections 404 vers `/404.html`.
- Activer HTTPS et domaine final.

## Option B (si nécessaire)
- Backend léger pour : paiement sécurisé, webhook, stockage commandes, tickets signés/QR vérifiable serveur, export CSV, scan entrée.

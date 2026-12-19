# Superclub

Jeu de management de football (1 à 6 joueurs, sur 1 écran ou avec un écran principal + un téléphone par joueur).

## Structure

- `public/index.html` : tout le jeu (une seule page, sans build)
- `src/worker.js` : serveur de salon pour le mode plusieurs écrans (Worker + Durable Object)
- `wrangler.toml` : configuration Cloudflare
- `.github/workflows/deploy.yml` : déploiement automatique à chaque push sur `main`

## Mise en ligne (GitHub + Cloudflare)

1. Crée un dépôt GitHub (par exemple `superclub`) et pousse ce dossier sur la branche `main`.
2. Dans Cloudflare : **My Profile → API Tokens → Create Token**, modèle **Edit Cloudflare Workers**.
3. Dans GitHub : **Settings → Secrets and variables → Actions**, ajoute :
   - `CLOUDFLARE_API_TOKEN` : le token créé à l’étape 2
   - `CLOUDFLARE_ACCOUNT_ID` : l’identifiant de ton compte (visible dans le tableau de bord Cloudflare)
4. Pousse sur `main` (ou lance le workflow à la main dans l’onglet **Actions**).
   Le jeu est alors disponible sur `https://superclub.<ton-compte>.workers.dev`.
5. Domaine personnalisé (facultatif) : Cloudflare → Workers & Pages → `superclub` → Settings → Domains & Routes.

## En local

```
npm install
npm run dev
```

Ouvre l’adresse affichée (par défaut http://localhost:8787). Pour tester le mode plusieurs écrans,
ouvre-la dans deux onglets : l’un crée le salon, l’autre ouvre le lien `#join-xxxx`.

## Mode plusieurs écrans

- **Écran principal** (télé, ordinateur) : on clique sur « Jouer sur plusieurs écrans ». Il montre le déroulement de la partie
  (draft, intersaison, mercato, matchs en direct, classements) mais jamais les compositions ni les mises. Le bouton « QR »
  affiche à tout moment le code, le lien et l’état de connexion des joueurs.
- **Téléphones** : chaque joueur ouvre le lien. Il choisit ses joueurs à la draft, ses améliorations, ses mises secrètes,
  sa composition et lance ses dés. Un joueur déconnecté rouvre le lien et retrouve sa place (ou la reprend dans la liste).
- **Musique** : `public/index.html` contient la musique d’ambiance (jouée sur l’écran principal). Le bouton 🔊 règle
  le volume de la musique et des effets.

## Comment marche le mode plusieurs écrans (technique)

- L’hôte fait tourner la partie dans son navigateur. Les autres joueurs envoient leurs actions (clic sur un bouton,
  lancer de dés, mise secrète) au serveur de salon, qui les transmet à l’hôte.
- L’hôte publie l’état de la partie au serveur, qui le renvoie à tous les écrans.
- Un salon est un Durable Object nommé par le code à 4 caractères : rien n’est stocké en base, tout disparaît
  quand le salon se vide.

## Limites

- Si l’hôte ferme sa page, la partie s’arrête.
- Pas de reconnexion automatique : un joueur déconnecté rouvre le lien.
- Les joueurs jouent chacun leur tour (pas en parallèle).
- Les compositions sont masquées à l’affichage mais transitent dans l’état partagé (pas de protection contre un joueur qui inspecte le réseau).

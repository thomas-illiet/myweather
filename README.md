# Météo de Villeneuve-la-Garenne

Tableau de bord météo ambiant conçu pour un iPad placé à l’entrée. L’interface est en français, responsive en portrait comme en paysage et affiche les conditions actuelles, les prochaines heures, cinq jours de prévisions et les horaires de lever/coucher du soleil.

## Fonctionnalités

- Géocodage de `Villeneuve-la-Garenne, FR` puis prévisions via [Open-Meteo](https://open-meteo.com/).
- Actualisation automatique toutes les 15 minutes, avec états de chargement, erreur et nouvelle tentative.
- Veille visuelle après 120 secondes sans activité (délai réglable de 10 à 600 secondes).
- Réveil par interaction sur la page ou par détection de mouvement locale dans le flux caméra.
- Test manuel du réveil et mode utilisable sans caméra.
- Progressive Web App installable depuis Safari sur l’écran d’accueil, avec un shell hors ligne limité aux fichiers statiques.

## Caméra et limites iPad/Safari

La caméra est désactivée par défaut. L’activation dans « Réglages » déclenche la demande explicite `getUserMedia`. Le traitement est réalisé dans la page par différence d’images sur un canvas réduit ; aucune image n’est enregistrée, stockée ou envoyée.

Safari/iPadOS exige une page servie en HTTPS (ou `localhost`) et l’autorisation de l’utilisateur. Le navigateur peut suspendre une page en arrière-plan, et une page web ne peut pas éteindre ni rallumer physiquement le rétroéclairage de l’iPad : la veille implémentée ici est un écran noir superposé. L’utilisation en mode sans caméra reste disponible si la permission est refusée ou si le navigateur ne propose pas `getUserMedia`.

## Développement local

```bash
npm install
npm run dev
```

Vérifications disponibles :

```bash
npm run typecheck
npm test
npm run build
```

Pour tester la caméra, ouvrez l’URL HTTPS affichée par votre environnement et activez-la volontairement dans le panneau de réglages. Aucun test automatisé n’utilise une caméra réelle.

## Installation sur iPad

Dans Safari sur iPad, ouvrez l’URL publiée, utilisez **Partager → Sur l’écran d’accueil**, puis validez. L’application utilise un manifest avec `display: standalone`, les métadonnées Apple et des icônes adaptées. Une fois lancée depuis l’écran d’accueil, elle s’affiche comme une application sans la barre Safari ; cela ne garantit pas un plein écran matériel permanent et iPadOS peut suspendre une page en arrière-plan.

Le service worker conserve uniquement le shell local (HTML, JavaScript/CSS générés, manifest et icônes). Les appels météo Open-Meteo restent réseau et ne sont pas mis en cache par ce service worker, afin d’éviter d’afficher silencieusement des données météo périmées.

## Déploiement GitHub Pages

Le workflow `.github/workflows/deploy.yml` construit et publie `dist` sur GitHub Pages pour les branches `main` ou `master`. Dans les réglages du dépôt, sélectionnez **GitHub Actions** comme source de publication. Le workflow fournit automatiquement `BASE_PATH=/<nom-du-dépôt>/`, nécessaire pour un dépôt de projet.

Pour une construction manuelle avec un autre chemin :

```bash
BASE_PATH=/mon-depot/ npm run build
```

La météo vient des services publics Open-Meteo. Consultez leurs conditions d’utilisation et leur attribution avant un usage public ou commercial.

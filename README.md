# Météo de Villeneuve-la-Garenne

Tableau de bord météo ambiant conçu pour un iPad placé à l’entrée. L’interface est en français, responsive en portrait comme en paysage et affiche les conditions actuelles, les prochaines heures, cinq jours de prévisions et les horaires de lever/coucher du soleil.

## Fonctionnalités

- Géocodage de `Villeneuve-la-Garenne, FR` puis prévisions via [Open-Meteo](https://open-meteo.com/).
- Actualisation automatique toutes les 15 minutes, avec états de chargement, erreur et nouvelle tentative.
- Veille visuelle après 180 secondes sans activité (délai réglable de 30 à 600 secondes).
- Réveil par interaction sur la page ou par détection de mouvement locale dans le flux caméra.
- Test manuel du réveil et mode utilisable sans caméra.
- Progressive Web App installable depuis Safari sur l’écran d’accueil, avec un shell hors ligne limité aux fichiers statiques.
- Thèmes visuels classiques, saisonniers et événementiels, sélectionnables manuellement ou automatiquement selon la date.
- Mode jour/nuit clair, sombre ou automatique selon le lever et le coucher du soleil Open-Meteo.

## Caméra et limites iPad/Safari

La caméra est désactivée par défaut. Un bandeau visible et le panneau « Réglages » proposent « Activer la caméra » ; ce bouton appelle directement `getUserMedia` dans le geste utilisateur, ce qui est plus fiable avec Safari/iPadOS et une PWA. Le traitement est réalisé dans la page par différence d’images sur un canvas réduit ; aucune image n’est enregistrée, stockée ou envoyée. Si l’accès est refusé ou indisponible, le bouton « Tester le réveil » permet de valider la veille tactile sans faire croire que la présence est détectée.

Safari/iPadOS exige une page servie en HTTPS (ou `localhost`) et l’autorisation de l’utilisateur. Le navigateur peut suspendre une page en arrière-plan, et une page web ne peut pas éteindre ni rallumer physiquement le rétroéclairage de l’iPad : la veille implémentée ici est un écran noir superposé. L’utilisation en mode sans caméra reste disponible si la permission est refusée ou si le navigateur ne propose pas `getUserMedia`.

Le panneau « Actions » affiche le diagnostic local (HTTPS, présence de `mediaDevices/getUserMedia`, mode Safari ou PWA autonome et exception retournée). Si l’API caméra est absente dans le mode autonome, utilisez « Ouvrir cette adresse dans Safari » puis réessayez : une page web ne peut pas créer cette API elle-même. La version courante est affichée dans le pied de page, par exemple `v0.3.0`.

La détection n’est pas une reconnaissance de personne : c’est une estimation locale de présence/mouvement. Elle compare la scène de référence capturée au début de la veille, retire les changements uniformes de luminosité et affiche des métriques de bruit/zone modifiée dans les réglages. Une silhouette immobile apparue pendant la veille peut ainsi réveiller l’écran.

## Thèmes

Dans « Actions », choisissez une ambiance manuelle ou le mode automatique. Les thèmes disponibles sont Classique, Noël / hiver, Saint-Patrick, Printemps / Pâques, Été, Automne / Halloween et Nouvel An. Le choix est mémorisé localement dans le navigateur. Le réglage « Décorations animées » active des éléments code-native légers et accessibles : neige pour l’hiver, trèfles et chopes pour la Saint-Patrick, fleurs et œufs pour Pâques, soleil et éléments estivaux, feuilles et citrouilles pour Halloween, confettis et étoiles pour le Nouvel An. Aucun bitmap ni flux distant n’est utilisé; les animations sont désactivées avec `prefers-reduced-motion`.

Le bouton « Actions » regroupe caméra, réveil tactile, mode jour/nuit, thème, décorations, délai de veille et actualisation météo. Le tableau de bord reste fixe dans le viewport iPad, sans défilement de page; seul le panneau d’actions peut défiler si sa hauteur dépasse l’écran.

Le mode jour/nuit est indépendant des thèmes saisonniers : choisissez Clair, Sombre ou Automatique. En automatique, l’interface s’assombrit selon les horaires de lever/coucher fournis par Open-Meteo. Ce mode ne désactive ni la caméra, ni la détection locale, ni la veille présence.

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

Au premier lancement, utilisez le bouton « Activer la caméra » visible dans le bandeau ou dans « Réglages », puis acceptez la demande Safari. Aucun test automatisé n’utilise une caméra réelle.

## Installation sur iPad

Dans Safari sur iPad, ouvrez l’URL publiée, utilisez **Partager → Sur l’écran d’accueil**, puis validez. L’application utilise un manifest avec `display: standalone`, les métadonnées Apple et des icônes adaptées. Une fois lancée depuis l’écran d’accueil, elle s’affiche comme une application sans la barre Safari ; cela ne garantit pas un plein écran matériel permanent et iPadOS peut suspendre une page en arrière-plan.

Le service worker conserve uniquement le shell local (HTML, JavaScript/CSS générés, manifest et icônes). Les navigations HTML et le manifest sont récupérés en réseau en priorité, les assets hashés peuvent rester en cache, et les appels météo Open-Meteo restent réseau. GitHub Pages ne permet pas de définir des headers HTTP arbitraires depuis ce dépôt ; si Safari conserve encore une ancienne version, rechargez la page ou fermez/réouvrez la PWA.

## Déploiement GitHub Pages

Le workflow `.github/workflows/deploy.yml` construit et publie `dist` sur GitHub Pages pour les branches `main` ou `master`. Dans les réglages du dépôt, sélectionnez **GitHub Actions** comme source de publication. Le workflow fournit automatiquement `BASE_PATH=/<nom-du-dépôt>/`, nécessaire pour un dépôt de projet.

Pour une construction manuelle avec un autre chemin :

```bash
BASE_PATH=/mon-depot/ npm run build
```

La météo vient des services publics Open-Meteo. Consultez leurs conditions d’utilisation et leur attribution avant un usage public ou commercial.

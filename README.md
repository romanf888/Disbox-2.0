# Disbox 2.0 — Client Web Modernisé

**Disbox 2.0** est un client web open-source de stockage cloud gratuit et illimité utilisant **Discord** comme espace de stockage, avec une interface sombre moderne, un chiffrement de bout en bout et des outils avancés de partage et d'intégration.

---

## ✨ Nouveautés & Fonctionnalités

### 📁 Gestion de fichiers & Explorateur
* **Interface moderne (Dark/Light)** : design épuré, colonnes adaptatives selon la résolution de l'écran, icônes vectorielles.
* **Vue Liste & Vue Grille** : basculez en un clic entre le tableau détaillé et la vue en cartes.
* **Glisser-Déposer (Drag & Drop)** : déposez un ou plusieurs fichiers directement dans la fenêtre pour les uploader.
* **Upload de dossiers complets** : importez un dossier entier tout en recréant automatiquement son arborescence.
* **Menu contextuel (Clic droit)** : *Aperçu, Modifier le texte, Lire dans le mini-lecteur, Télécharger, Télécharger en .ZIP, Partager, Renommer, Déplacer vers..., Favoris, Supprimer*.
* **Sélection multiple & Actions groupées** : téléchargez une sélection en `.ZIP`, renommez en masse ou supprimez plusieurs éléments d'un coup.
* **Corbeille temporaire (`.corbeille`)** : protège contre les suppressions accidentelles.
* **Favoris & Filtres rapides** : filtrez par *Favoris, Photos, Vidéos, Docs* ou recherchez par extension (`ext:png`).
* **Raccourcis clavier** : `Ctrl+A` (tout sélectionner), `F2` (renommer), `Suppr` (mettre à la corbeille).

### 🎬 Multimédia & Édition
* **Prévisualisation directe** : visionneuse intégrée pour images, vidéos, audio, PDF et fichiers texte/code.
* **Mini-lecteur Audio/Vidéo flottant** : écoutez vos médias tout en continuant à naviguer dans vos dossiers.
* **Éditeur de texte intégré** : modifiez vos fichiers `.txt`, `.md`, `.json`, `.js`, etc. directement depuis le navigateur.
* **Statistiques du Drive** : visualisez l'espace utilisé et la répartition par type de fichier.

### 🔒 Sécurité, Partage & Multi-Drives
* **Chiffrement de bout en bout (AES-256)** : chiffrez vos fichiers localement dans le navigateur avant l'envoi sur Discord.
* **Partage avancé** : créez des liens de partage avec **mot de passe**, **date d'expiration**, **aperçu direct** et **QR Code**.
* **Multi-Drives & Synchronisation** : gérez plusieurs Webhooks Discord et synchronisez-les via **Connexion Discord (OAuth2)** ou **Code Secret**.
* **Onglet API & Intégration** : générez du code HTML/CSS prêt à copier pour intégrer une carte de téléchargement ou un aperçu direct (image/vidéo/PDF) sur n'importe quel site web.

### ⚡ Performances & Proxy CORS
* **Transferts parallélisés** : découpage automatique en morceaux de 7,5 Mo envoyés et téléchargés en parallèle avec affichage de la vitesse en temps réel (`MB/s`).
* **Proxy CORS privé (Cloudflare Worker)** : script inclus (`cloudflare-worker-proxy.js`) pour télécharger à pleine vitesse sans extension navigateur.

---

## 🚀 Démarrer en local

```bash
npm install --legacy-peer-deps
npm start
```

Ouvrez ensuite `http://localhost:3000/web/`.

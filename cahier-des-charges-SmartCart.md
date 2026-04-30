Voici votre cahier des charges entièrement révisé pour une **application mobile uniquement**, avec **stockage local exclusif** (aucun serveur distant, aucune synchronisation cloud). Toutes les données résident sur l’appareil de l’utilisateur.

---

# Cahier des Charges – SmartCart Mobile  
*Application Mobile de Gestion de Courses et Planification de Repas avec IA (100% Locale)*

---

## Partie 1 – Vision Globale et Objectifs Métier

### 1.1 Résumé Exécutif  
**SmartCart Mobile** est une application pour iOS et Android permettant à un foyer (plusieurs membres partageant le même appareil ou un appareil dédié) de gérer ses listes de courses, son livre de recettes et son calendrier de repas, le tout **sans aucune dépendance à un serveur externe**.  
L’intelligence artificielle (Google AI Studio / Gemini) est intégrée *sur l’appareil* via des appels API sécurisés (le traitement est fait en ligne, mais **les données personnelles ne quittent l’appareil que lors des appels IA** – aucune donnée n’est stockée sur un cloud propriétaire).  
L’application fonctionne hors ligne pour toutes les opérations courantes (consultation, ajout, modification). Les fonctionnalités IA nécessitent une connexion internet temporaire.

### 1.2 Objectifs Stratégiques  
1. **Autonomie totale** : aucune dépendance à un serveur tiers, l’utilisateur reste maître de ses données.  
2. **Gain de temps** : catégorisation automatique et extraction de recettes par IA (à la demande).  
3. **Confidentialité** : les listes, recettes et historiques ne quittent jamais l’appareil (sauf appel IA ponctuel).  
4. **Simplicité** : pas de création de compte, pas d’authentification, utilisation immédiate.

### 1.3 Publics Cibles  
| Profil | Besoins principaux |
|--------|-------------------|
| **Particulier / Foyer** | Gérer les courses, partager l’application sur un même smartphone ou tablette familiale, planifier les repas. |
| **Utilisateur soucieux de sa vie privée** | Ne pas exposer ses données alimentaires sur un cloud. |

---

## Partie 2 – Périmètre Fonctionnel (Métier)

### 2.1 Gestion des Listes de Courses

| Fonctionnalité | Description | Règles métier |
|----------------|-------------|----------------|
| **Création / modification** | L’utilisateur peut créer plusieurs listes (ex. « Courses semaine », « Apéro samedi »). | Les listes sont stockées localement (SQLite ou fichier JSON chiffré). |
| **Ajout d’articles** | Par saisie texte, reconnaissance vocale, scan de code-barres ou via URL de recette. | Chaque article peut être catégorisé automatiquement (IA) ou manuellement. |
| **Catégorisation intelligente** | Les articles sont rangés dans des catégories (Fruits, Légumes, Épicerie…). | L’IA est appelée à la demande ou automatiquement à l’ajout (paramétrable). Fallback sur catégorie par défaut si hors ligne. |
| **Cochage et suppression** | Swipe pour cocher/décocher ; les articles cochés sont barrés. | Possibilité de masquer les articles cochés ou de les supprimer en une fois. |
| **Quantités et unités** | L’utilisateur peut préciser quantité et unité. | Reconnaissance vocale interprétée par l’IA pour extraire quantité et unité. |
| **Historique des achats** | Consultation des listes archivées et des articles fréquents. | L’IA peut suggérer des articles récurrents en analysant l’historique local. |

### 2.2 Livre de Recettes Familial

| Fonctionnalité | Description | Règles métier |
|----------------|-------------|----------------|
| **Ajout manuel** | Saisie du nom, des ingrédients (avec quantités), des étapes, photo depuis la galerie ou l’appareil photo. | Les ingrédients sont structurés (JSON) pour générer des listes. |
| **Ajout par URL** | Coller une URL de recette (Marmiton, blog, etc.). | L’application scrape le contenu (via un service local ou une API proxy) et l’envoie à l’IA pour structuration. Aucune donnée de recette n’est stockée ailleurs que sur l’appareil. |
| **Consultation** | Vue détaillée ; bouton pour ajouter tous les ingrédients à la liste de courses active. | - |
| **Recherche et filtres** | Recherche par nom, ingrédient ou catégorie (entrée, plat, dessert). | Indexation locale (via SQLite FTS ou recherche en mémoire). |

### 2.3 Calendrier des Repas (Planification)

| Fonctionnalité | Description | Règles métier |
|----------------|-------------|----------------|
| **Vue hebdomadaire / mensuelle** | Calendrier affichant les repas planifiés. Navigation par touches (flèches) ou sélecteur de date. | Pas de drag & drop (mobile) – sélection d’une recette via un modal. |
| **Génération de liste depuis le planning** | Bouton « Générer la liste de la semaine » pour ajouter tous les ingrédients des recettes planifiées dans une nouvelle liste. | Fusion automatique des quantités pour les ingrédidents identiques. |
| **Suggestions de menus** | L’IA propose des recettes en fonction des ingrédients disponibles (saisis manuellement) ou de la saison. | Appel IA uniquement sur demande de l’utilisateur (pas automatisé). |
| **Notes et commentaires** | Possibilité d’ajouter une note à un repas (ex. « Penser à acheter du pain »). | Les notes sont converties en articles dans la liste de courses si l’utilisateur le demande. |

### 2.4 Gestion des Profils (Foyer multi-membres sur un même appareil)

| Fonctionnalité | Description | Règles métier |
|----------------|-------------|----------------|
| **Création de profils** | Chaque membre du foyer peut avoir son propre profil (choix au démarrage). | Les listes, recettes et calendriers sont partagés entre tous les profils (données communes). L’attribution d’un article à un membre se fait par sélection. |
| **Sélection du profil actif** | Écran de changement rapide (avatar, nom). | Pas de synchronisation externe – toutes les données restent sur l’appareil. |

### 2.5 Fonctionnalités Propulsées par l’IA (local + appel API externe)

| Fonctionnalité | Description | Intégration technique |
|----------------|-------------|------------------------|
| **Catégorisation automatique** | Dès qu’un article est ajouté (texte ou vocal), l’IA le classe. | L’application utilise la clé API fournie par l’utilisateur (stockée localement). Si aucune clé n’est configurée, un message invite l’utilisateur à en saisir une dans les paramètres.
| **Extraction depuis URL** | L’utilisateur colle une URL ; l’app récupère le contenu (via un service proxy gratuit ou en utilisant l’API de l’appareil si permis) et le transmet à l’IA. | Idem – appel à l’API Gemini avec la clé personnelle de l’utilisateur.
| **Assistant culinaire** | « Que puis-je cuisiner avec X, Y, Z ? » | Prompt à l’IA ; réponse affichée dans l’app. |
| **Suggestions saisonnières** | Affiche des produits de saison en fonction de la date et de la localisation (optionnelle). | Données de saison intégrées (fichier local) ou appel à une API météo/localisation légère. |

### 2.6 Export / Import des données (sauvegarde locale)

| Fonctionnalité | Description | Règles métier |
|----------------|-------------|----------------|
| **Sauvegarde complète** | Export de toutes les données (listes, recettes, historiques) dans un fichier chiffré (JSON + AES). | Fichier stocké dans le stockage de l’appareil (partage possible via AirDrop, email, etc.). |
| **Restauration** | Import d’un fichier de sauvegarde. | Remplacer ou fusionner les données existantes. |
| **Export partiel** | Exporter une seule liste ou une recette. | Pour partager avec un autre utilisateur de l’app (hors foyer). |

---

## Partie 3 – Spécifications Techniques (Mobile uniquement)

### 3.1 Architecture Générale

- **Framework** : React Native avec Expo (dernière SDK) pour cibler iOS et Android.
- **Stockage local** : SQLite (via `expo-sqlite`) pour les données structurées (listes, articles, recettes, calendrier).  
  - Tables : `lists`, `items`, `recipes`, `recipe_ingredients`, `meal_plans`, `profiles`, `settings`.  
- **Fichiers images** : stockées dans le système de fichiers local de l’app (références dans SQLite).
- **Moteur de recherche** : SQLite FTS5 pour la recherche full-text dans les recettes.
- **Gestion d’état** : Zustand + React Query (mais React Query sert surtout pour la mise en cache des appels IA ; aucune requête réseau pour les données métier).
- **Reconnaissance vocale** : `expo-speech-recognition`.
- **Scan code-barres** : `expo-camera` + librairie de décodage locale (Zxing ou autre) – pas d’envoi au cloud.
- **OCR (optionnel)** : via `expo-camera` + Tesseract.js (local) ou appel à Google ML Kit en local.

### 3.2 Gestion de l’Intelligence Artificielle

- Clé API : Aucune clé n’est intégrée dans l’application. L’utilisateur doit saisir sa propre clé API Google Gemini dans l’écran des paramètres.
- Stockage sécurisé : la clé est conservée localement via expo-secure-store (chiffrée) ou à défaut AsyncStorage avec un avertissement sur la sécurité.
- Validation : l’application vérifie que la clé est valide (test d’appel simple) avant de l’enregistrer.
- Mode hors ligne / sans clé : si aucune clé n’est configurée, les fonctionnalités IA sont désactivées (boutons grisés) et un message d’invitation est affiché.

### 3.3 Authentification et Sécurité

- **Pas d’authentification utilisateur** : l’application est ouverte directement.
- **Chiffrement des données sensibles** : possibilité d’activer un chiffrement de la base SQLite (SQLCipher) avec un mot de passe local (optionnel).
- **Protection des appels IA** : les requêtes sont faites en HTTPS, les réponses sont validées.

### 3.4 Fonctionnalités hors ligne

- L’application est **totalement fonctionnelle** sans connexion internet, à l’exception des appels IA (catégorisation, extraction de recette, assistant).
- La reconnaissance vocale et le scan de code-barres fonctionnent hors ligne.
- La recherche, l’ajout, la modification, la suppression, la planification sont possibles hors ligne.

### 3.5 Synchronisation et partage (aucun cloud)

- **Aucune synchronisation automatique** entre appareils.
- **Partage manuel** : via export/import de fichiers de sauvegarde (JSON chiffré). L’utilisateur peut envoyer le fichier par email, AirDrop, etc., à un autre appareil et l’importer.

### 3.6 Design et Expérience Utilisateur

- **Thème** : Clair/sombre (suivant le thème système ou manuel).
- **Navigation** : Bottom tabs (Listes, Recettes, Calendrier, Profil/Settings).
- **Accessibilité** : Tailles de texte adaptables, contrastes élevés, support VoiceOver/TalkBack.
- **Responsive** : adapté aux téléphones et tablettes (iPad/Android tablet).

### 4. Écran Paramètres (ajout)

- Section « Configuration IA » :
- Champ de saisie de la clé API (masquée par défaut, avec icône œil pour afficher)
- Bouton « Tester la clé » (effectue un appel minimal à Gemini pour vérifier)
- Message d’état (« Clé valide », « Clé invalide », « Non configurée »)
- Bouton « Supprimer la clé » (efface le stockage local)

---

## Partie 4 – Infrastructure et Déploiement

### 4.1 Aucun serveur backend

- L’application est distribuée via les stores (App Store, Google Play).
- Pas de Docker, pas de cloud, pas de base de données distante.

### 4.2 Build et publication

- **CI/CD** : Utilisation d’Expo EAS pour générer les builds natives.
- **Tests** : Tests unitaires (Jest) et tests end-to-end (Maestro ou Detox) sur des données locales simulées.

### 4.3 Mises à jour

- Mises à jour classiques via les stores (pas de hot-patch OTA pour des raisons de sécurité).

---

## Partie 5 – Roadmap (indicative)

| Phase | Durée | Contenu |
|-------|-------|---------|
| **Phase 1 – Fondations** | 3 semaines | Projet React Native (Expo), navigation, stockage SQLite, CRUD listes de courses (sans IA). |
| **Phase 2 – IA et fonctionnalités avancées** | 4 semaines | Intégration Gemini (catégorisation, extraction URL), cache local, gestion hors ligne. |
| **Phase 3 – Livre de recettes** | 3 semaines | Ajout manuel/URL, structuration des ingrédients, recherche, lien vers listes. |
| **Phase 4 – Calendrier et planification** | 3 semaines | Vue calendrier, planification de repas, génération de liste depuis le planning. |
| **Phase 5 – Sauvegarde, export, profils** | 2 semaines | Gestion multi-profils, export/import de données, chiffrement optionnel. |
| **Phase 6 – Polish et tests** | 2 semaines | Reconnaissance vocale, scan code-barres, UI/UX, tests utilisateurs. |

---

## Annexes

### Annexe A – Exemples d’appels IA (purement fonctionnels)

- **Catégorisation** : l’utilisateur ajoute « lait d’amande » → l’app envoie le texte à Gemini, reçoit « Boissons végétales » et stocke cette catégorie localement.
- **Extraction recette** : l’utilisateur colle une URL → l’app récupère le HTML (via un petit proxy ou une librairie locale), envoie le texte extrait à Gemini, reçoit une liste d’ingrédients au format `[{ name: "farine", quantity: 250, unit: "g" }]`.

### Annexe B – Glossaire

| Terme | Définition |
|-------|-------------|
| **Gemini (Google AI Studio)** | API d’intelligence artificielle de Google. |
| **SQLite** | Base de données relationnelle embarquée. |
| **Expo** | Framework React Native facilitant le développement mobile. |
| **Local** | Données résidant uniquement sur l’appareil, non transmises à un serveur tiers (sauf appel IA explicite et temporaire). |

---

**Validation**  
Ce cahier des charges décrit une application mobile **100% locale**, sans backend, sans synchronisation cloud, tout en conservant les fonctionnalités d’IA. Il sert de référence unique pour le développement.
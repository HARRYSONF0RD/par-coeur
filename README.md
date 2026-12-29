# Par cœur

Appli (PWA) pour apprendre ses fiches d'oral de français. Aucun serveur, aucun compte : la progression reste sur le téléphone.

## Mettre en ligne
1. Créer un dépôt **public** et y envoyer tout le contenu de ce dossier, y compris le dossier caché `.github`.
2. Settings > Pages > Deploy from a branch > `main` / `root`.
3. Ouvrir l'adresse donnée par GitHub sur le téléphone, puis toucher « Installer l'appli ».

## Activer les notifications
1. Sur le téléphone, ouvrir l'appli depuis son icône : Réglages > Activer les notifications > Copier le code.
2. Dans le dépôt : Settings > Secrets and variables > Actions > New repository secret. En créer deux :
   - `ABONNEMENT` : le code copié sur le téléphone (un par ligne s'il y a plusieurs téléphones)
   - `VAPID_PRIVEE` : le contenu du fichier `cle-secrete-notifications.txt`, fourni à part
3. Tester : onglet Actions > Rappels > Run workflow.

Ne jamais mettre ces deux valeurs dans les fichiers du dépôt.
Horaires et date de fin : `.github/workflows/rappels.yml` (heures en UTC, donc 1 h de moins qu'en France l'hiver).

## Ajouter une fiche
Tout le contenu est dans `data.js`. La date de l'oral et le nombre total de textes prévus sont dans `config.js`. Augmenter ensuite le numéro de `par-coeur-2` au début de `sw.js`.
Ajouter les nouvelles fiches à la fin, sans changer l'ordre des autres, pour garder la progression.

## Audios
Voix de synthèse Piper, voix françaises « siwis » (données SIWIS, licence CC BY 4.0) et « pierre » (données UPMC, licence CC BY-SA 4.0). Les podcasts sont écrits par IA à partir des corrections du prof. Pour une nouvelle fiche, ajouter les mp3 dans `audio/` et leurs noms dans `config.js`.

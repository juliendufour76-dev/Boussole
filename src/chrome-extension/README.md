# Upticket — Extension Chrome Gmail → Ticket

Cette extension transforme un e-mail Gmail ouvert en ticket de maintenance Pump up.

## Fonctionnement

1. **Auto-détection du site** par analyse du nom de domaine de l'expéditeur (matché contre les URLs des sites configurés).
2. **Suggestion IA** du titre, du type et de la priorité du ticket à partir du contenu du mail.
3. **Aperçu prérempli** avec tous les champs (modifiables) avant validation.
4. **Pièces jointes** : téléchargez-les depuis Gmail puis ajoutez-les via le bouton dédié de la popup.

## Installation (mode développeur)

1. Ouvrez Chrome et allez sur `chrome://extensions/`.
2. Activez le **mode développeur** (toggle en haut à droite).
3. Cliquez sur **Charger l'extension non empaquetée** et sélectionnez le dossier `chrome-extension/`.
4. L'icône Upticket apparaît dans la barre d'outils.

## Configuration

1. Connectez-vous à votre app Pump up.
2. Allez sur **Maintenance > Paramètres** et générez votre clé API personnelle dans la carte "Extension Chrome".
3. Faites un clic droit sur l'icône de l'extension → **Options**.
4. Renseignez :
   - **URL de l'application** : l'URL de votre app Pump up (ex. `https://votre-app.base44.app`).
   - **Clé API personnelle** : la clé générée à l'étape 2.
5. Enregistrez.

## Utilisation

1. Ouvrez un e-mail dans Gmail.
2. Cliquez sur l'icône Upticket dans la barre d'outils.
3. Vérifiez / ajustez les champs préremplis.
4. Ajoutez les pièces jointes éventuelles (téléchargez-les d'abord depuis Gmail).
5. Cliquez sur **Créer le ticket**.

Le ticket vous est automatiquement assigné en tant que technicien.

## Icônes

Téléchargez le logo généré et redimensionnez-le en 3 tailles dans `chrome-extension/icons/` :
- `icon16.png` (16×16)
- `icon48.png` (48×48)
- `icon128.png` (128×128)

Logo source : https://media.base44.com/images/public/69ec6a4051a8e525c73474ab/16f32c680_generated_image.png
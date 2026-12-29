#!/usr/bin/env bash
# Prépare le projet Xcode d'une variante (eleve ou admin) dans apps/ios/ios/.
# Lancé par GitHub Actions sur un Mac (.github/workflows/ios.yml) : le dossier ios/ n'est pas gardé
# dans le dépôt, il est refait à chaque construction à partir de config/<variante>.json.
#   bash preparer.sh eleve
#   bash preparer.sh admin
set -euo pipefail
cd "$(dirname "$0")"

VARIANTE="${1:?Préciser la variante : eleve ou admin}"
case "$VARIANTE" in
  eleve) IMAGES=../android/assets ;;
  admin) IMAGES=../android/assets-admin ;;
  *) echo "Variante inconnue : $VARIANTE (eleve ou admin)" >&2; exit 1 ;;
esac

# 1. La configuration Capacitor de la variante (identifiant, nom, adresse du site).
cp "config/$VARIANTE.json" capacitor.config.json

# 2. Le projet Xcode, tout neuf (cap add fait aussi « pod install » et copie la page hors-ligne).
rm -rf ios
npx cap add ios

# 3. Icône et écran de démarrage, à partir des mêmes images que l'application Android.
#    (icon-only.png est sans transparence : Apple refuse les icônes transparentes.)
npx capacitor-assets generate --ios --assetPath "$IMAGES" \
  --iconBackgroundColor '#14213d' --iconBackgroundColorDark '#14213d' \
  --splashBackgroundColor '#14213d' --splashBackgroundColorDark '#14213d'

# 4. Info.plist. Le modèle Capacitor met déjà le nom sous l'icône (appName), les 4 orientations
#    sur iPad, et prend la version dans MARKETING_VERSION / CURRENT_PROJECT_VERSION (donnés par le workflow).
#    Reste : pas de chiffrement maison (seulement HTTPS), pour éviter la question à chaque envoi sur TestFlight.
/usr/libexec/PlistBuddy -c "Add :ITSAppUsesNonExemptEncryption bool false" ios/App/App/Info.plist

echo "Projet iOS prêt : variante $VARIANTE ($(node -p "require('./capacitor.config.json').appId"))."

# Médailles des gestes en selle

`donnees/medailles.webp` : cinq rangées (coup, jet, bouclier, saut, cabré) de sept images, la première au repos. Ce sont les boutons du héros à cheval, sans aucun mot.

1. `relief.js` : morceaux à exécuter dans une partie ouverte par Playwright, héros incarné. Ils font prendre la pose au vrai cavalier et lisent ses normales et sa distance. Chaque bloc `return await T(...)` est un envoi séparé ; `PR.<geste>` contient les images en base64 (384 × 384, quatre nombres flottants).
2. `medaille.py <dossier> <sortie.webp>` : lit un `.npy` par geste (sept images, 384 × 384 × 4) et les frappe dans le bronze. Demande numpy, scipy et Pillow.

Après un changement de l'image, augmenter `?v=` dans `monterManette` (`jeu/manette.js`).

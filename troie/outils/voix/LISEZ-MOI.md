# Les voix des personnages

Chaque réplique de la campagne a sa voix, dite d'avance par une voix inventée pour le personnage. Le jeu la retrouve par le personnage et le texte exact (`jeu/voix.js`).
Une réplique nouvelle ou changée n'empêche jamais une mise en ligne : tant qu'elle n'a pas sa voix, l'appareil la lit en direct.

- Voir ce qui manque : `node outils/voix/repliques.mjs plage --verifier`
- Dire ce qui manque, et seulement cela : `python outils/voix/fabriquer.py plage` (environ 15 s par réplique sur quatre cœurs, sans carte graphique). Les voix déjà faites ne bougent pas, celles d'un texte disparu sont retirées.
- Le guide d'Athéna a son paquet à part, chargé seulement par qui demande son aide : `python outils/voix/fabriquer.py plage-guide`. `--verifier` compte aussi ses phrases.
- Refaire une réplique qui sonne faux : ajouter `--refaire <clé>` (la clé est affichée à la fabrication) et vider sa prise dans `~/.cache/kleos-voix`.

Installation : `pip install torch torchaudio qwen-tts faster-whisper librosa soundfile`, `ffmpeg` et `node`. Les modèles se téléchargent seuls (4,3 Go et 1,6 Go) ; `VOIX_MODELE` et `VOIX_OREILLE` donnent un dossier local.

Nouveau personnage : écrire sa voix dans `timbres.json`, la faire inventer par `Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign` (`generate_voice_design`, avec `voix` comme consigne et `reference` comme texte), et garder la meilleure prise dans `references/<nom>.flac`. C'est elle qui garde la même voix d'une réplique à l'autre.
Nouvelle mission : ajouter son fichier dans `FICHIERS` (`repliques.mjs`) et son nom dans `DITES` (`jeu/voix.js`). Si Athéna y guide, l'ajouter aussi aux deux `GUIDEES`.

Un fichier `.voix` : quatre octets pour la taille de la table, la table en JSON (`personnage|texte` : début, taille, repères de la bouche), puis les MP3 bout à bout. Il n'est chargé qu'avec sa mission.

Modèles : Qwen3-TTS (Apache 2.0). Les voix sont décrites en mots, jamais copiées d'une personne réelle. Règle du projet : ne pas imiter la voix de quelqu'un.

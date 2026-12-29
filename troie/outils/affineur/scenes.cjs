exports.SCENES = {
  pan: { avant: .5, cam: i => [-30 + i * .1, 74, 75, .15] },
  loin: { avant: 1, cam: i => [-14, 70, 135, 0] },
  pres: { avant: 1, cam: i => [-14, 72, 38, .3] },
  zoom: { avant: 1, cam: i => [-10, 74, 110 - i * .35, 0] },
  galop: { avant: 27, cam: i => [-6, 78, 80 + i * .1, .1] },
  pan2: { avant: 1.5, cam: i => [-24 + i * .1, 74, 70, .15] },
  pres2: { avant: 1.5, cam: i => [-10, 74, 42, .3] },
  loin2: { avant: 1.5, cam: i => [-14, 70, 125, 0] },
  zoom2: { avant: 1.5, cam: i => [-8, 76, 100 - i * .35, 0] },
  choc: { avant: .1, cam: i => [-16, 118, 62 - i * .1, .25] },
  choc2: { avant: 5, cam: i => [-14 + i * .12, 100, 90, -.2] },
  sol: { avant: 0, cam: i => [-14, 72, 60, 0] }, // plan d'ouverture, au ras de l'herbe
};
exports.T = +(process.env.T || 32);

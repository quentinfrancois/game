exports.SCENES = {
  pan: { avant: .5, cam: i => [-30 + i * .1, 74, 75, .15] },
  loin: { avant: 1, cam: i => [-14, 70, 135, 0] },
  pres: { avant: 1, cam: i => [-14, 72, 38, .3] },
  zoom: { avant: 1, cam: i => [-10, 74, 110 - i * .35, 0] },
  sol: { avant: 0, cam: i => [-14, 72, 60, 0] }, // plan d'ouverture, au ras de l'herbe
};
exports.T = +(process.env.T || 32);

const poses = [
  // Centre line of the enamel breastplate, in each 512 × 512 atlas cell.
  ['acena para dar boas-vindas', 300, 290],
  ['aponta para o próximo passo', 236, 290],
  ['segura uma pasta de documentos', 245, 282],
  ['aproxima as duas mãos', 285, 290],
  ['leva a mão ao ouvido para escutar', 263, 291],
  ['faz um sinal de positivo', 251, 291]
];
export function robot(pose) {
  const [description, x, y] = poses[pose];
  return `<div class="guideRobot" role="img" aria-label="Mobi ${description}." style="--pose-x:${(pose % 3) * 50}%;--pose-y:${pose >= 3 ? 100 : 0}%;--logo-x:${100*x/512}%;--logo-y:${100*y/512}%"><i></i></div>`;
}


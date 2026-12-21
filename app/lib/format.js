export const dia = (d = new Date()) => d.toLocaleDateString('sv-SE');

export const br = d => d.split('-').reverse().slice(0, 2).join('/');

export const relogio = s =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export function corBloco(titulo) {
  const texto = String(titulo).toLowerCase();
  if (texto.startsWith('física')) return 0;
  if (texto.startsWith('química')) return 1;
  if (texto.startsWith('biologia')) return 2;
  if (texto.startsWith('redação')) return 3;
  if (texto.startsWith('inglês')) return 4;
  if (texto.startsWith('linguagens')) return 5;
  if (texto.startsWith('matemática')) return 6;
  if (texto.startsWith('história') || texto.startsWith('geografia')) return 4;
  if (texto.startsWith('filosofia') || texto.startsWith('sociologia')) return 5;
  if (texto.startsWith('caderno')) return 3;
  if (texto.startsWith('simulado') || texto.startsWith('revisão')) return 6;
  return 6;
}

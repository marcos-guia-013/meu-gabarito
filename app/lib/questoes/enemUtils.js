export const AREAS = ['linguagens', 'ciencias-humanas', 'ciencias-natureza', 'matematica'];

export function faixaDaArea(ano, area) {
  if (ano >= 2017) {
    return {
      linguagens: [1, 45],
      'ciencias-humanas': [46, 90],
      'ciencias-natureza': [91, 135],
      matematica: [136, 180],
    }[area];
  }
  return {
    'ciencias-humanas': [1, 45],
    'ciencias-natureza': [46, 90],
    linguagens: [91, 135],
    matematica: [136, 180],
  }[area];
}

export function areaDoIndice(ano, index) {
  if (!Number.isFinite(index) || index < 1 || index > 185) return null;
  if (ano >= 2017) {
    if (index <= 45) return 'linguagens';
    if (index <= 90) return 'ciencias-humanas';
    if (index <= 135) return 'ciencias-natureza';
    return 'matematica';
  }
  if (index <= 45) return 'ciencias-humanas';
  if (index <= 90) return 'ciencias-natureza';
  if (index <= 135) return 'linguagens';
  return 'matematica';
}

export function embaralhar(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const provedoresPadrao = new Map([
  ['atlas', { id: 'atlas', label: 'Atlas ENEM · Caderno Oficial INEP', institution: 'INEP', examType: 'ENEM', anos: [2016, 2025] }],
  ['enemdev', { id: 'enemdev', label: 'enem.dev', institution: 'INEP', examType: 'ENEM', anos: [2009, 2023] }],
  ['maritaca', { id: 'maritaca', label: 'Maritaca ENEM (HuggingFace)', institution: 'INEP', examType: 'ENEM', anos: [2022, 2024] }],
  ['hf-challenge', { id: 'hf-challenge', label: 'ENEM Challenge (HuggingFace)', institution: 'INEP', examType: 'ENEM', anos: [2009, 2017] }],
]);

export function registrarProvedor(provedor) {
  if (!provedor?.id) throw new Error('Provedor precisa informar um id.');
  provedoresPadrao.set(provedor.id, provedor);
  return provedor;
}

export function obterProvedor(id) {
  return provedoresPadrao.get(id) || null;
}

export function listarProvedores() {
  return [...provedoresPadrao.values()];
}

export function provedorDisponivelParaAno(id, ano) {
  const provedor = obterProvedor(id);
  if (!provedor?.anos) return true;
  return ano >= provedor.anos[0] && ano <= provedor.anos[1];
}

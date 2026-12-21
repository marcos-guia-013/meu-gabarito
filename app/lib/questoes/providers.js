import { buscarAtlas } from './providers/atlas.js';
import { buscarEnemDev } from './providers/enemdev.js';
import { buscarMaritaca } from './providers/maritaca.js';
import { buscarEnemChallenge } from './providers/enemChallenge.js';

const provedoresPadrao = new Map();

const provedoresEnem = [
  { id: 'atlas', label: 'Atlas ENEM · Caderno Oficial INEP', anos: [2016, 2025], prioridade: 20, rightsStatus: 'PENDENTE', licenseId: null, buscar: buscarAtlas },
  { id: 'enemdev', label: 'enem.dev', anos: [2009, 2023], prioridade: 10, rightsStatus: 'PENDENTE', licenseId: null, buscar: buscarEnemDev },
  { id: 'maritaca', label: 'Maritaca ENEM (HuggingFace)', anos: [2022, 2024], prioridade: 30, rightsStatus: 'RESTRITA', licenseId: 'Apache-2.0', licenseNotes: 'Dataset card declara Apache-2.0; direitos sobre conteúdo incorporado ainda precisam de confirmação.', buscar: buscarMaritaca },
  { id: 'hf-challenge', label: 'ENEM Challenge (HuggingFace)', anos: [2009, 2017], prioridade: 40, rightsStatus: 'PENDENTE', licenseId: null, licenseNotes: 'Dataset card consultado sem licença explícita; validar licença e proveniência antes de concluir autorização de publicação.', buscar: buscarEnemChallenge },
].map(provider => ({
  ...provider,
  institutionId: 'inep',
  examId: 'enem',
  institution: 'INEP',
  examType: 'ENEM',
  active: true,
  capabilities: ['year', 'area', 'subject', 'difficulty', 'language', 'application'],
  fetchQuestions: provider.buscar,
}));

for (const provider of provedoresEnem) provedoresPadrao.set(provider.id, provider);

export function registrarProvedor(provedor) {
  if (!provedor?.id || !provedor.institutionId || !provedor.examId) {
    throw new Error('Provedor precisa informar id, institutionId e examId.');
  }
  if (typeof provedor.fetchQuestions !== 'function') {
    throw new Error('Provedor precisa implementar fetchQuestions(params).');
  }
  const normalized = {
    active: true,
    capabilities: [],
    prioridade: 100,
    ...provedor,
    id: String(provedor.id),
  };
  provedoresPadrao.set(normalized.id, normalized);
  return normalized;
}

export function obterProvedor(id) {
  return provedoresPadrao.get(id) || null;
}

export function listarProvedores() {
  return [...provedoresPadrao.values()].map(({ buscar, fetchQuestions, ...provider }) => provider);
}

export function provedorDisponivelParaAno(id, ano) {
  const provedor = obterProvedor(id);
  if (!provedor?.anos) return true;
  return ano >= provedor.anos[0] && ano <= provedor.anos[1];
}

export function provedoresParaExame(institutionId, examId, ano) {
  return [...provedoresPadrao.values()]
    .filter(provider => provider.active !== false && provider.institutionId === institutionId && provider.examId === examId)
    .filter(provider => !Number.isInteger(ano) || provedorDisponivelParaAno(provider.id, ano))
    .sort((a, b) => a.prioridade - b.prioridade);
}

export async function buscarNoProvedor(provider, params) {
  if (!provider || typeof provider.fetchQuestions !== 'function') {
    const error = new Error('Provedor não configurado para consulta.');
    error.code = 'PROVIDER_NOT_CONFIGURED';
    throw error;
  }
  const result = await provider.fetchQuestions(params);
  if (!Array.isArray(result)) {
    const error = new Error('Provedor retornou uma resposta fora do contrato (esperada uma lista).');
    error.code = 'PROVIDER_INVALID_RESPONSE';
    throw error;
  }
  return result;
}

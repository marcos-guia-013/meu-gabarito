import { obterNoTaxonomia } from './taxonomia.js';

const resources = new Map();
const TYPES = new Set(['explanation', 'summary', 'solved_example', 'video', 'practice', 'exercise_list', 'complementary', 'review']);
const YOUTUBE_URL = /^https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)[\w-]{6,}/i;

export function validarRecursoPedagogico(resource) {
  const errors = [];
  if (!resource?.id || !resource?.title) errors.push('id e title são obrigatórios.');
  if (!TYPES.has(resource?.type)) errors.push('type de recurso inválido.');
  if (!Array.isArray(resource?.topicIds) || !resource.topicIds.length) errors.push('topicIds precisa relacionar o recurso a pelo menos um assunto.');
  for (const topicId of resource?.topicIds || []) if (!obterNoTaxonomia(topicId)) errors.push(`Assunto não cadastrado: ${topicId}`);
  for (const prerequisiteId of resource?.prerequisiteIds || []) if (!obterNoTaxonomia(prerequisiteId)) errors.push(`Pré-requisito não cadastrado: ${prerequisiteId}`);
  if (!['draft', 'available', 'unavailable'].includes(resource?.status)) errors.push('status deve ser draft, available ou unavailable.');
  if (resource?.type === 'video') {
    if (!resource.url || !YOUTUBE_URL.test(resource.url)) errors.push('Vídeos precisam usar URL oficial do YouTube.');
    if (resource.hostedCopy === true) errors.push('Cópias hospedadas de vídeo não são permitidas.');
  }
  return errors;
}

export function registrarRecursoPedagogico(resource) {
  const errors = validarRecursoPedagogico(resource);
  if (errors.length) throw new Error(`Recurso pedagógico inválido: ${errors.join(' ')}`);
  if (resources.has(resource.id)) throw new Error(`Recurso já cadastrado: ${resource.id}`);
  const value = Object.freeze({ ...resource, topicIds: [...new Set(resource.topicIds)], prerequisiteIds: [...(resource.prerequisiteIds || [])] });
  resources.set(value.id, value);
  return value;
}

export function listarRecursosPedagogicos({ topicId, type, includeUnavailable = false } = {}) {
  return [...resources.values()]
    .filter(item => !topicId || item.topicIds.includes(topicId))
    .filter(item => !type || item.type === type)
    .filter(item => includeUnavailable || item.status === 'available')
    .map(item => ({ ...item, topicIds: [...item.topicIds], prerequisiteIds: [...item.prerequisiteIds] }));
}

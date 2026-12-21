import { listarTaxonomia, descendentesTaxonomia } from '../../lib/pedagogia/taxonomia.js';
import { listarRecursosPedagogicos } from '../../lib/pedagogia/conteudos.js';

export function GET(request) {
  const params = new URL(request.url).searchParams;
  const parentId = params.get('parentId') || undefined;
  const type = params.get('type') || undefined;
  const query = (params.get('q') || '').trim().toLocaleLowerCase('pt-BR');
  const tree = params.get('tree') === '1';
  let nodes = tree && parentId ? descendentesTaxonomia(parentId) : listarTaxonomia({ parentId, type });
  if (query) nodes = nodes.filter(node => node.label.toLocaleLowerCase('pt-BR').includes(query) || node.id.toLowerCase().includes(query));
  const topicIds = new Set(nodes.filter(node => ['unit', 'topic', 'subtopic'].includes(node.type)).map(node => node.id));
  const resources = [...topicIds].flatMap(topicId => listarRecursosPedagogicos({ topicId }).map(resource => ({ ...resource, linkedTopicId: topicId })));
  return Response.json({ nodes, resources, resourcesAvailable: resources.length > 0 });
}

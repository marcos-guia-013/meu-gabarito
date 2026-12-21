import test from 'node:test';
import assert from 'node:assert/strict';
import { GET } from '../app/api/taxonomia/route.js';
import { listarRecursosPedagogicos, validarRecursoPedagogico } from '../app/lib/pedagogia/conteudos.js';
import { resumirEvidenciasDoAssunto } from '../app/lib/pedagogia/indicadores.js';
import { descendentesTaxonomia, listarTaxonomia, obterNoTaxonomia, registrarNoTaxonomia } from '../app/lib/pedagogia/taxonomia.js';

test('taxonomia representa os exemplos como hierarquia e aceita extensão por IDs estáveis', () => {
  const volume = obterNoTaxonomia('subtopic:matematica:volume-solidos');
  assert.equal(volume.parentId, 'topic:matematica:geometria-espacial');
  assert.ok(descendentesTaxonomia('subtopic:matematica:volume-solidos').some(node => node.id === 'concept:matematica:prisma'));
  assert.equal(registrarNoTaxonomia({ id: 'topic:teste:estavel', parentId: 'subject:fisica', type: 'topic', label: 'Tópico de fixture' }).id, 'topic:teste:estavel');
});

test('catálogo de aprendizagem não afirma que existem materiais ainda não cadastrados', async () => {
  assert.deepEqual(listarRecursosPedagogicos(), []);
  assert.deepEqual(validarRecursoPedagogico({ id: 'fixture-video', title: 'Vídeo fixture', type: 'video', topicIds: ['topic:matematica:geometria-espacial'], status: 'draft', url: 'https://example.com/video' }).filter(message => message.includes('YouTube')), ['Vídeos precisam usar URL oficial do YouTube.']);
  const response = await GET(new Request('http://localhost/api/taxonomia?type=topic'));
  const body = await response.json();
  assert.ok(body.nodes.length >= 2);
  assert.equal(body.resourcesAvailable, false);
});

test('indicadores não inventam frequência sem denominador nem desempenho sem tentativas', () => {
  const result = resumirEvidenciasDoAssunto({ topicId: 'topic:matematica:geometria-espacial' });
  assert.equal(result.frequencyRate.status, 'unknown');
  assert.equal(result.averageDifficulty.status, 'unknown');
  assert.equal(result.studentErrorRate.status, 'unknown');
});

test('indicadores contam apenas questões e tentativas fornecidas', () => {
  const topicId = 'topic:matematica:geometria-espacial';
  const questions = [{ canonicalQuestion: { classification: { topics: [{ id: topicId }] }, pedagogy: { difficulty: { value: 'medium' }, prerequisiteIds: ['unit:matematica:geometria'] } } }];
  const result = resumirEvidenciasDoAssunto({ topicId, questions, attempts: [{ topicId, correct: false }, { topicId, correct: true }], scope: { totalQuestions: 10, source: 'synthetic-test' } });
  assert.equal(result.questionCount.value, 1);
  assert.equal(result.frequencyRate.value, 0.1);
  assert.equal(result.averageDifficulty.value, 2);
  assert.equal(result.studentErrorRate.value, 0.5);
  assert.deepEqual(result.prerequisites, ['unit:matematica:geometria']);
});

test('nós de taxonomia são pesquisáveis por hierarquia sem conteúdo inventado', () => {
  const topics = listarTaxonomia({ type: 'topic' });
  assert.ok(topics.every(node => obterNoTaxonomia(node.parentId)));
});

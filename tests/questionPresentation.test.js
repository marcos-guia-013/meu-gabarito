import test from 'node:test';
import assert from 'node:assert/strict';

import { questionContent } from '../app/lib/questoes/promptPresentation.js';
import { listarTaxonomia } from '../app/lib/pedagogia/taxonomia.js';

test('questão com texto separado usa HTML textual e não repete o recorte integral', () => {
  const result = questionContent({
    context: 'Enunciado selecionável.',
    isCrop: true,
    files: ['https://example.invalid/page-scan.png'],
  });
  assert.equal(result.context, 'Enunciado selecionável.');
  assert.deepEqual(result.files, []);
  assert.equal(result.isScannedOnly, false);
});

test('questão sem texto preserva integralmente a digitalização e não afirma OCR', () => {
  const result = questionContent({ isCrop: true, files: ['https://example.invalid/page-scan.png'] });
  assert.equal(result.context, '');
  assert.deepEqual(result.files, ['https://example.invalid/page-scan.png']);
  assert.equal(result.isScannedOnly, true);
});

test('texto com imagem de apoio mantém imagem ordenada sem duplicar URL inline', () => {
  const result = questionContent({
    context: 'Antes. ![gráfico](https://example.invalid/chart.png) Depois.',
    files: ['https://example.invalid/chart.png', 'https://example.invalid/map.png'],
  });
  assert.deepEqual(result.files, ['https://example.invalid/map.png']);
  assert.equal(result.isScannedOnly, false);
});

test('introdução separada no contrato canônico não é renderizada duas vezes como enunciado', () => {
  const result = questionContent({
    context: '',
    alternativesIntroduction: '',
    canonicalQuestion: { prompt: { blocks: [
      { type: 'text', id: 'alternatives-introduction', text: 'Texto comum antes das alternativas.' },
    ] } },
  });
  assert.equal(result.context, '');
  assert.equal(result.alternativesIntroduction, 'Texto comum antes das alternativas.');
  assert.equal(result.isScannedOnly, false);
});

test('taxonomia existente inclui trilhas dos quatro grupos sem associar questões automaticamente', () => {
  const nodes = listarTaxonomia();
  const ids = new Set(nodes.map(node => node.id));
  assert.ok(ids.has('area:ciencias-natureza'));
  assert.ok(ids.has('area:ciencias-humanas'));
  assert.ok(ids.has('area:linguagens'));
  assert.ok(ids.has('area:matematica'));
  assert.ok(ids.has('topic:biologia:cadeias-alimentares'));
  assert.ok(ids.has('subtopic:quimica:reagente-limitante'));
  assert.ok(ids.has('topic:fisica:calorimetria'));
});

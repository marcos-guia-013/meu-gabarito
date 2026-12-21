import test from 'node:test';
import assert from 'node:assert/strict';

import { filtrarMaritacaLinhas } from '../app/api/questoes/route.js';
import { normalizarQuestao, normalizarQuestoes } from '../app/lib/questoes/normalize.js';
import {
  listarProvedores,
  obterProvedor,
  registrarProvedor,
} from '../app/lib/questoes/providers.js';

test('normaliza questão de provedores para formato comum', () => {
  const normalized = normalizarQuestao(
    {
      id: 'q-1',
      index: 12,
      year: 2025,
      area: 'matematica',
      materia: 'geometria',
      gabarito: 'C',
    },
    { sourceId: 'fuvest', institution: 'FUVEST', examType: 'FUVEST' }
  );

  assert.equal(normalized.providerId, 'fuvest');
  assert.equal(normalized.institution, 'FUVEST');
  assert.equal(normalized.examType, 'FUVEST');
  assert.equal(normalized.correctAlternative, 'C');
  assert.deepEqual(normalized.alternatives, []);
});

test('normalização descarta entradas inválidas', () => {
  assert.equal(normalizarQuestao(null), null);
  const resultado = normalizarQuestoes([null, {}, { id: 'q' }]);
  assert.equal(resultado.length, 2);
  assert.equal(resultado[1].institution, 'INEP');
  assert.equal(resultado[1].providerId, 'desconhecida');
});

test('registro permite adicionar novo provedor sem alterar API principal', () => {
  registrarProvedor({
    id: 'fuvest-teste',
    label: 'FUVEST',
    institution: 'FUVEST',
    examType: 'FUVEST',
  });

  assert.equal(obterProvedor('fuvest-teste')?.institution, 'FUVEST');
  assert.ok(listarProvedores().some(p => p.id === 'fuvest-teste'));
});

test('Maritaca não retorna questões de Espanhol', () => {
  const lines = [
    {
      id: '2025-1',
      label: 'A',
      question: 'Texto em Inglês',
      alternatives: ['A', 'B', 'C', 'D', 'E'],
    },
  ];
  const resultado = filtrarMaritacaLinhas(lines, {
    ano: 2024,
    area: 'linguagens',
    materia: 'espanhol',
    lingua: 'espanhol',
    apenasIdioma: true,
  });

  assert.deepEqual(resultado, []);
});

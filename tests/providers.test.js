import test from 'node:test';
import assert from 'node:assert/strict';

import { buscarEnemDev } from '../app/lib/questoes/providers/enemdev.js';
import { buscarMaritaca, filtrarMaritacaLinhas } from '../app/lib/questoes/providers/maritaca.js';
import { buscarEnemChallenge } from '../app/lib/questoes/providers/enemChallenge.js';
import { buscarCatalogo, filtrarAtlasCatalogo } from '../app/lib/questoes/providers/atlas.js';
import { provedorDisponivelParaAno } from '../app/lib/questoes/providers.js';

test('enemdev normaliza respostas válidas', async () => {
  const fetchMock = async () => ({
    ok: true,
    json: async () => ({
      questions: [{
        id: 91,
        index: 91,
        discipline: 'ciencias-natureza',
        correctAlternative: 'A',
        context: 'Uma questão',
        alternatives: [{ letter: 'A', text: 'Correta' }],
      }],
    }),
  });

  const result = await buscarEnemDev({
    ano: 2023,
    area: 'ciencias-natureza',
    lingua: 'ingles',
    materia: '',
  }, fetchMock);

  assert.equal(result.length, 1);
  assert.equal(result[0].providerId, 'enemdev');
  assert.equal(result[0].institution, 'INEP');
  assert.equal(result[0].examType, 'ENEM');
});

test('provedores existentes respeitam intervalo de anos', () => {
  assert.equal(provedorDisponivelParaAno('atlas', 2025), true);
  assert.equal(provedorDisponivelParaAno('atlas', 2015), false);
  assert.equal(provedorDisponivelParaAno('maritaca', 2023), true);
  assert.equal(provedorDisponivelParaAno('maritaca', 2025), false);
  assert.equal(provedorDisponivelParaAno('hf-challenge', 2018), false);
});

test('Maritaca informa indisponibilidade sem retornar Espanhol', async () => {
  const lines = [{ id: '2024-1', label: 'A', alternatives: ['A', 'B', 'C', 'D', 'E'], question: 'English' }];
  const result = filtrarMaritacaLinhas(lines, {
    ano: 2024,
    area: 'linguagens',
    materia: 'espanhol',
    lingua: 'espanhol',
    apenasIdioma: true,
  });
  assert.deepEqual(result, []);
});

test('ENEM Challenge rejeita modo idioma e respostas inválidas', async () => {
  const resultIdioma = await buscarEnemChallenge({
    ano: 2020,
    area: 'linguagens',
    materia: '',
    apenasIdioma: true,
  });
  assert.deepEqual(resultIdioma, []);

  const resultAnoFora = await buscarEnemChallenge({
    ano: 2020,
    area: 'matematica',
    materia: '',
  });
  assert.deepEqual(resultAnoFora, []);
});

test('Atlas rejeita catálogo sem dados utilizáveis', () => {
  const result = filtrarAtlasCatalogo({ dados: [[], []], cadernos: {}, recortes: {} }, {
    ano: 2025,
    area: 'matematica',
  });
  assert.deepEqual(result, []);
});

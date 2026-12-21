import test from 'node:test';
import assert from 'node:assert/strict';

import { buscarEnemDev } from '../app/lib/questoes/providers/enemdev.js';
import { buscarMaritaca, filtrarMaritacaLinhas } from '../app/lib/questoes/providers/maritaca.js';
import { buscarEnemChallenge } from '../app/lib/questoes/providers/enemChallenge.js';
import { buscarCatalogo, filtrarAtlasCatalogo } from '../app/lib/questoes/providers/atlas.js';
import { listarProvedores, provedorDisponivelParaAno } from '../app/lib/questoes/providers.js';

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

test('Maritaca converte item sintético válido sem alterar seu provider', async () => {
  const fetchMock = async () => ({ ok: true, text: async () => JSON.stringify({
    id: '1', label: 'A', question: 'Item sintético',
    alternatives: ['Opção A', 'Opção B', 'Opção C', 'Opção D', 'Opção E'], figures: [], description: [],
  }) });
  const result = await buscarMaritaca({ ano: 2024, area: 'linguagens', lingua: 'ingles', materia: '' }, fetchMock);
  assert.equal(result.length, 1);
  assert.equal(result[0].providerId, 'maritaca');
  assert.equal(result[0].correctAlternative, 'A');
});

test('ENEM Challenge converte linha sintética válida sem depender de rede', async () => {
  const fetchMock = async () => ({ ok: true, json: async () => ({
    num_rows_total: 1,
    rows: [{ row: {
      question_number: 1, answerKey: 'B', question: 'Item sintético', nullified: false,
      choices: { label: ['A', 'B', 'C', 'D', 'E'], text: ['um', 'dois', 'três', 'quatro', 'cinco'] },
    } }],
  }) });
  const result = await buscarEnemChallenge({ ano: 2009, area: 'ciencias-humanas', materia: '' }, fetchMock);
  assert.equal(result.length, 1);
  assert.equal(result[0].providerId, 'hf-challenge');
  assert.equal(result[0].correctAlternative, 'B');
});

test('Atlas converte catálogo sintético com recorte de caderno', () => {
  const row = [];
  row[0] = '2017'; row[1] = '136'; row[2] = 'MT'; row[3] = 'caderno'; row[4] = 'C';
  row[9] = '0'; row[12] = '0.8'; row[14] = 'amarela'; row[16] = ''; row[20] = 'Regular';
  const catalog = {
    dados: [[], [row]],
    cadernos: { '2017|Regular|2|amarela': { id: 'booklet-1' } },
    recortes: { 'booklet-1': { '136': [{ file: 'questao.png' }] } },
  };
  const result = filtrarAtlasCatalogo(catalog, { ano: 2017, area: 'matematica', lingua: 'ingles' });
  assert.equal(result.length, 1);
  assert.equal(result[0].providerId, 'atlas');
  assert.equal(result[0].correctAlternative, 'C');
});

test('provedores existentes respeitam intervalo de anos', () => {
  assert.equal(provedorDisponivelParaAno('atlas', 2025), true);
  assert.equal(provedorDisponivelParaAno('atlas', 2015), false);
  assert.equal(provedorDisponivelParaAno('maritaca', 2023), true);
  assert.equal(provedorDisponivelParaAno('maritaca', 2025), false);
  assert.equal(provedorDisponivelParaAno('hf-challenge', 2018), false);
});

test('provedores existentes permanecem registrados com status de direitos explícito', () => {
  const providers = listarProvedores();
  assert.deepEqual(providers.map(provider => provider.id), ['atlas', 'enemdev', 'maritaca', 'hf-challenge']);
  assert.ok(providers.every(provider => ['VERIFICADA', 'PENDENTE', 'RESTRITA', 'BLOQUEADA'].includes(provider.rightsStatus)));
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

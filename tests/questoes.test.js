import test from 'node:test';
import assert from 'node:assert/strict';

import { filtrarMaritacaLinhas } from '../app/api/questoes/route.js';
import { normalizarQuestao, normalizarQuestoes } from '../app/lib/questoes/normalize.js';
import {
  listarProvedores,
  obterProvedor,
  registrarProvedor,
  provedoresParaExame,
} from '../app/lib/questoes/providers.js';
import { listarExames, obterExame } from '../app/lib/questoes/catalogo.js';
import { GET } from '../app/api/questoes/route.js';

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
    institutionId: 'fuvest',
    examId: 'vestibular-fuvest',
    institution: 'FUVEST / USP',
    examType: 'FUVEST',
    fetchQuestions: async () => [],
  });

  assert.equal(obterProvedor('fuvest-teste')?.institutionId, 'fuvest');
  assert.ok(listarProvedores().some(p => p.id === 'fuvest-teste'));
  assert.deepEqual(provedoresParaExame('fuvest', 'vestibular-fuvest', 2025).map(p => p.id), ['fuvest-teste']);
});

test('catálogo separa exames cadastrados de exames com conteúdo disponível', () => {
  assert.equal(obterExame('ENEM', 'inep')?.disponivel, true);
  assert.equal(obterExame('FUVEST', 'fuvest')?.disponivel, false);
  assert.ok(listarExames().some(exam => exam.id === 'vestibular-fuvest' && exam.cadastrada));
});

test('API responde de forma padronizada para exame cadastrado sem provedor', async () => {
  const response = await GET(new Request('http://localhost/api/questoes?institutionId=uerj&examId=vestibular-uerj&ano=2025'));
  const body = await response.json();
  assert.equal(response.status, 404);
  assert.equal(body.code, 'EXAM_UNAVAILABLE');
  assert.equal(body.retryable, false);
});

test('API descobre provedor registrado para exame cadastrado sem editar despacho', async () => {
  registrarProvedor({
    id: 'fuvest-vazio-teste',
    label: 'FUVEST de teste',
    institutionId: 'fuvest',
    examId: 'vestibular-fuvest',
    anos: [2025, 2025],
    rightsStatus: 'PENDENTE',
    fetchQuestions: async () => [],
  });
  const response = await GET(new Request('http://localhost/api/questoes?institutionId=fuvest&examId=vestibular-fuvest&ano=2025'));
  const body = await response.json();
  assert.equal(response.status, 404);
  assert.equal(body.code, 'NO_QUESTIONS');
  assert.notEqual(body.code, 'EXAM_UNAVAILABLE');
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

test('filtro por classificação separa somente registros com vínculo confirmado', async () => {
  registrarProvedor({
    id: 'fuvest-classificacao-teste',
    label: 'Fonte sintética de classificação',
    institutionId: 'fuvest',
    examId: 'vestibular-fuvest',
    fetchQuestions: async () => [
      { id: 'mapped', year: 2024, area: 'matematica', materia: 'matematica', source: 'fixture', alternatives: [{ letter: 'A', text: 'a' }], correctAlternative: 'A' },
      { id: 'unmapped', year: 2024, area: 'matematica', source: 'fixture', alternatives: [{ letter: 'A', text: 'a' }], correctAlternative: 'A' },
    ],
  });

  const mapped = await GET(new Request('http://localhost/api/questoes?institutionId=fuvest&examId=vestibular-fuvest&ano=2024&area=misto&fonte=fuvest-classificacao-teste&classificacao=classificadas'));
  const mappedBody = await mapped.json();
  assert.equal(mapped.status, 200);
  assert.deepEqual(mappedBody.questoes.map(question => question.id), ['mapped']);

  const unmapped = await GET(new Request('http://localhost/api/questoes?institutionId=fuvest&examId=vestibular-fuvest&ano=2024&area=misto&fonte=fuvest-classificacao-teste&classificacao=nao-classificadas'));
  const unmappedBody = await unmapped.json();
  assert.equal(unmapped.status, 200);
  assert.deepEqual(unmappedBody.questoes.map(question => question.id), ['unmapped']);
});

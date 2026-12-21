import test from 'node:test';
import assert from 'node:assert/strict';

import {
  mergeErros,
  registrarQuestaoNoHistorico,
  consolidarSessaoNoHistorico,
  configBlocoPlano,
} from '../app/lib/estudo.js';

test('mergeErros preserva nota existente', () => {
  const atual = [{ id: 'q1', nota: 'Revisar gráficos', marcada: 'B' }];
  const resultado = mergeErros(atual, [{ id: 'q1', nota: '', marcada: 'C' }]);

  assert.equal(resultado[0].nota, 'Revisar gráficos');
  assert.equal(resultado[0].marcada, 'C');
});

test('resposta da sessão atualiza sem duplicar questão', () => {
  const sessao = { id: 'sessao-1', area: 'fisica', ano: 2025 };
  const questao = {
    id: 'q-fisica',
    area: 'ciencias-natureza',
    dificuldade: 'media',
    correctAlternative: 'A',
  };

  let hist = registrarQuestaoNoHistorico([], {
    sessao,
    questao,
    marcada: 'B',
    segTotal: 10,
    dataStr: '2026-12-21',
  });
  hist = registrarQuestaoNoHistorico(hist, {
    sessao,
    questao,
    marcada: 'A',
    segTotal: 18,
    dataStr: '2026-12-21',
  });

  assert.equal(hist.length, 1);
  assert.equal(hist[0].total, 1);
  assert.equal(hist[0].acertos, 1);
  assert.equal(hist[0].seg, 18);
});

test('consolidação finaliza a sessão e mantém estatísticas', () => {
  const sessao = { id: 'sessao-2', area: 'linguagens', ano: 2025 };
  const questao = { id: 'q-ingles', area: 'linguagens', correctAlternative: 'D' };
  const hist = consolidarSessaoNoHistorico([], {
    sessao,
    questoes: [questao],
    resp: { 0: 'D' },
    segTotal: 25,
    dataStr: '2026-12-21',
  });

  assert.equal(hist[0].finalizada, true);
  assert.equal(hist[0].acertos, 1);
  assert.equal(hist[0].total, 1);
});

test('configuração do plano inglês usa somente Inglês oficial', () => {
  const cfg = configBlocoPlano('Inglês · evolução real');

  assert.equal(cfg.area, 'linguagens');
  assert.equal(cfg.materia, 'ingles');
  assert.equal(cfg.apenasIdioma, true);
  assert.equal(cfg.qtd, 5);
});

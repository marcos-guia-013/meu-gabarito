import test from 'node:test';
import assert from 'node:assert/strict';

import { CHAVES, gravarJSON, lerJSON } from '../app/lib/storage.js';

const memoria = new Map();
globalThis.localStorage = {
  getItem: chave => memoria.has(chave) ? memoria.get(chave) : null,
  setItem: (chave, valor) => memoria.set(chave, String(valor)),
  removeItem: chave => memoria.delete(chave),
};

test('gravarJSON e lerJSON preservam dados existentes', () => {
  const valor = { nota: 'Revisar a questão', marcada: 'B' };
  gravarJSON(CHAVES.erros, valor);

  assert.deepEqual(lerJSON(CHAVES.erros, {}), valor);
});

test('lerJSON retorna fallback para JSON inválido', () => {
  memoria.set('dado-invalido', '{invalid');
  assert.deepEqual(lerJSON('dado-invalido', []), []);
});

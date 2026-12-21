'use client';

import { useCallback, useEffect, useState } from 'react';

export const CHAVES = {
  historico: 'mg-hist',
  feitos: 'mg-feitos',
  redacoes: 'mg-redacoes',
  erros: 'meu-gabarito-erros',
  sessaoAtiva: 'meu-gabarito-sessao-ativa',
  tema: 'mg-tema',
};

export function lerJSON(chave, inicial) {
  try {
    const valor = localStorage.getItem(chave);
    if (valor === null) return inicial;
    return JSON.parse(valor) ?? inicial;
  } catch {
    return inicial;
  }
}

export function gravarJSON(chave, valor) {
  localStorage.setItem(chave, JSON.stringify(valor));
}

export function usarEstadoSalvo(chave, inicial) {
  const [valor, setValor] = useState(inicial);

  useEffect(() => {
    setValor(lerJSON(chave, inicial));
  }, [chave]);

  const salvar = useCallback(
    novoValor => {
      setValor(atual => {
        const resultado =
          typeof novoValor === 'function' ? novoValor(atual) : novoValor;
        try {
          gravarJSON(chave, resultado);
        } catch {}
        return resultado;
      });
    },
    [chave]
  );

  return [valor, salvar];
}

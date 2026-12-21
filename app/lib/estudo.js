export function mergeErros(errosAtuais = [], novosErros = []) {
  const mapaExistentes = new Map();
  for (const e of errosAtuais) {
    if (e && e.id) mapaExistentes.set(e.id, e);
  }

  const idsNovos = new Set();
  const atualizados = [];

  for (const novo of novosErros) {
    if (!novo || !novo.id || idsNovos.has(novo.id)) continue;
    idsNovos.add(novo.id);
    const anterior = mapaExistentes.get(novo.id);
    if (anterior) {
      atualizados.push({
        ...anterior,
        ...novo,
        nota: anterior.nota ?? novo.nota ?? '',
      });
    } else {
      atualizados.push({
        ...novo,
        nota: novo.nota ?? '',
      });
    }
  }

  const restantes = errosAtuais.filter(e => e && e.id && !idsNovos.has(e.id));
  return [...atualizados, ...restantes];
}

function normalizarPorArea(base = {}) {
  const out = {};
  for (const [k, v] of Object.entries(base)) {
    if (v && typeof v === 'object') {
      out[k] = {
        acertos: Number(v.acertos) || 0,
        total: Number(v.total) || 0,
      };
    }
  }
  return out;
}

function criarPorDifVazio() {
  return {
    facil: [0, 0],
    media: [0, 0],
    dificil: [0, 0],
  };
}

function clonarPorDif(porDif) {
  const base = criarPorDifVazio();
  if (!porDif || typeof porDif !== 'object') return base;
  for (const d of ['facil', 'media', 'dificil']) {
    if (Array.isArray(porDif[d])) {
      base[d] = [Number(porDif[d][0]) || 0, Number(porDif[d][1]) || 0];
    }
  }
  return base;
}

export function registrarQuestaoNoHistorico(
  histAtual = [],
  { sessao, questao, marcada, segTotal = 0, dataStr }
) {
  if (!sessao?.id || !questao) return histAtual;
  const qId = questao.id || `${questao.year}-${questao.index}`;
  const areaReal = questao.area || sessao.area || 'misto';
  const acertou = marcada === questao.correctAlternative;

  const idx = histAtual.findIndex(h => h && h.sessaoId === sessao.id);

  if (idx === -1) {
    const porArea = {
      [areaReal]: { acertos: acertou ? 1 : 0, total: 1 },
    };
    const porDif = criarPorDifVazio();
    if (questao.dificuldade && porDif[questao.dificuldade]) {
      porDif[questao.dificuldade] = [acertou ? 1 : 0, 1];
    }
    const novaEntrada = {
      sessaoId: sessao.id,
      data: dataStr,
      area: sessao.area || areaReal,
      ano: sessao.ano ?? questao.year ?? null,
      fonte: sessao.fonteUsada || questao.fonte || '',
      aplicacao: sessao.aplicacao || questao.aplicacao || 'Regular',
      lingua: sessao.lingua || '',
      apenasIdioma: !!sessao.apenasIdioma,
      materia: sessao.materia || '',
      acertos: acertou ? 1 : 0,
      total: 1,
      seg: Math.max(0, Number(segTotal) || 0),
      porArea,
      porDif,
      questoesRegistradas: [qId],
      questoesPorId: {
        [qId]: {
          marcada: marcada || '',
          area: areaReal,
          dificuldade: questao.dificuldade || '',
          correta: questao.correctAlternative || '',
        },
      },
      finalizada: false,
    };
    return [...histAtual, novaEntrada];
  }

  const atual = histAtual[idx];
  const questoesPorId = { ...(atual.questoesPorId || {}) };
  questoesPorId[qId] = {
    marcada: marcada || '',
    area: areaReal,
    dificuldade: questao.dificuldade || '',
    correta: questao.correctAlternative || '',
  };

  const porArea = {};
  const porDif = criarPorDifVazio();
  let acertosAtualizados = 0;
  const registradas = Object.keys(questoesPorId);
  for (const id of registradas) {
    const item = questoesPorId[id];
    if (!item?.marcada) continue;
    const itemArea = item.area || sessao.area || 'misto';
    const itemAcerto = item.marcada === item.correta;
    if (itemAcerto) acertosAtualizados++;
    if (!porArea[itemArea]) porArea[itemArea] = { acertos: 0, total: 0 };
    porArea[itemArea].total++;
    if (itemAcerto) porArea[itemArea].acertos++;
    if (item.dificuldade && porDif[item.dificuldade]) {
      porDif[item.dificuldade][1]++;
      if (itemAcerto) porDif[item.dificuldade][0]++;
    }
  }

  const atualizada = {
    ...atual,
    acertos: acertosAtualizados,
    total: registradas.length,
    seg: Math.max(Number(atual.seg) || 0, Number(segTotal) || 0),
    porArea,
    porDif,
    questoesRegistradas: registradas,
    questoesPorId,
  };

  return histAtual.map((h, i) => (i === idx ? atualizada : h));
}

export function consolidarSessaoNoHistorico(
  histAtual = [],
  { sessao, questoes = [], resp = {}, segTotal = 0, dataStr }
) {
  if (!sessao?.id || !questoes.length) return histAtual;

  const porArea = {};
  const porDif = criarPorDifVazio();
  const ids = [];
  let acertos = 0;

  for (let i = 0; i < questoes.length; i++) {
    const q = questoes[i];
    const qId = q.id || `${q.year}-${q.index}`;
    ids.push(qId);
    const areaReal = q.area || sessao.area || 'misto';
    const ok = resp[i] === q.correctAlternative;
    if (ok) acertos++;

    if (!porArea[areaReal]) porArea[areaReal] = { acertos: 0, total: 0 };
    porArea[areaReal].total++;
    if (ok) porArea[areaReal].acertos++;

    if (q.dificuldade && porDif[q.dificuldade]) {
      porDif[q.dificuldade][1]++;
      if (ok) porDif[q.dificuldade][0]++;
    }
  }

  const consolidada = {
    sessaoId: sessao.id,
    data: dataStr,
    area: sessao.area || 'misto',
    ano: sessao.ano ?? null,
    fonte: sessao.fonteUsada || '',
    aplicacao: sessao.aplicacao || 'Regular',
    lingua: sessao.lingua || '',
    apenasIdioma: !!sessao.apenasIdioma,
    materia: sessao.materia || '',
    acertos,
    total: questoes.length,
    seg: Math.max(0, Number(segTotal) || 0),
    porArea,
    porDif,
    questoesRegistradas: ids,
    finalizada: true,
  };

  const idx = histAtual.findIndex(h => h && h.sessaoId === sessao.id);
  if (idx === -1) return [...histAtual, consolidada];
  return histAtual.map((h, i) => (i === idx ? consolidada : h));
}

export function calcularDesempenhoPorArea(hist = [], areasKeys = []) {
  const mapa = {};
  for (const k of areasKeys) mapa[k] = { acertos: 0, total: 0 };

  for (const h of hist) {
    if (!h) continue;
    if (h.porArea && typeof h.porArea === 'object' && Object.keys(h.porArea).length > 0) {
      for (const [area, stats] of Object.entries(h.porArea)) {
        if (!mapa[area]) mapa[area] = { acertos: 0, total: 0 };
        mapa[area].acertos += Number(stats?.acertos) || 0;
        mapa[area].total += Number(stats?.total) || 0;
      }
    } else if (h.area && h.area !== 'misto') {
      if (!mapa[h.area]) mapa[h.area] = { acertos: 0, total: 0 };
      mapa[h.area].acertos += Number(h.acertos) || 0;
      mapa[h.area].total += Number(h.total) || 0;
    }
  }
  return mapa;
}

export function calcularDesempenhoPorDificuldade(hist = []) {
  const acc = criarPorDifVazio();
  for (const h of hist) {
    if (!h?.porDif) continue;
    for (const d of ['facil', 'media', 'dificil']) {
      acc[d][0] += Number(h.porDif[d]?.[0]) || 0;
      acc[d][1] += Number(h.porDif[d]?.[1]) || 0;
    }
  }
  return acc;
}

export function deveConfirmarTrocaSessao({
  qsLength = 0,
  fim = false,
  respostasCount = 0,
  reveladasCount = 0,
}) {
  return qsLength > 0 && !fim && (respostasCount > 0 || reveladasCount > 0);
}

export function configBlocoPlano(titulo = '') {
  const t = String(titulo).toLowerCase();
  if (t.includes('redação')) return { aba: 'redacao' };
  if (t.includes('caderno de erros')) return { aba: 'erros' };
  if (t.includes('simulado geral')) {
    return {
      area: 'misto',
      materia: '',
      apenasIdioma: false,
      ano: 2025,
      qtd: 20,
    };
  }
  if (t.includes('inglês')) {
    return {
      area: 'linguagens',
      materia: 'ingles',
      lingua: 'ingles',
      apenasIdioma: true,
      ano: 2025,
      qtd: 5,
      avisoInicial: '',
    };
  }
  if (t.includes('espanhol')) {
    return {
      area: 'linguagens',
      materia: 'espanhol',
      lingua: 'espanhol',
      apenasIdioma: true,
      ano: 2025,
      qtd: 5,
    };
  }
  if (t.includes('física')) {
    return { area: 'ciencias-natureza', materia: 'fisica', apenasIdioma: false, ano: 2023, qtd: 10 };
  }
  if (t.includes('química')) {
    return { area: 'ciencias-natureza', materia: 'quimica', apenasIdioma: false, ano: 2023, qtd: 10 };
  }
  if (t.includes('biologia')) {
    return { area: 'ciencias-natureza', materia: 'biologia', apenasIdioma: false, ano: 2023, qtd: 10 };
  }
  if (t.includes('matemática')) {
    return { area: 'matematica', materia: '', apenasIdioma: false, ano: 2025, qtd: 10 };
  }
  if (t.includes('linguagens')) {
    return { area: 'linguagens', materia: '', apenasIdioma: false, ano: 2025, qtd: 10 };
  }
  return { area: 'misto', materia: '', apenasIdioma: false, ano: 2025, qtd: 10 };
}

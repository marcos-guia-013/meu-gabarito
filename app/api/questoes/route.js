const ENEM_DEV = 'https://api.enem.dev/v1';
const ATLAS_URL =
  'https://huggingface.co/datasets/jpjunho/atlas-enem/resolve/main/atlas-4ac58cdf878fea4a.json';
const ATLAS_BASE = 'https://huggingface.co/datasets/jpjunho/atlas-enem/resolve/main';
const MARITACA_BASE = 'https://huggingface.co/datasets/maritaca-ai/enem/raw/main';
const HF_FILTER = 'https://datasets-server.huggingface.co/filter';

const AREAS = ['linguagens', 'ciencias-humanas', 'ciencias-natureza', 'matematica'];
const AREA_SIGLA = {
  linguagens: 'LC',
  'ciencias-humanas': 'CH',
  'ciencias-natureza': 'CN',
  matematica: 'MT',
};
const SIGLA_AREA = {
  LC: 'linguagens',
  CH: 'ciencias-humanas',
  CN: 'ciencias-natureza',
  MT: 'matematica',
};

// A partir de 2017 o Enem inverteu a ordem dos cadernos:
// 2017+: 1-45 LC, 46-90 CH, 91-135 CN, 136-180 MT
// 2009-2016: 1-45 CH, 46-90 CN, 91-135 LC, 136-180 MT
function faixaDaArea(ano, area) {
  if (ano >= 2017) {
    return {
      linguagens: [1, 45],
      'ciencias-humanas': [46, 90],
      'ciencias-natureza': [91, 135],
      matematica: [136, 180],
    }[area];
  }
  return {
    'ciencias-humanas': [1, 45],
    'ciencias-natureza': [46, 90],
    linguagens: [91, 135],
    matematica: [136, 180],
  }[area];
}

function areaDoIndice(ano, index) {
  if (!Number.isFinite(index) || index < 1 || index > 185) return null;
  if (ano >= 2017) {
    if (index <= 45) return 'linguagens';
    if (index <= 90) return 'ciencias-humanas';
    if (index <= 135) return 'ciencias-natureza';
    return 'matematica';
  }
  if (index <= 45) return 'ciencias-humanas';
  if (index <= 90) return 'ciencias-natureza';
  if (index <= 135) return 'linguagens';
  return 'matematica';
}

// Classificação aproximada por palavras-chave para fontes de texto
const CHAVES_CN = {
  fisica:
    /velocidade|aceleração|força|atrito|energia cinética|energia potencial|elétric|corrente|tensão|resistor|circuito|voltagem|potência|onda|frequência|comprimento de onda|som|luz|óptic|lente|espelho|refração|reflexão|calor|temperatura|termodinâmica|pressão|empuxo|gravidade|magnétic|indução|fóton|radiação|decibel|joule|watt|newton|volt|ampère|ohm|hertz/gi,
  quimica:
    /reação|estequiometr|molécul|átomo|elétron|próton|\bmol\b|massa molar|solução|soluto|concentração|diluição|ácido|alcalin|básic|\bpH\b|oxida|redução|eletroquímic|pilha|eletrólise|ligação iônica|ligação covalente|composto orgânic|hidrocarboneto|isomer|polímero|esterificação|carbono|hidrogênio|oxigênio|nitrogênio|íon|entalpia|catalisador|equilíbrio químico|destilação/gi,
  biologia:
    /célul|mitose|meiose|gene|genétic|DNA|RNA|cromossom|alelo|mutação|espécie|organismo|ecossistema|cadeia alimentar|biodiversidade|bioma|vírus|bactéria|fungo|protozoário|planta|vegetal|animal|proteína|enzima|sangue|hemácia|anticorpo|doença|vacina|soro|evolução|darwin|seleção natural|hormônio|sistema nervoso|sistema digestório|fotossíntese|respiração celular|fermentação|ecologia|poliniz|simbiose/gi,
};

const CHAVES_CH = {
  historia:
    /século|império|república|colônia|colonial|escravidão|escravo|abolição|revolução|guerra|ditadura|vargas|monarquia|feudal|idade média|renascimento|iluminismo|industrial|antiguidade|roma|grécia|egito|constituição|golpe|independência|imigrante|patrimônio histórico|memória|fascismo|nazismo|guerra fria|estado novo/gi,
  geografia:
    /território|relevo|clima|chuva|bioma|floresta|cerrado|amazônia|caatinga|solo|erosão|bacia hidrográfica|rio|urbanização|êxodo rural|migração|fronteira|globalização|indústria|agronegócio|agricultura|latitude|longitude|mapa|cartograf|escala|população|demograf|energia renovável|desmatamento|placa tectônica|terremoto|ilha de calor|geopolític/gi,
  filosofia:
    /aristóteles|platão|sócrates|kant|descartes|nietzsche|hume|locke|rousseau|hobbes|maquiavel|espinosa|foucault|habermas|arendt|ética|moral|razão|conhecimento|epistemolog|metafísic|empirismo|racionalismo|contrato social|virtude|verdade|estética|existencial|filósof/gi,
  sociologia:
    /durkheim|weber|marx|bourdieu|bauman|sociedade|classe social|desigualdade|cidadania|movimento social|cultura|identidade|preconceito|racismo|gênero|trabalho|alienação|instituição|estado|democracia|mídia|consumo|fato social|estratificação|direitos humanos|violência simbólica|sociólog/gi,
};

const CHAVES_MAT = {
  geometria:
    /triângulo|quadrado|retângulo|círculo|circunferência|esfera|cilindro|cone|prisma|pirâmide|paralelepípedo|volume|área|perímetro|ângulo|graus|raio|diâmetro|hipotenusa|seno|cosseno|polígono|aresta|vértice/gi,
  estatistica:
    /média|mediana|moda|desvio|variância|probabilidade|gráfico|tabela|frequência|porcentagem|percentual|pesquisa|amostra|chance|aleatóri|sorteio/gi,
  algebra:
    /função|equação|inequação|parábola|logaritmo|exponencial|sequência|progressão|razão|proporção|escala|regra de três|juros|fórmula|expressão algébrica|polinômio|sistema linear/gi,
};

function classificarMateria(area, texto) {
  const mapa =
    area === 'ciencias-natureza'
      ? CHAVES_CN
      : area === 'ciencias-humanas'
        ? CHAVES_CH
        : area === 'matematica'
          ? CHAVES_MAT
          : null;
  if (!mapa) return '';
  const ranked = Object.entries(mapa)
    .map(([m, regex]) => {
      regex.lastIndex = 0;
      return [m, (texto.match(regex) || []).length];
    })
    .sort((a, b) => b[1] - a[1]);
  if (ranked[0][1] === 0) return '';
  if (ranked.length > 1 && ranked[0][1] === ranked[1][1]) return '';
  return ranked[0][0];
}

function classificarDificuldadeTRI(bRaw) {
  const b = Number(bRaw);
  if (!Number.isFinite(b) || bRaw === '' || bRaw === null) return '';
  if (b < 0.5) return 'facil';
  if (b < 1.5) return 'media';
  return 'dificil';
}

function embaralhar(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Cache em memória do catálogo Atlas ENEM (evita rebaixar 3.7MB a cada requisição)
let atlasCache = null;
let atlasCacheAt = 0;
const ATLAS_TTL_MS = 6 * 60 * 60 * 1000;

async function getAtlasCatalog() {
  if (atlasCache && Date.now() - atlasCacheAt < ATLAS_TTL_MS) {
    return atlasCache;
  }
  const r = await fetch(ATLAS_URL, { next: { revalidate: 86400 } });
  if (!r.ok) throw new Error('O Atlas ENEM (HuggingFace) não respondeu agora.');
  const json = await r.json();
  atlasCache = json;
  atlasCacheAt = Date.now();
  return json;
}

function normalizarAplicacaoAtlas(aplicacaoDesejada, disponiveis) {
  if (aplicacaoDesejada === 'Reaplicação') {
    return disponiveis.find(a => /Reaplicação|Segunda aplicação|PPL/i.test(a)) || 'Regular';
  }
  return disponiveis.find(a => a === 'Regular') || disponiveis[0];
}

const CORES_PREFERIDAS = ['AZUL', 'AMARELA', 'BRANCA', 'ROSA', 'CINZA', 'VERDE'];

function escolherCorCanonica({ ano, appEscolhida, day, rows, cadernos, recortes }) {
  const contagem = new Map();
  for (const r of rows) {
    if (r[0] !== String(ano) || r[20] !== appEscolhida) continue;
    const diaRow =
      ano >= 2017
        ? r[2] === 'LC' || r[2] === 'CH'
          ? '1'
          : '2'
        : r[2] === 'CH' || r[2] === 'CN'
          ? '1'
          : '2';
    if (diaRow !== day) continue;
    const cor = r[14];
    const cadernoId = cadernos[`${ano}|${appEscolhida}|${day}|${cor}`]?.id;
    const filesInfo = cadernoId ? recortes[cadernoId]?.[String(r[1])] : null;
    if (!filesInfo || !filesInfo.length) continue;
    const set = contagem.get(cor) || new Set();
    set.add(`${r[2]}|${r[1]}`);
    contagem.set(cor, set);
  }

  let melhorCor = null;
  let melhorQtd = -1;
  for (const [cor, set] of contagem.entries()) {
    const prefAtual = CORES_PREFERIDAS.indexOf(cor);
    const prefMelhor = melhorCor ? CORES_PREFERIDAS.indexOf(melhorCor) : 99;
    if (
      set.size > melhorQtd ||
      (set.size === melhorQtd && (prefAtual === -1 ? 99 : prefAtual) < (prefMelhor === -1 ? 99 : prefMelhor))
    ) {
      melhorCor = cor;
      melhorQtd = set.size;
    }
  }
  return melhorCor;
}

export function filtrarAtlasCatalogo(
  catalog,
  { ano, area, aplicacao = 'Regular', lingua = 'ingles', dificuldade = '', materia = '', apenasIdioma = false }
) {
  const habilidades = catalog.dados?.[0] || [];
  const rows = catalog.dados?.[1] || [];
  const cadernos = catalog.cadernos || {};
  const recortes = catalog.recortes || {};

  const appsDoAno = [
    ...new Set(
      rows
        .filter(r => r[0] === String(ano) && !String(r[20] || '').startsWith('Mesmas'))
        .map(r => r[20])
    ),
  ];
  if (!appsDoAno.length) return [];

  const appEscolhida = normalizarAplicacaoAtlas(aplicacao, appsDoAno);
  const areasAlvo = apenasIdioma ? ['linguagens'] : area === 'misto' ? AREAS : [area];
  const siglasAlvo = new Set(areasAlvo.map(a => AREA_SIGLA[a]));
  const langCode = lingua === 'espanhol' ? '1' : '0';

  // Escolhe UMA cor canônica por dia para evitar misturar cores e repetir números de questão
  const corPorDia = {
    '1': escolherCorCanonica({ ano, appEscolhida, day: '1', rows, cadernos, recortes }),
    '2': escolherCorCanonica({ ano, appEscolhida, day: '2', rows, cadernos, recortes }),
  };

  const seenItem = new Set();
  const seenPos = new Set();
  const out = [];

  for (const r of rows) {
    if (r[0] !== String(ano)) continue;
    if (r[20] !== appEscolhida) continue;
    if (!siglasAlvo.has(r[2])) continue;
    if (String(r[9]) === '1') continue; // ignora anuladas
    const gabarito = String(r[4] || '').trim().toUpperCase();
    if (!/^[A-E]$/.test(gabarito)) continue;

    // Filtro de língua estrangeira nas primeiras 5 questões de LC
    const itemLang = String(r[16] ?? '');
    if (apenasIdioma) {
      if (itemLang !== langCode) continue;
    } else if (itemLang !== '' && itemLang !== langCode) {
      continue;
    }

    const day =
      ano >= 2017
        ? r[2] === 'LC' || r[2] === 'CH'
          ? '1'
          : '2'
        : r[2] === 'CH' || r[2] === 'CN'
          ? '1'
          : '2';
    const corCanonica = corPorDia[day];
    if (corCanonica && r[14] !== corCanonica) continue;

    const codigoItem = String(r[3]);
    const qNum = String(r[1]);
    const areaReal = SIGLA_AREA[r[2]];
    const dedupItem = `${codigoItem}|${itemLang}`;
    const dedupPos = `${areaReal}|${qNum}`;
    if (seenItem.has(dedupItem) || seenPos.has(dedupPos)) continue;

    const cor = r[14];
    const cadernoId = cadernos[`${ano}|${appEscolhida}|${day}|${cor}`]?.id;
    const filesInfo = cadernoId ? recortes[cadernoId]?.[qNum] : null;
    if (!filesInfo || !filesInfo.length) continue;

    // Se houver 2 recortes (inglês e espanhol na mesma posição), escolhe pelo índice oficial
    let chosenFiles = filesInfo;
    if (filesInfo.length === 2 && itemLang !== '') {
      const idx = Number(itemLang);
      chosenFiles = [filesInfo[idx] || filesInfo[0]];
    }

    const dif = classificarDificuldadeTRI(r[12]);
    if (dificuldade && dif !== dificuldade) continue;

    const habIdx = Number(r[8]);
    const habTexto = habilidades[habIdx] || '';
    const mat =
      itemLang === '0'
        ? 'ingles'
        : itemLang === '1'
          ? 'espanhol'
          : classificarMateria(areaReal, habTexto);

    if (materia && materia !== 'ingles' && materia !== 'espanhol' && mat !== materia) continue;
    if ((materia === 'ingles' || materia === 'espanhol') && mat !== materia) continue;

    seenItem.add(dedupItem);
    seenPos.add(dedupPos);

    const hitNum = Number(r[18]);
    const triB = Number(r[12]);
    const compNum = r[5];
    const habNum = r[7];

    out.push({
      id: `${ano}-${appEscolhida}-${qNum}-${codigoItem}`,
      index: Number(qNum),
      year: ano,
      area: areaReal,
      materia: mat,
      aplicacao: appEscolhida,
      fonte: 'atlas',
      fonteLabel: 'Atlas ENEM · Caderno Oficial INEP',
      cor,
      context: '',
      alternativesIntroduction: '',
      files: chosenFiles.map(f => `${ATLAS_BASE}/${cadernoId}/${f.file}`),
      isCrop: true,
      alternatives: ['A', 'B', 'C', 'D', 'E'].map(letter => ({
        letter,
        text: '',
        file: null,
      })),
      correctAlternative: gabarito,
      dificuldade: dif,
      triB: Number.isFinite(triB) && r[12] !== '' ? Number(triB.toFixed(2)) : null,
      taxaAcerto: Number.isFinite(hitNum) && r[18] !== '' ? Number(hitNum.toFixed(1)) : null,
      competencia:
        compNum && habNum ? `Competência ${compNum} · Habilidade ${habNum}` : '',
      habilidadeTexto: habTexto,
      descricaoAcessivel: [],
    });
  }

  return out;
}

async function buscarAtlas(params) {
  const catalog = await getAtlasCatalog();
  return filtrarAtlasCatalogo(catalog, params);
}

async function buscarEnemDev({ ano, area, lingua, materia, apenasIdioma = false }) {
  const areasAlvo = apenasIdioma ? ['linguagens'] : area === 'misto' ? AREAS : [area];

  const resultados = await Promise.all(
    areasAlvo.map(async a => {
      const [ini, fim] = faixaDaArea(ano, a);
      const offset = apenasIdioma && ano >= 2017 ? 1 : a === 'linguagens' && ano >= 2017 ? 1 : Math.max(1, ini);
      const limit = apenasIdioma ? 10 : a === 'linguagens' ? 50 : 48;
      const url = `${ENEM_DEV}/exams/${ano}/questions?offset=${offset}&limit=${limit}&language=${lingua}`;
      const r = await fetch(url, { next: { revalidate: 86400 } });
      if (!r.ok) {
        throw new Error('O enem.dev não respondeu. Tente outra fonte ou espere um minuto.');
      }
      const data = await r.json();
      const raw = data.questions || [];
      const lista = [];

      for (const q of raw) {
        if (!q.correctAlternative || !/^[A-E]$/.test(q.correctAlternative)) continue;
        const dentroFaixa = q.index >= ini && q.index <= fim;
        if (!dentroFaixa && q.discipline !== a) continue;
        if (apenasIdioma) {
          if (q.language !== lingua) continue;
        } else if (q.language && q.language !== lingua) {
          continue;
        }

        const textoCompleto = [
          q.context,
          q.alternativesIntroduction,
          ...(q.alternatives || []).map(x => x.text),
        ]
          .filter(Boolean)
          .join(' ');
        const mat =
          q.language === 'ingles' || q.language === 'espanhol'
            ? q.language
            : classificarMateria(a, textoCompleto);

        lista.push({
          id: `${ano}-enemdev-${q.index}`,
          index: q.index,
          year: ano,
          area: a,
          materia: mat,
          aplicacao: 'Regular',
          fonte: 'enemdev',
          fonteLabel: 'enem.dev',
          cor: '',
          context: q.context || '',
          alternativesIntroduction: q.alternativesIntroduction || '',
          files: q.files || [],
          isCrop: false,
          alternatives: (q.alternatives || []).map(alt => ({
            letter: alt.letter,
            text: alt.text || '',
            file: alt.file || null,
          })),
          correctAlternative: q.correctAlternative,
          dificuldade: '',
          triB: null,
          taxaAcerto: null,
          competencia: '',
          habilidadeTexto: '',
          descricaoAcessivel: [],
        });
      }
      return lista;
    })
  );

  const todos = resultados.flat();
  const uniq = [...new Map(todos.map(q => [q.id, q])).values()];
  if (materia && !apenasIdioma) {
    return uniq.filter(q => q.materia === materia);
  }
  return uniq;
}

function splitPlaceholdersMaritaca(text, figs) {
  let figIdx = 0;
  const parts = String(text || '').split('[[placeholder]]');
  let out = '';
  for (let i = 0; i < parts.length; i++) {
    out += parts[i];
    if (i < parts.length - 1 && figs[figIdx]) {
      out += `\n![Imagem da questão](${figs[figIdx]})\n`;
      figIdx++;
    }
  }
  return { text: out.trim(), used: figIdx };
}

// Os arquivos JSONL da Maritaca (2022–2024) contêm apenas 180 questões com Q1–Q5 em Inglês (sem Espanhol).
export function filtrarMaritacaLinhas(
  lines,
  { ano, area, materia = '', lingua = 'ingles', apenasIdioma = false }
) {
  if (![2022, 2023, 2024].includes(ano)) return [];
  if (apenasIdioma && lingua === 'espanhol') return [];

  const LETTERS = ['A', 'B', 'C', 'D', 'E'];
  const areasAlvo = new Set(apenasIdioma ? ['linguagens'] : area === 'misto' ? AREAS : [area]);
  const out = [];

  for (const line of lines) {
    let item;
    try {
      item = typeof line === 'string' ? JSON.parse(line) : line;
    } catch {
      continue;
    }
    const index = Number(String(item.id || '').replace(/\D/g, ''));
    const a = areaDoIndice(ano, index);
    if (!a || !areasAlvo.has(a)) continue;

    const ehLinguaEstrangeira = ano >= 2017 && index >= 1 && index <= 5;
    if (apenasIdioma) {
      if (!ehLinguaEstrangeira) continue;
    } else if (lingua === 'espanhol' && ehLinguaEstrangeira) {
      // Nunca devolver questões de Inglês quando o estudante pediu Espanhol
      continue;
    }

    const label = String(item.label || '').trim().toUpperCase();
    if (!/^[A-E]$/.test(label)) continue;
    const altsRaw = item.alternatives || [];
    if (altsRaw.length !== 5) continue;

    const figs = item.figures || [];
    const altPlaceholderCount = altsRaw.filter(t => String(t).includes('[[placeholder]]')).length;
    const qFigs = figs.slice(0, Math.max(0, figs.length - altPlaceholderCount));
    const altFigs = figs.slice(Math.max(0, figs.length - altPlaceholderCount));

    const { text: contextoComImagens, used } = splitPlaceholdersMaritaca(item.question, qFigs);
    const extras = qFigs.slice(used);

    let altFigIdx = 0;
    const alternatives = altsRaw.map((t, i) => {
      const str = String(t || '').trim();
      const hasPh = str.includes('[[placeholder]]');
      const file = hasPh ? altFigs[altFigIdx++] || null : null;
      return {
        letter: LETTERS[i],
        text: str.replace(/\[\[placeholder\]\]/g, '').trim(),
        file,
      };
    });

    const textoCompleto = [item.question, ...altsRaw].join(' ');
    const mat = ehLinguaEstrangeira ? 'ingles' : classificarMateria(a, textoCompleto);
    if (materia && !apenasIdioma && mat !== materia) continue;

    out.push({
      id: `${ano}-maritaca-${index}`,
      index,
      year: ano,
      area: a,
      materia: mat,
      aplicacao: 'Regular',
      fonte: 'maritaca',
      fonteLabel: 'Maritaca ENEM (HuggingFace)',
      cor: '',
      context: contextoComImagens,
      alternativesIntroduction: '',
      files: extras,
      isCrop: false,
      alternatives,
      correctAlternative: label,
      dificuldade: '',
      triB: null,
      taxaAcerto: null,
      competencia: '',
      habilidadeTexto: '',
      descricaoAcessivel: item.description || [],
    });
  }
  return out;
}

async function buscarMaritaca(params) {
  if (![2022, 2023, 2024].includes(params.ano)) return [];
  if (params.apenasIdioma && params.lingua === 'espanhol') return [];
  const r = await fetch(`${MARITACA_BASE}/${params.ano}.jsonl`, { next: { revalidate: 86400 } });
  if (!r.ok) throw new Error('O dataset Maritaca (HuggingFace) não respondeu agora.');
  const raw = await r.text();
  const lines = raw.split('\n').filter(Boolean);
  return filtrarMaritacaLinhas(lines, params);
}

async function buscarEnemChallenge({ ano, area, materia, apenasIdioma = false }) {
  if (ano < 2009 || ano > 2017) return [];
  if (apenasIdioma) return []; // ENEM Challenge não identifica com precisão o idioma estrangeiro
  const where = encodeURIComponent(`"exam_year"='${ano}'`);
  const fetchPage = async offset => {
    const url = `${HF_FILTER}?dataset=eduagarcia/enem_challenge&config=default&split=train&where=${where}&offset=${offset}&length=100`;
    const r = await fetch(url, { next: { revalidate: 86400 } });
    if (!r.ok) throw new Error('O dataset ENEM Challenge (HuggingFace) não respondeu agora.');
    return r.json();
  };

  const p1 = await fetchPage(0);
  let rows = p1.rows || [];
  if ((p1.num_rows_total || 0) > 100) {
    const p2 = await fetchPage(100);
    rows = rows.concat(p2.rows || []);
  }

  const areasAlvo = new Set(area === 'misto' ? AREAS : [area]);
  const out = [];

  for (const wrapper of rows) {
    const row = wrapper.row;
    if (!row || row.nullified) continue;
    const index = Number(row.question_number);
    const a = areaDoIndice(ano, index);
    if (!a || !areasAlvo.has(a)) continue;
    const label = String(row.answerKey || '').trim().toUpperCase();
    if (!/^[A-E]$/.test(label)) continue;
    const labels = row.choices?.label || [];
    const texts = row.choices?.text || [];
    if (texts.length !== 5) continue;

    const textoCompleto = [row.question, ...texts].join(' ');
    const mat = classificarMateria(a, textoCompleto);
    if (materia && mat !== materia) continue;

    out.push({
      id: `${ano}-hf-${index}`,
      index,
      year: ano,
      area: a,
      materia: mat,
      aplicacao: 'Regular',
      fonte: 'hf-challenge',
      fonteLabel: 'ENEM Challenge (HuggingFace)',
      cor: '',
      context: row.question || '',
      alternativesIntroduction: '',
      files: [],
      isCrop: false,
      alternatives: texts.map((t, i) => ({
        letter: labels[i] || ['A', 'B', 'C', 'D', 'E'][i],
        text: String(t || '').trim(),
        file: null,
      })),
      correctAlternative: label,
      dificuldade: '',
      triB: null,
      taxaAcerto: null,
      competencia: '',
      habilidadeTexto: '',
      descricaoAcessivel: [],
    });
  }
  return out;
}

export function ordemDasFontes({
  ano,
  fonte,
  area = '',
  materia = '',
  dificuldade = '',
  aplicacao = 'Regular',
  lingua = 'ingles',
  apenasIdioma = false,
}) {
  if (fonte && fonte !== 'auto') return [fonte];

  const disponiveis = [];
  if (ano >= 2016 && ano <= 2025) disponiveis.push('atlas');
  if (ano >= 2022 && ano <= 2024) disponiveis.push('maritaca');
  if (ano >= 2009 && ano <= 2023) disponiveis.push('enemdev');
  if (ano >= 2009 && ano <= 2017) disponiveis.push('hf-challenge');

  // Se o usuário pediu apenas questões de idioma estrangeiro, prioriza fontes que identificam o idioma com certeza
  if (apenasIdioma) {
    const preferLang =
      lingua === 'espanhol'
        ? ['atlas', 'enemdev']
        : ['atlas', 'enemdev', 'maritaca'];
    return preferLang.filter(f => disponiveis.includes(f));
  }

  // Se pediu Espanhol em Linguagens/Misto, evita Maritaca (só tem Inglês) na prioridade
  const ehLinguagensComEspanhol =
    lingua === 'espanhol' && (area === 'linguagens' || area === 'misto');

  // Se o usuário pediu dificuldade TRI ou Reaplicação, prioriza o Atlas ENEM
  if ((dificuldade || aplicacao === 'Reaplicação') && disponiveis.includes('atlas')) {
    return ['atlas', ...disponiveis.filter(f => f !== 'atlas')];
  }

  // Se pediu matéria específica (ex.: Física, História), fontes de texto classificam melhor
  if (materia && materia !== 'ingles' && materia !== 'espanhol') {
    const preferText = ['enemdev', 'maritaca', 'hf-challenge', 'atlas'];
    return preferText.filter(f => disponiveis.includes(f));
  }

  if (ehLinguagensComEspanhol) {
    return ['atlas', 'enemdev', 'maritaca'].filter(f => disponiveis.includes(f));
  }

  // Padrão inteligente: provas mais recentes (2025/2024) no Atlas oficial INEP (com TRI + taxa de acerto),
  // e 2009–2023 com enem.dev primeiro (texto leve + fallback automático)
  if (ano >= 2024) {
    return ['atlas', 'maritaca'].filter(f => disponiveis.includes(f));
  }
  return ['enemdev', 'atlas', 'maritaca', 'hf-challenge'].filter(f => disponiveis.includes(f));
}

export async function GET(req) {
  const p = new URL(req.url).searchParams;
  const ano = Number(p.get('ano'));
  const area = p.get('area') || 'ciencias-natureza';
  const materiaParam = p.get('materia') || '';
  const fonte = p.get('fonte') || 'auto';
  const aplicacao = p.get('aplicacao') || 'Regular';
  const linguaParam = p.get('lingua') === 'espanhol' ? 'espanhol' : 'ingles';
  const apenasIdiomaParam = p.get('apenasIdioma') === '1' || p.get('apenasIdioma') === 'true';
  const materiaEhIdioma =
    area === 'linguagens' && (materiaParam === 'ingles' || materiaParam === 'espanhol');
  const apenasIdioma = apenasIdiomaParam || materiaEhIdioma;
  const lingua = materiaEhIdioma ? materiaParam : linguaParam;
  const materia = materiaEhIdioma ? '' : materiaParam;
  const dificuldade = p.get('dificuldade') || '';
  const qtd = Math.min(45, Math.max(1, Number(p.get('qtd')) || 10));

  if (!(ano >= 2009 && ano <= 2025)) {
    return Response.json({ erro: 'Ano inválido. Escolha entre 2009 e 2025.' }, { status: 400 });
  }
  if (area !== 'misto' && !AREAS.includes(area)) {
    return Response.json({ erro: 'Área inválida.' }, { status: 400 });
  }

  const fila = ordemDasFontes({
    ano,
    fonte,
    area,
    materia,
    dificuldade,
    aplicacao,
    lingua,
    apenasIdioma,
  });
  const erros = [];

  for (let i = 0; i < fila.length; i++) {
    const f = fila[i];
    try {
      let lista = [];
      if (f === 'atlas') {
        lista = await buscarAtlas({
          ano,
          area,
          aplicacao,
          lingua,
          dificuldade,
          materia,
          apenasIdioma,
        });
      } else if (f === 'enemdev') {
        lista = await buscarEnemDev({ ano, area, lingua, materia, apenasIdioma });
      } else if (f === 'maritaca') {
        lista = await buscarMaritaca({ ano, area, materia, lingua, apenasIdioma });
      } else if (f === 'hf-challenge') {
        lista = await buscarEnemChallenge({ ano, area, materia, apenasIdioma });
      }

      if (lista.length > 0) {
        const embaralhada = embaralhar(lista);
        const avisos = [];
        if (i > 0) {
          avisos.push(
            `A fonte principal não retornou questões para esse filtro; usando ${lista[0].fonteLabel}.`
          );
        }
        if (f === 'atlas' && materia && materia !== 'ingles' && materia !== 'espanhol') {
          avisos.push(
            'Filtro de matéria no Atlas ENEM é aproximado (baseado na descrição oficial da habilidade INEP).'
          );
        }
        if (
          f === 'maritaca' &&
          lingua === 'espanhol' &&
          !apenasIdioma &&
          (area === 'linguagens' || area === 'misto')
        ) {
          avisos.push(
            'O dataset Maritaca não possui questões de Espanhol; as questões de Inglês (Q1–Q5) foram omitidas.'
          );
        }
        return Response.json({
          questoes: embaralhada.slice(0, qtd),
          totalDisponivel: lista.length,
          fonteUsada: f,
          fonteLabel: lista[0].fonteLabel,
          aplicacaoUsada: lista[0].aplicacao || aplicacao,
          corCaderno: lista[0].cor || '',
          fallback: i > 0,
          aviso: avisos.join(' '),
        });
      }
      erros.push(`${f}: nenhuma questão para este filtro`);
    } catch (e) {
      erros.push(`${f}: ${e.message}`);
    }
  }

  return Response.json(
    {
      erro:
        'Não encontramos questões para essa combinação de filtros agora. Tente mudar a fonte, o ano ou remover o filtro de matéria/dificuldade.',
      detalhes: erros,
    },
    { status: 404 }
  );
}

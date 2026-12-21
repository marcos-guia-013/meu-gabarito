import { normalizarQuestoes } from '../normalize.js';
import { AREAS } from '../enemUtils.js';

const ATLAS_URL =
  'https://huggingface.co/datasets/jpjunho/atlas-enem/resolve/main/atlas-4ac58cdf878fea4a.json';
const ATLAS_BASE =
  'https://huggingface.co/datasets/jpjunho/atlas-enem/resolve/main';

let cache = null;
let cacheAt = 0;

function classificarMateriaAtlas(area, texto) {
  const grupos = {
    'ciencias-natureza': {
      fisica: /velocidade|força|energia|elétric|corrente|tensão|onda|luz|calor|temperatura|pressão|gravidade|magnétic/gi,
      quimica: /reação|molécul|átomo|ácido|base|ph|oxida|redução|composto|carbono|hidrocarboneto|polímero/gi,
      biologia: /célul|gene|DNA|RNA|espécie|ecossistema|bactéria|vacina|evolução|fotossíntese|proteína|hormônio/gi,
    },
  };
  const mapa = grupos[area];
  if (!mapa) return '';
  const ranked = Object.entries(mapa).map(([key, regex]) => [key, (String(texto).match(regex) || []).length])
    .sort((a, b) => b[1] - a[1]);
  if (!ranked[0][1] || ranked.length > 1 && ranked[0][1] === ranked[1][1]) return '';
  return ranked[0][0];
}

export async function buscarCatalogo(fetchImpl = fetch) {
  if (cache && Date.now() - cacheAt < 6 * 60 * 60 * 1000) return cache;
  const r = await fetchImpl(ATLAS_URL, { next: { revalidate: 86400 } });
  if (!r.ok) throw new Error('O Atlas ENEM (HuggingFace) não respondeu agora.');
  cache = await r.json();
  cacheAt = Date.now();
  return cache;
}

export function filtrarAtlasCatalogo(catalog, params) {
  const { ano, area, aplicacao = 'Regular', lingua = 'ingles', dificuldade = '', materia = '', apenasIdioma = false } = params;
  const habilidades = catalog.dados?.[0] || [];
  const rows = catalog.dados?.[1] || [];
  const cadernos = catalog.cadernos || {};
  const recortes = catalog.recortes || {};
  const apps = [...new Set(rows.filter(r => r[0] === String(ano)).map(r => r[20]))];
  if (!apps.length) return [];
  const appEscolhida =
    aplicacao === 'Reaplicação'
      ? apps.find(a => /Reaplicação|Segunda aplicação|PPL/i.test(a)) || 'Regular'
      : apps.find(a => a === 'Regular') || apps[0];
  const langCode = lingua === 'espanhol' ? '1' : '0';
  const areasAlvo = apenasIdioma ? ['linguagens'] : area === 'misto' ? AREAS : [area];
  const sigla = { linguagens: 'LC', 'ciencias-humanas': 'CH', 'ciencias-natureza': 'CN', matematica: 'MT' };
  const siglas = new Set(areasAlvo.map(a => sigla[a]));
  const seen = new Set();
  const out = [];

  for (const r of rows) {
    if (r[0] !== String(ano) || r[20] !== appEscolhida || !siglas.has(r[2])) continue;
    if (String(r[9]) === '1') continue;
    const gabarito = String(r[4] || '').trim().toUpperCase();
    if (!/^[A-E]$/.test(gabarito)) continue;
    const itemLang = String(r[16] ?? '');
    if (apenasIdioma) {
      if (itemLang !== langCode) continue;
    } else if (itemLang !== '' && itemLang !== langCode) {
      continue;
    }

    const day = ano >= 2017
      ? r[2] === 'LC' || r[2] === 'CH' ? '1' : '2'
      : r[2] === 'CH' || r[2] === 'CN' ? '1' : '2';
    const cor = r[14];
    const qNum = String(r[1]);
    const cadernoId = cadernos[`${ano}|${appEscolhida}|${day}|${cor}`]?.id;
    const filesInfo = cadernoId ? recortes[cadernoId]?.[qNum] : null;
    if (!filesInfo?.length) continue;
    const key = `${r[3]}|${itemLang}|${r[1]}`;
    if (seen.has(key)) continue;

    let chosenFiles = filesInfo;
    if (filesInfo.length === 2 && itemLang !== '') {
      chosenFiles = [filesInfo[Number(itemLang)] || filesInfo[0]];
    }
    let mat = itemLang === '0' ? 'ingles' : itemLang === '1' ? 'espanhol' : '';
    if (!mat) {
      const habTexto = habilidades[Number(r[8])] || '';
      mat = classificarMateriaAtlas(
        { LC: 'linguagens', CH: 'ciencias-humanas', CN: 'ciencias-natureza', MT: 'matematica' }[r[2]],
        habTexto
      );
    }
    if (materia === 'ingles' || materia === 'espanhol') {
      if (mat !== materia) continue;
    } else if (materia && mat !== materia) {
      continue;
    }

    const b = Number(r[12]);
    const dif = !Number.isFinite(b) || r[12] === '' ? '' : b < 0.5 ? 'facil' : b < 1.5 ? 'media' : 'dificil';
    if (dificuldade && dif !== dificuldade) continue;
    seen.add(key);

    out.push({
      id: `${ano}-${appEscolhida}-${qNum}-${r[3]}`,
      index: Number(qNum),
      year: ano,
      area: { LC: 'linguagens', CH: 'ciencias-humanas', CN: 'ciencias-natureza', MT: 'matematica' }[r[2]],
      materia: mat,
      aplicacao: appEscolhida,
      fonte: 'atlas',
      fonteLabel: 'Atlas ENEM · Caderno Oficial INEP',
      cor,
      context: '',
      alternativesIntroduction: '',
      files: chosenFiles.map(f => `${ATLAS_BASE}/${cadernoId}/${f.file}`),
      isCrop: true,
      alternatives: ['A', 'B', 'C', 'D', 'E'].map(letter => ({ letter, text: '', file: null })),
      correctAlternative: gabarito,
      dificuldade: dif,
      triB: Number.isFinite(b) && r[12] !== '' ? Number(b.toFixed(2)) : null,
      taxaAcerto: null,
      competencia: '',
      habilidadeTexto: '',
      descricaoAcessivel: [],
    });
  }
  return normalizarQuestoes(out, { year: ano, institution: 'INEP', examType: 'ENEM', sourceId: 'atlas' });
}

export async function buscarAtlas(params, fetchImpl = fetch) {
  return filtrarAtlasCatalogo(await buscarCatalogo(fetchImpl), params);
}

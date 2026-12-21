import { normalizarQuestoes } from '../normalize.js';
import { AREAS, areaDoIndice } from '../enemUtils.js';

const MARITACA_BASE = 'https://huggingface.co/datasets/maritaca-ai/enem/raw/main';

export function filtrarMaritacaLinhas(lines, params) {
  const { ano, area, materia = '', lingua = 'ingles', apenasIdioma = false } = params;
  if (![2022, 2023, 2024].includes(ano)) return [];
  if (apenasIdioma && lingua === 'espanhol') return [];

  const letters = ['A', 'B', 'C', 'D', 'E'];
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
    const alvo = areaDoIndice(ano, index);
    if (!alvo || !areasAlvo.has(alvo)) continue;
    if (ano >= 2017 && index >= 1 && index <= 5) {
      if (apenasIdioma) {
        if (lingua !== 'ingles') continue;
      } else if (lingua === 'espanhol') {
        continue;
      }
    }

    const label = String(item.label || '').trim().toUpperCase();
    const alts = item.alternatives || [];
    if (!/^[A-E]$/.test(label) || alts.length !== 5) continue;

    const mat = ano >= 2017 && index >= 1 && index <= 5 ? 'ingles' : '';
    if (materia && !apenasIdioma && mat !== materia) continue;

    out.push({
      id: `${ano}-maritaca-${index}`,
      index,
      year: ano,
      area: alvo,
      materia: mat,
      aplicacao: 'Regular',
      fonte: 'maritaca',
      fonteLabel: 'Maritaca ENEM (HuggingFace)',
      cor: '',
      context: item.question || '',
      alternativesIntroduction: '',
      files: item.figures || [],
      isCrop: false,
      alternatives: alts.map((text, i) => ({
        letter: letters[i],
        text: String(text || '').replace(/\[\[placeholder\]\]/g, '').trim(),
        file: null,
      })),
      correctAlternative: label,
      dificuldade: '',
      triB: null,
      taxaAcerto: null,
      competencia: '',
      habilidadeTexto: '',
      descricaoAcessivel: item.description || [],
    });
  }
  return normalizarQuestoes(out, { year: ano, institution: 'INEP', examType: 'ENEM', sourceId: 'maritaca' });
}

export async function buscarMaritaca(params, fetchImpl = fetch) {
  if (![2022, 2023, 2024].includes(params.ano)) return [];
  if (params.apenasIdioma && params.lingua === 'espanhol') return [];
  const r = await fetchImpl(`${MARITACA_BASE}/${params.ano}.jsonl`, { next: { revalidate: 86400 } });
  if (!r.ok) throw new Error('O dataset Maritaca (HuggingFace) não respondeu agora.');
  const raw = await r.text();
  return filtrarMaritacaLinhas(raw.split('\n').filter(Boolean), params);
}

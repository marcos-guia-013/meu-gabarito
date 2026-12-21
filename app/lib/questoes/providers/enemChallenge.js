import { normalizarQuestoes } from '../normalize.js';
import { AREAS, areaDoIndice } from '../enemUtils.js';

const HF_FILTER = 'https://datasets-server.huggingface.co/filter';

export async function buscarEnemChallenge(params, fetchImpl = fetch) {
  const { ano, area, materia, apenasIdioma = false } = params;
  if (ano < 2009 || ano > 2017 || apenasIdioma) return [];
  const where = encodeURIComponent(`"exam_year"='${ano}'`);
  const fetchPage = async offset => {
    const r = await fetchImpl(
      `${HF_FILTER}?dataset=eduagarcia/enem_challenge&config=default&split=train&where=${where}&offset=${offset}&length=100`,
      { next: { revalidate: 86400 } }
    );
    if (!r.ok) throw new Error('O dataset ENEM Challenge (HuggingFace) não respondeu agora.');
    return r.json();
  };

  const p1 = await fetchPage(0);
  let rows = p1.rows || [];
  if ((p1.num_rows_total || 0) > 100) rows = rows.concat((await fetchPage(100)).rows || []);

  const areasAlvo = new Set(area === 'misto' ? AREAS : [area]);
  const out = [];
  for (const wrapper of rows) {
    const row = wrapper.row;
    if (!row || row.nullified) continue;
    const index = Number(row.question_number);
    const alvo = areaDoIndice(ano, index);
    if (!alvo || !areasAlvo.has(alvo)) continue;
    const label = String(row.answerKey || '').trim().toUpperCase();
    const texts = row.choices?.text || [];
    if (!/^[A-E]$/.test(label) || texts.length !== 5) continue;

    out.push({
      id: `${ano}-hf-${index}`,
      index,
      year: ano,
      area: alvo,
      materia: '',
      aplicacao: 'Regular',
      fonte: 'hf-challenge',
      fonteLabel: 'ENEM Challenge (HuggingFace)',
      cor: '',
      context: row.question || '',
      alternativesIntroduction: '',
      files: [],
      isCrop: false,
      alternatives: texts.map((text, i) => ({
        letter: row.choices?.label?.[i] || ['A', 'B', 'C', 'D', 'E'][i],
        text: String(text || '').trim(),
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
  return normalizarQuestoes(out, { year: ano, institution: 'INEP', examType: 'ENEM', sourceId: 'hf-challenge' });
}

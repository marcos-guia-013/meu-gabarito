import { normalizarQuestoes } from '../normalize.js';
import { AREAS, faixaDaArea } from '../enemUtils.js';

const ENEM_DEV = 'https://api.enem.dev/v1';

export async function buscarEnemDev(params, fetchImpl = fetch) {
  const { ano, area, lingua, materia, apenasIdioma = false } = params;
  const areasAlvo = apenasIdioma ? ['linguagens'] : area === 'misto' ? AREAS : [area];
  const resultados = [];

  for (const alvo of areasAlvo) {
    const [ini, fim] = faixaDaArea(ano, alvo);
    const offset = apenasIdioma && ano >= 2017 ? 1 : alvo === 'linguagens' && ano >= 2017 ? 1 : Math.max(1, ini);
    const limit = apenasIdioma ? 10 : alvo === 'linguagens' ? 50 : 48;
    const r = await fetchImpl(
      `${ENEM_DEV}/exams/${ano}/questions?offset=${offset}&limit=${limit}&language=${lingua}`,
      { next: { revalidate: 86400 } }
    );
    if (!r.ok) throw new Error('O enem.dev não respondeu. Tente outra fonte ou espere um minuto.');

    const data = await r.json();
    for (const q of data.questions || []) {
      if (!q.correctAlternative || !/^[A-E]$/.test(q.correctAlternative)) continue;
      const dentroFaixa = q.index >= ini && q.index <= fim;
      if (!dentroFaixa && q.discipline !== alvo) continue;
      if (apenasIdioma) {
        if (q.language !== lingua) continue;
      } else if (q.language && q.language !== lingua) {
        continue;
      }

      const materiaQuestao =
        q.language === 'ingles' || q.language === 'espanhol'
          ? q.language
          : '';

      resultados.push({
        id: `${ano}-enemdev-${q.index}`,
        index: q.index,
        year: ano,
        area: alvo,
        materia: materiaQuestao,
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
  }

  const uniq = [...new Map(resultados.map(q => [q.id, q])).values()];
  const filtered = materia && !apenasIdioma ? uniq.filter(q => q.materia === materia) : uniq;
  return normalizarQuestoes(filtered, { year: ano, institution: 'INEP', examType: 'ENEM', sourceId: 'enemdev' });
}

import { embaralhar } from '../../lib/questoes/enemUtils.js';
import { normalizarQuestoes } from '../../lib/questoes/normalize.js';
import { obterProvedor } from '../../lib/questoes/providers.js';
import { buscarAtlas } from '../../lib/questoes/providers/atlas.js';
import { buscarEnemDev } from '../../lib/questoes/providers/enemdev.js';
import {
  buscarMaritaca,
  filtrarMaritacaLinhas,
} from '../../lib/questoes/providers/maritaca.js';
import { buscarEnemChallenge } from '../../lib/questoes/providers/enemChallenge.js';

export { filtrarMaritacaLinhas };

const AREAS = ['linguagens', 'ciencias-humanas', 'ciencias-natureza', 'matematica'];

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

  if (apenasIdioma) {
    const preferidas =
      lingua === 'espanhol'
        ? ['atlas', 'enemdev']
        : ['atlas', 'enemdev', 'maritaca'];
    return preferidas.filter(f => disponiveis.includes(f));
  }

  const espanholEmLinguagens =
    lingua === 'espanhol' && (area === 'linguagens' || area === 'misto');

  if ((dificuldade || aplicacao === 'Reaplicação') && disponiveis.includes('atlas')) {
    return ['atlas', ...disponiveis.filter(f => f !== 'atlas')];
  }

  if (materia && materia !== 'ingles' && materia !== 'espanhol') {
    return ['enemdev', 'maritaca', 'hf-challenge', 'atlas']
      .filter(f => disponiveis.includes(f));
  }

  if (espanholEmLinguagens) {
    return ['atlas', 'enemdev', 'maritaca'].filter(f => disponiveis.includes(f));
  }

  if (ano >= 2024) {
    return ['atlas', 'maritaca'].filter(f => disponiveis.includes(f));
  }
  return ['enemdev', 'atlas', 'maritaca', 'hf-challenge']
    .filter(f => disponiveis.includes(f));
}

export async function GET(req) {
  const p = new URL(req.url).searchParams;
  const ano = Number(p.get('ano'));
  const area = p.get('area') || 'ciencias-natureza';
  const materiaParam = p.get('materia') || '';
  const fonte = p.get('fonte') || 'auto';
  const aplicacao = p.get('aplicacao') || 'Regular';
  const linguaParam = p.get('lingua') === 'espanhol' ? 'espanhol' : 'ingles';
  const institution = p.get('institution') || p.get('instituicao') || 'INEP';
  const examType = p.get('examType') || p.get('tipoProva') || 'ENEM';
  const apenasIdiomaParam =
    p.get('apenasIdioma') === '1' || p.get('apenasIdioma') === 'true';
  const materiaEhIdioma =
    area === 'linguagens' &&
    (materiaParam === 'ingles' || materiaParam === 'espanhol');
  const apenasIdioma = apenasIdiomaParam || materiaEhIdioma;
  const lingua = materiaEhIdioma ? materiaParam : linguaParam;
  const materia = materiaEhIdioma ? '' : materiaParam;
  const dificuldade = p.get('dificuldade') || '';
  const qtd = Math.min(45, Math.max(1, Number(p.get('qtd')) || 10));

  if (!(ano >= 2009 && ano <= 2025)) {
    return Response.json(
      { erro: 'Ano invalido. Escolha entre 2009 e 2025.' },
      { status: 400 }
    );
  }
  if (area !== 'misto' && !AREAS.includes(area)) {
    return Response.json({ erro: 'Area invalida.' }, { status: 400 });
  }
  if (institution !== 'INEP' || examType !== 'ENEM') {
    return Response.json(
      { erro: 'Este vestibular ainda nao possui um provedor ativo nesta etapa.' },
      { status: 404 }
    );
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
    const providerId = fila[i];
    try {
      let lista = [];
      const params = {
        ano,
        area,
        materia,
        lingua,
        apenasIdioma,
        aplicacao,
        dificuldade,
      };

      if (providerId === 'atlas') lista = await buscarAtlas(params);
      if (providerId === 'enemdev') lista = await buscarEnemDev(params);
      if (providerId === 'maritaca') lista = await buscarMaritaca(params);
      if (providerId === 'hf-challenge') lista = await buscarEnemChallenge(params);

      if (lista.length > 0) {
        const provedor = obterProvedor(providerId);
        const normalizada = normalizarQuestoes(lista, {
          year: ano,
          institution: provedor?.institution || 'INEP',
          examType: provedor?.examType || 'ENEM',
          sourceId: providerId,
        });
        const embaralhada = embaralhar(normalizada);
        const avisos = [];
        if (i > 0) {
          avisos.push(
            `A fonte principal nao retornou questoes para esse filtro; usando ${lista[0].fonteLabel}.`
          );
        }
        if (providerId === 'atlas' && materia) {
          avisos.push(
            'Filtro de materia no Atlas ENEM e aproximado (baseado na descricao oficial da habilidade INEP).'
          );
        }

        return Response.json({
          questoes: embaralhada.slice(0, qtd),
          totalDisponivel: lista.length,
          fonteUsada: providerId,
          fonteLabel: lista[0].fonteLabel,
          aplicacaoUsada: lista[0].aplicacao || aplicacao,
          corCaderno: lista[0].cor || '',
          fallback: i > 0,
          aviso: avisos.join(' '),
        });
      }
      erros.push(`${providerId}: nenhuma questao para este filtro`);
    } catch (e) {
      erros.push(`${providerId}: ${e.message}`);
    }
  }

  return Response.json(
    {
      erro:
        'Nao encontramos questoes para essa combinacao de filtros agora.',
      detalhes: erros,
    },
    { status: 404 }
  );
}

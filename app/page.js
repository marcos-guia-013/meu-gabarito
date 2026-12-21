'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import plano from './plano.json';
import {
  configBlocoPlano,
  consolidarSessaoNoHistorico,
  mergeErros,
  registrarQuestaoNoHistorico,
} from './lib/estudo';
import { usarEstadoSalvo } from './lib/storage';
import { br, corBloco, dia, relogio } from './lib/format';
import {
  AREA_COR,
  AREAS,
  ATALHOS_MATERIAS,
  DIF_LABEL,
  LETTERS,
} from './lib/ui';
import { Enunciado } from './components/Enunciado';
import { Redacao } from './components/Redacao';
import { TopNav } from './components/TopNav';
import { FiltrosQuestoes } from './components/FiltrosQuestoes';
import { linkAulaYouTube, QuestionCard } from './components/QuestionCard';

const ROTAS = {
  inicio: '/',
  treino: '/questoes',
  hoje: '/plano',
  redacao: '/redacao',
  progresso: '/desempenho',
  erros: '/erros',
};

const CHAVE_ERROS = 'meu-gabarito-erros';
const CHAVE_SESSAO_ATIVA = 'meu-gabarito-sessao-ativa';

export default function Pagina({ abaInicial = 'inicio', modoInicial = 'estudo' }) {
  const [aba, setAba] = useState(abaInicial);
  const [tema, setTema] = useState('light');

  // Filtros de treino
  const [ano, setAno] = useState(2025);
  const [area, setArea] = useState('ciencias-natureza');
  const [materia, setMateria] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [subtopicId, setSubtopicId] = useState('');
  const [classificationFilter, setClassificationFilter] = useState('');
  const [institutionId, setInstitutionId] = useState('inep');
  const [examId, setExamId] = useState('enem');
  const [fonte, setFonte] = useState('auto');
  const [aplicacao, setAplicacao] = useState('Regular');
  const [lingua, setLingua] = useState('ingles');
  const [dificuldade, setDificuldade] = useState('');
  const [qtd, setQtd] = useState(10);
  const [modo, setModo] = useState(modoInicial); // 'estudo' | 'simulado'
  const [verTodas, setVerTodas] = useState(false);

  // Estado da sessão
  const [qs, setQs] = useState([]);
  const [metaSessao, setMetaSessao] = useState(null);
  const [atual, setAtual] = useState(0);
  const [resp, setResp] = useState({});
  const [reveladas, setReveladas] = useState({});
  const [eliminadas, setEliminadas] = useState({});
  const sessaoAtivaRef = useRef(null);
  const [fim, setFim] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [avisoTipo, setAvisoTipo] = useState('info');
  const [seg, setSeg] = useState(0);

  // Dados salvos (compatível com chaves antigas)
  const [erros, setErros] = useState([]);
  const [filtroErro, setFiltroErro] = useState('');
  const [hist, setHist] = usarEstadoSalvo('mg-hist', []);
  const [feitos, setFeitos] = usarEstadoSalvo('mg-feitos', {});
  const [redacoes, setRedacoes] = usarEstadoSalvo('mg-redacoes', []);
  const [data, setData] = useState(plano[0].d);

  useEffect(() => {
    const h = dia();
    setData(plano.find(x => x.d >= h)?.d || plano.at(-1).d);
    try {
      setErros(JSON.parse(localStorage.getItem(CHAVE_ERROS)) || []);
    } catch {}
    const current = document.documentElement.getAttribute('data-theme');
    if (current === 'dark' || current === 'light') setTema(current);
  }, []);

  useEffect(() => {
    if (!qs.length || fim) return;
    const t = setInterval(() => setSeg(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [qs.length, fim]);

  const navegarPara = useCallback(proximaAba => {
    setAba(proximaAba);
    const rota = ROTAS[proximaAba];
    if (rota && window.location.pathname !== rota) {
      window.history.pushState({}, '', rota);
    }
  }, []);

  useEffect(() => {
    const atualizarRota = () => {
      const abaDaRota = Object.entries(ROTAS).find(
        ([, rota]) => rota === window.location.pathname
      )?.[0];
      if (abaDaRota) setAba(abaDaRota);
    };
    window.addEventListener('popstate', atualizarRota);
    return () => window.removeEventListener('popstate', atualizarRota);
  }, []);

  useEffect(() => {
    if (!qs.length || !sessaoAtivaRef.current) return;
    if (!Object.keys(resp).length) return;
    const sessao = sessaoAtivaRef.current;
    let nextHist = hist;
    qs.forEach((q, i) => {
      if (!resp[i]) return;
      nextHist = registrarQuestaoNoHistorico(nextHist, {
        sessao,
        questao: q,
        marcada: resp[i],
        segTotal: seg,
        dataStr: dia(),
      });
    });
    setHist(nextHist);

    try {
      localStorage.setItem(
        CHAVE_SESSAO_ATIVA,
        JSON.stringify({ sessao, questoes: qs, resp, seg, fim })
      );
    } catch {}
  }, [qs, resp, fim, seg, setHist]);

  useEffect(() => {
    function salvarAoSair() {
      if (!sessaoAtivaRef.current || !qs.length) return;
      try {
        localStorage.setItem(
          CHAVE_SESSAO_ATIVA,
          JSON.stringify({
            sessao: sessaoAtivaRef.current,
            questoes: qs,
            resp,
            seg,
            fim,
          })
        );
      } catch {}
    }
    window.addEventListener('beforeunload', salvarAoSair);
    return () => window.removeEventListener('beforeunload', salvarAoSair);
  }, [qs, resp, seg, fim]);

  function alternarTema() {
    const proximo = tema === 'dark' ? 'light' : 'dark';
    setTema(proximo);
    document.documentElement.setAttribute('data-theme', proximo);
    try {
      localStorage.setItem('mg-tema', proximo);
    } catch {}
  }

  const salvarErros = useCallback(l => {
    setErros(l);
    try {
      localStorage.setItem(CHAVE_ERROS, JSON.stringify(l));
    } catch {
      setAviso('O navegador não conseguiu salvar o caderno de erros.');
      setAvisoTipo('err');
    }
  }, []);

  const registrarErroSePreciso = useCallback(
    (q, marcada) => {
      if (marcada === q.correctAlternative) return;
      const item = {
        q,
        marcada: marcada || '',
        id: q.id || `${q.year}-${q.index}`,
        area: q.area,
        ano: q.year,
        nota: '',
      };
      setErros(prev => {
        const next = mergeErros(prev, [item]);
        try {
          localStorage.setItem(CHAVE_ERROS, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    []
  );

  const hoje = plano.find(x => x.d === data) || plano[0];
  const idxHoje = plano.indexOf(hoje);
  const prontosHoje = hoje.b.filter((_, i) => feitos[`${data}|${i}`]).length;

  const ativos = useMemo(
    () =>
      new Set([
        ...hist.map(h => h.data),
        ...redacoes,
        ...Object.keys(feitos)
          .filter(k => feitos[k])
          .map(k => k.split('|')[0]),
      ]),
    [hist, redacoes, feitos]
  );

  let seguidos = 0;
  {
    const d = new Date();
    if (!ativos.has(dia(d))) d.setDate(d.getDate() - 1);
    while (ativos.has(dia(d))) {
      seguidos++;
      d.setDate(d.getDate() - 1);
    }
  }

  const totalQuestoesFeitas = hist.reduce((s, h) => s + (h.total || 0), 0);
  const totalAcertos = hist.reduce((s, h) => s + (h.acertos || 0), 0);
  const totalSeg = hist.reduce((s, h) => s + (h.seg || 0), 0);

  async function comecar(overrides = {}) {
    const resetsTaxonomy = overrides.area !== undefined && overrides.subjectId === undefined;
    const overrideSubjectId = overrides.subjectId ?? (overrides.materia ? `subject:${overrides.materia}` : '');
    const cfg = {
      ano,
      area,
      materia,
      subjectId: resetsTaxonomy ? overrideSubjectId : subjectId,
      unitId: resetsTaxonomy ? '' : unitId,
      topicId: resetsTaxonomy ? '' : topicId,
      subtopicId: resetsTaxonomy ? '' : subtopicId,
      classificationFilter: resetsTaxonomy ? '' : classificationFilter,
      institutionId,
      examId,
      fonte,
      aplicacao,
      lingua,
      dificuldade,
      qtd,
      ...overrides,
    };

    if (overrides.area !== undefined) setArea(overrides.area);
    if (overrides.materia !== undefined) setMateria(overrides.materia);
    if (overrides.ano !== undefined) setAno(overrides.ano);
    if (overrides.fonte !== undefined) setFonte(overrides.fonte);
    if (overrides.lingua !== undefined) setLingua(overrides.lingua);
    if (overrides.qtd !== undefined) setQtd(overrides.qtd);
    if (resetsTaxonomy) {
      setSubjectId(overrideSubjectId);
      setUnitId('');
      setTopicId('');
      setSubtopicId('');
      setClassificationFilter('');
    }

    const apenasIdioma =
      cfg.apenasIdioma ??
      (cfg.area === 'linguagens' &&
        (cfg.materia === 'ingles' || cfg.materia === 'espanhol'));

    navegarPara('treino');
    setBuscando(true);
    setAviso(`Buscando questões de ${cfg.examId === 'enem' ? 'ENEM' : 'vestibular'}...`);
    setAvisoTipo('info');
    setQs([]);
    setMetaSessao(null);
    setAtual(0);
    setResp({});
    setReveladas({});
    setEliminadas({});
    setFim(false);
    setSeg(0);

    const params = new URLSearchParams({
      ano: String(cfg.ano),
      area: cfg.area,
      materia: cfg.materia,
      fonte: cfg.fonte,
      aplicacao: cfg.aplicacao,
      lingua: cfg.lingua,
      dificuldade: cfg.dificuldade,
      qtd: String(cfg.qtd),
      apenasIdioma: apenasIdioma ? '1' : '0',
      institutionId: cfg.institutionId,
      examId: cfg.examId,
      subjectId: cfg.subjectId,
      topicId: cfg.topicId || cfg.unitId,
      subtopicId: cfg.subtopicId,
      classificacao: cfg.classificationFilter,
    });

    try {
      const r = await fetch(`/api/questoes?${params.toString()}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.erro || 'Erro ao buscar questões.');
      setQs(d.questoes || []);
      sessaoAtivaRef.current = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        area: cfg.area,
        ano: cfg.ano,
        institutionId: cfg.institutionId,
        examId: cfg.examId,
        subjectId: cfg.subjectId,
        topicId: cfg.topicId || cfg.unitId,
        subtopicId: cfg.subtopicId,
        fonteUsada: d.fonteUsada,
        aplicacao: d.aplicacaoUsada || cfg.aplicacao,
        lingua: cfg.lingua,
        apenasIdioma,
        materia: cfg.materia,
      };
      setMetaSessao({
        fonteUsada: d.fonteUsada,
        fonteLabel: d.fonteLabel,
        totalDisponivel: d.totalDisponivel,
        fallback: d.fallback,
      });
      if (d.aviso) {
        setAviso(d.aviso);
        setAvisoTipo('warn');
      } else {
        setAviso('');
      }
    } catch (e) {
      setAviso(e.message || 'Não foi possível buscar. Confira a internet e tente de novo.');
      setAvisoTipo('err');
    } finally {
      setBuscando(false);
    }
  }

  function confirmarQuestao(idx) {
    const q = qs[idx];
    const marcada = resp[idx];
    if (!q || !marcada || reveladas[idx]) return;
    setReveladas(prev => ({ ...prev, [idx]: true }));
    registrarErroSePreciso(q, marcada);
  }

  function corrigirTudo() {
    if (!qs.length) return;
    setFim(true);
    const revAll = {};
    const novosErros = [];
    const porDif = { facil: [0, 0], media: [0, 0], dificil: [0, 0] };

    qs.forEach((q, i) => {
      revAll[i] = true;
      const ok = resp[i] === q.correctAlternative;
      if (q.dificuldade && porDif[q.dificuldade]) {
        porDif[q.dificuldade][1]++;
        if (ok) porDif[q.dificuldade][0]++;
      }
      if (!ok) {
        novosErros.push({
          q,
          marcada: resp[i] || '',
          id: q.id || `${q.year}-${q.index}`,
          area: q.area,
          ano: q.year,
          nota: '',
        });
      }
    });

    setReveladas(revAll);
    const acertosSessao = qs.filter((q, i) => resp[i] === q.correctAlternative).length;
    const sessao = sessaoAtivaRef.current;
    if (sessao) {
      setHist(prev =>
        consolidarSessaoNoHistorico(prev, {
          sessao,
          questoes: qs,
          resp,
          segTotal: seg,
          dataStr: dia(),
        })
      );
    } else {
      setHist(prev => [
        ...prev,
        { data: dia(), area, ano, acertos: acertosSessao, total: qs.length, seg, porDif },
      ]);
    }
    salvarErros(mergeErros(erros, novosErros));
    try {
      localStorage.removeItem(CHAVE_SESSAO_ATIVA);
    } catch {}
  }

  function toggleEliminada(idx, letter) {
    setEliminadas(prev => {
      const k = `${idx}|${letter}`;
      return { ...prev, [k]: !prev[k] };
    });
  }

  // Atalhos de teclado no modo focado
  useEffect(() => {
    if (aba !== 'treino' || !qs.length || verTodas) return;
    function onKey(e) {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const k = e.key.toUpperCase();
      if (LETTERS.includes(k) && !fim && !reveladas[atual]) {
        setResp(prev => ({ ...prev, [atual]: k }));
      } else if (e.key === 'ArrowRight' && atual < qs.length - 1) {
        setAtual(a => a + 1);
      } else if (e.key === 'ArrowLeft' && atual > 0) {
        setAtual(a => a - 1);
      } else if (e.key === 'Enter' && modo === 'estudo' && resp[atual] && !reveladas[atual] && !fim) {
        confirmarQuestao(atual);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function baixar() {
    const o = {};
    Object.keys(localStorage)
      .filter(k => /^(mg-|meu-gabarito)/.test(k))
      .forEach(k => (o[k] = localStorage.getItem(k)));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(o, null, 2)], { type: 'application/json' }));
    a.download = 'meu-gabarito-progresso.json';
    a.click();
  }

  async function restaurar(f) {
    try {
      const parsed = JSON.parse(await f.text());
      Object.entries(parsed).forEach(([k, v]) => {
        if (/^(mg-|meu-gabarito)/.test(k)) localStorage.setItem(k, v);
      });
      location.reload();
    } catch {
      alert('Arquivo de backup inválido.');
    }
  }

  function treinarBloco(titulo) {
    const cfg = configBlocoPlano(titulo);
    if (cfg.aba === 'redacao') {
      navegarPara('redacao');
      return;
    }
    if (cfg.aba === 'erros') {
      navegarPara('erros');
      return;
    }
    comecar(cfg);
    if (cfg.avisoInicial) {
      setAviso(cfg.avisoInicial);
      setAvisoTipo('info');
    }
  }

  const acertos = qs.filter((q, i) => resp[i] === q.correctAlternative).length;
  const errosFiltrados = filtroErro ? erros.filter(e => e.area === filtroErro) : erros;

  // Agregado por dificuldade TRI
  const difStats = useMemo(() => {
    const acc = { facil: [0, 0], media: [0, 0], dificil: [0, 0] };
    hist.forEach(h => {
      if (!h.porDif) return;
      ['facil', 'media', 'dificil'].forEach(d => {
        acc[d][0] += h.porDif[d]?.[0] || 0;
        acc[d][1] += h.porDif[d]?.[1] || 0;
      });
    });
    return acc;
  }, [hist]);


  return (
    <>
      <TopNav
        aba={aba}
        errosCount={erros.length}
        seguidos={seguidos}
        tema={tema}
        navegarPara={navegarPara}
        alternarTema={alternarTema}
      />

      <main className="container">
        {aba === 'inicio' && (
          <>
            <section className="hero">
              <div className="hero-copy">
                <span className="hero-eyebrow">Preparação gratuita · ENEM disponível</span>
                <h1>
                  Seu próximo passo <span>começa aqui.</span>
                </h1>
                <p className="hero-lead">
                  Resolva questões, acompanhe seu ritmo e transforme cada erro em um ponto de
                  partida para estudar melhor. Seu progresso fica salvo neste navegador.
                </p>
                <div className="hero-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    onClick={() => comecar({ ano: 2025, area: 'ciencias-natureza', materia: '' })}
                  >
                    Começar um treino
                  </button>
                  <button
                    type="button"
                    className="btn btn-lg"
                    onClick={() => navegarPara('hoje')}
                  >
                    Ver plano de hoje ({prontosHoje}/{hoje.b.length})
                  </button>
                </div>
                <dl className="hero-stats">
                  <div>
                    <dt>questões respondidas</dt>
                    <dd>{totalQuestoesFeitas}</dd>
                  </div>
                  <div>
                    <dt>plano de hoje</dt>
                    <dd>{prontosHoje}/{hoje.b.length}</dd>
                  </div>
                  <div>
                    <dt>redações concluídas</dt>
                    <dd>{redacoes.length}</dd>
                  </div>
                </dl>
              </div>

              <aside className="hero-plan" aria-label="Resumo do plano de hoje">
                <div className="hero-plan-head">
                  <div>
                    <span className="hero-plan-kicker">Seu roteiro</span>
                    <h2>Hoje</h2>
                  </div>
                  <span className="hero-plan-date">{br(data)}</span>
                </div>
                <div className="hero-plan-progress" aria-label={`${prontosHoje} de ${hoje.b.length} blocos concluídos`}>
                  <span style={{ width: `${Math.round((100 * prontosHoje) / (hoje.b.length || 1))}%` }} />
                </div>
                <p className="hero-plan-count">{prontosHoje} de {hoje.b.length} blocos concluídos</p>
                <ol className="hero-plan-list">
                  {hoje.b.slice(0, 3).map(([time, title], index) => (
                    <li key={`${time}-${title}`} className={feitos[`${data}|${index}`] ? 'is-done' : ''}>
                      <span className="hero-plan-time">{time}</span>
                      <span className="hero-plan-title">{title}</span>
                      <span className="hero-plan-mark" aria-hidden="true">{feitos[`${data}|${index}`] ? '✓' : ''}</span>
                    </li>
                  ))}
                </ol>
                <button type="button" className="hero-plan-link" onClick={() => navegarPara('hoje')}>
                  Abrir plano de hoje
                </button>
              </aside>
            </section>

            <div className="section-head">
              <h2>Escolha por onde começar</h2>
              <span>Clique em uma matéria para treinar imediatamente</span>
            </div>
            <div className="materias-grid">
              {ATALHOS_MATERIAS.map(m => (
                <button
                  key={m.nome}
                  type="button"
                  className="materia-pill"
                  style={{ '--cor-area': m.cor }}
                  onClick={() =>
                    comecar({
                      area: m.area,
                      materia: m.materia,
                      ano: m.materia ? 2023 : 2025,
                      qtd: 10,
                    })
                  }
                >
                  <span className="materia-dot" />
                  {m.nome}
                </button>
              ))}
            </div>

            <div className="section-head">
              <h2>Fontes conectadas</h2>
              <span>A disponibilidade de cada fonte pode variar</span>
            </div>
            <div className="fontes-grid">
              <div className="card card-flat fonte-card">
                <span className="fonte-tag">2016–2025 · Ativo</span>
                <h3>Atlas ENEM (INEP)</h3>
                <p>Recortes reais dos cadernos impressos, parâmetros TRI, taxa de acerto e habilidades.</p>
              </div>
              <div className="card card-flat fonte-card">
                <span className="fonte-tag">2009–2023 · Ativo</span>
                <h3>enem.dev</h3>
                <p>Questões estruturadas em texto + imagens, ótimas para modo escuro e filtro por matéria.</p>
              </div>
              <div className="card card-flat fonte-card">
                <span className="fonte-tag">2022–2024 · Ativo</span>
                <h3>Maritaca ENEM</h3>
                <p>Dataset aberto no HuggingFace com texto limpo, figuras e descrições de acessibilidade.</p>
              </div>
              <div className="card card-flat fonte-card">
                <span className="fonte-tag">2009–2017 · Fonte complementar</span>
                <h3>ENEM Challenge</h3>
                <p>1.432 questões via Datasets Server do HuggingFace usadas como reserva automática.</p>
              </div>
            </div>
          </>
        )}

        {aba === 'treino' && (
          <div className="container-narrow training-shell">
            <header className="page-heading">
              <div>
                <p className="page-kicker">Prática com propósito</p>
                <h1>{modo === 'simulado' ? 'Simulados' : 'Banco de questões'}</h1>
                <p>Monte uma sessão com os filtros disponíveis e acompanhe cada resposta.</p>
              </div>
              <span className="page-heading-note">ENEM · quatro fontes conectadas</span>
            </header>
            <FiltrosQuestoes
              ano={ano} setAno={setAno}
              area={area} setArea={setArea}
              materia={materia} setMateria={setMateria}
              subjectId={subjectId} setSubjectId={setSubjectId}
              unitId={unitId} setUnitId={setUnitId}
              topicId={topicId} setTopicId={setTopicId}
              subtopicId={subtopicId} setSubtopicId={setSubtopicId}
              classificationFilter={classificationFilter} setClassificationFilter={setClassificationFilter}
              institutionId={institutionId} setInstitutionId={setInstitutionId}
              examId={examId} setExamId={setExamId}
              lingua={lingua} setLingua={setLingua}
              fonte={fonte} setFonte={setFonte}
              dificuldade={dificuldade} setDificuldade={setDificuldade}
              aplicacao={aplicacao} setAplicacao={setAplicacao}
              qtd={qtd} setQtd={setQtd}
              modo={modo} setModo={setModo}
              buscando={buscando}
              onComecar={() => comecar()}
            />

            {aviso && (
              <div className={`status-bar ${avisoTipo === 'warn' ? 'warn' : avisoTipo === 'err' ? 'err' : ''}`} role="status">
                {aviso}
              </div>
            )}

            {qs.length > 0 && (
              <div className="session-bar">
                <div className="session-top">
                  <div className="session-meta">
                    <span>
                      {Object.keys(resp).length}/{qs.length} respondidas
                    </span>
                    {metaSessao?.fonteLabel && (
                      <span className="pill pill-source">{metaSessao.fonteLabel}</span>
                    )}
                    {metaSessao?.totalDisponivel && (
                      <span className="pill">{metaSessao.totalDisponivel} no banco</span>
                    )}
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => setVerTodas(v => !v)}
                    >
                      {verTodas ? 'Modo focado' : 'Ver todas'}
                    </button>
                    <span className="pill pill-timer">{relogio(seg)}</span>
                    {!fim && (
                      <button type="button" className="btn btn-sm btn-primary" onClick={corrigirTudo}>
                        Finalizar
                      </button>
                    )}
                  </div>
                </div>

                {!verTodas && (
                  <div className="q-nav" aria-label="Navegar entre questões">
                    {qs.map((q, i) => {
                      const rev = fim || !!reveladas[i];
                      const ok = resp[i] === q.correctAlternative;
                      const cls = [
                        'q-dot',
                        rev ? (ok ? 'correct' : 'wrong') : resp[i] ? 'answered' : '',
                        i === atual ? 'current' : '',
                      ]
                        .filter(Boolean)
                        .join(' ');
                      return (
                        <button
                          key={q.id || i}
                          type="button"
                          className={cls}
                          onClick={() => setAtual(i)}
                          aria-label={`Ir para questão ${i + 1}`}
                        >
                          {i + 1}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {fim && qs.length > 0 && (
              <div className="card result-card">
                <span className="pill pill-source">Resultado do treino</span>
                <div className="result-score">
                  {acertos} / {qs.length} ({Math.round((100 * acertos) / qs.length)}%)
                </div>
                <p className="muted" style={{ margin: '0 0 16px' }}>
                  Tempo total: {relogio(seg)} · Média: {Math.round(seg / qs.length)}s por questão
                </p>
                <div className="row" style={{ justifyContent: 'center' }}>
                  <button type="button" className="btn btn-primary" onClick={() => comecar()}>
                    Novo treino
                  </button>
                  <button type="button" className="btn" onClick={() => navegarPara('erros')}>
                    Ver caderno de erros ({erros.length})
                  </button>
                </div>
              </div>
            )}

            {qs.length > 0 &&
              (verTodas
                ? qs.map((q, i) => (
                    <QuestionCard
                      key={q.id || i}
                      q={q}
                      index={i}
                      marcada={resp[i]}
                      revelada={!!reveladas[i]}
                      eliminada={eliminadas}
                      modo={modo}
                      fim={fim}
                      verTodas={verTodas}
                      total={qs.length}
                      onMarcar={letter => setResp(prev => ({ ...prev, [i]: letter }))}
                      onEliminar={letter => toggleEliminada(i, letter)}
                      onResponder={() => confirmarQuestao(i)}
                      onAnterior={() => setAtual(i - 1)}
                      onProxima={() => setAtual(i + 1)}
                      onCorrigir={corrigirTudo}
                    />
                  ))
                : (
                    <QuestionCard
                      key={qs[atual].id || atual}
                      q={qs[atual]}
                      index={atual}
                      marcada={resp[atual]}
                      revelada={!!reveladas[atual]}
                      eliminada={eliminadas}
                      modo={modo}
                      fim={fim}
                      verTodas={verTodas}
                      total={qs.length}
                      onMarcar={letter => setResp(prev => ({ ...prev, [atual]: letter }))}
                      onEliminar={letter => toggleEliminada(atual, letter)}
                      onResponder={() => confirmarQuestao(atual)}
                      onAnterior={() => setAtual(a => a - 1)}
                      onProxima={() => setAtual(a => a + 1)}
                      onCorrigir={corrigirTudo}
                    />
                  ))}

            {qs.length > 0 && verTodas && !fim && (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                style={{ width: '100%', marginTop: 12 }}
                onClick={corrigirTudo}
              >
                Corrigir todas ({Object.keys(resp).length}/{qs.length} marcadas)
              </button>
            )}

            {!qs.length && !buscando && !aviso && (
              <div className="card empty-state">
                Escolha o ano, a área e clique em <strong>Começar</strong> para puxar questões
                disponíveis. Fontes com texto separado aparecem como leitura normal; quando há
                somente uma digitalização, ela é preservada sem afirmar que houve OCR.
              </div>
            )}
          </div>
        )}

        {aba === 'hoje' && (
          <div className="container-narrow">
            <header className="page-heading">
              <div>
                <p className="page-kicker">Ritmo de estudo</p>
                <h1>Plano de estudos</h1>
                <p>Acompanhe os blocos previstos e marque o que concluir.</p>
              </div>
            </header>
            <div className="card dias-nav">
              <button
                type="button"
                className="btn btn-sm"
                disabled={idxHoje === 0}
                onClick={() => setData(plano[idxHoje - 1].d)}
              >
                ← Anterior
              </button>
              <strong>Plano de {br(data)}</strong>
              <button
                type="button"
                className="btn btn-sm"
                disabled={idxHoje === plano.length - 1}
                onClick={() => setData(plano[idxHoje + 1].d)}
              >
                Próximo →
              </button>
            </div>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${Math.round((100 * prontosHoje) / (hoje.b.length || 1))}%` }}
              />
            </div>
            <p className="muted" style={{ fontSize: '0.9rem', margin: '0 0 12px' }}>
              {prontosHoje} de {hoje.b.length} blocos concluídos
            </p>
            {hoje.b.map(([h, t], i) => {
              const k = `${data}|${i}`;
              return (
                <div key={k} className={`bloco c${corBloco(t)} ${feitos[k] ? 'feito' : ''}`}>
                  <label className="bloco-check">
                    <input
                      type="checkbox"
                      checked={!!feitos[k]}
                      onChange={e => setFeitos({ ...feitos, [k]: e.target.checked })}
                    />
                    <span>
                      <strong>{t}</strong>
                      <br />
                      <small className="muted">{h}</small>
                    </span>
                  </label>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => treinarBloco(t)}
                  >
                    Treinar
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {aba === 'redacao' && <Redacao feitas={redacoes} salvarFeitas={setRedacoes} />}

        {aba === 'progresso' && (
          <div className="container-narrow stack">
            <header className="page-heading">
              <div>
                <p className="page-kicker">Seu histórico</p>
                <h1>Progresso</h1>
                <p>Resultados calculados a partir dos treinos registrados neste navegador.</p>
              </div>
            </header>
            <div className="kpi-grid">
              <div className="kpi">
                <small>Sequência</small>
                <strong>{seguidos} dias</strong>
              </div>
              <div className="kpi">
                <small>Questões feitas</small>
                <strong>{totalQuestoesFeitas}</strong>
              </div>
              <div className="kpi">
                <small>Aproveitamento</small>
                <strong>
                  {totalQuestoesFeitas ? `${Math.round((100 * totalAcertos) / totalQuestoesFeitas)}%` : '—'}
                </strong>
              </div>
              <div className="kpi">
                <small>Tempo médio / q.</small>
                <strong>
                  {totalQuestoesFeitas ? `${Math.round(totalSeg / totalQuestoesFeitas)}s` : '—'}
                </strong>
              </div>
              <div className="kpi">
                <small>Redações</small>
                <strong>{redacoes.length}</strong>
              </div>
            </div>

            <div className="card">
              <h2 style={{ marginBottom: 12 }}>Desempenho por área</h2>
              {Object.entries(AREAS).map(([k, v]) => {
                const l = hist.filter(h => h.area === k);
                const t = l.reduce((s, h) => s + (h.total || 0), 0);
                const c = l.reduce((s, h) => s + (h.acertos || 0), 0);
                const pct = t ? Math.round((100 * c) / t) : 0;
                return (
                  <div key={k} style={{ marginBottom: 14 }}>
                    <div className="row">
                      <span className="materia-dot" style={{ background: AREA_COR[k] }} />
                      <strong>{v}</strong>
                      <span className="spacer" />
                      <span className="muted" style={{ fontSize: '0.88rem' }}>
                        {t ? `${pct}% (${c}/${t})` : 'Sem treinos'}
                      </span>
                    </div>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{ width: `${pct}%`, background: AREA_COR[k] }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {(difStats.facil[1] + difStats.media[1] + difStats.dificil[1] > 0) && (
              <div className="card">
                <h2 style={{ marginBottom: 12 }}>Desempenho por dificuldade (TRI)</h2>
                <div className="kpi-grid" style={{ margin: 0 }}>
                  {['facil', 'media', 'dificil'].map(d => {
                    const [c, t] = difStats[d];
                    return (
                      <div className="kpi" key={d}>
                        <small>{DIF_LABEL[d]}</small>
                        <strong>{t ? `${Math.round((100 * c) / t)}%` : '—'}</strong>
                        <small>{t ? `${c}/${t} acertos` : 'Sem dados'}</small>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {hist.length > 0 && (
              <div className="card">
                <h2 style={{ marginBottom: 10 }}>Últimos treinos</h2>
                {hist
                  .slice(-8)
                  .reverse()
                  .map((h, i) => (
                    <div key={i} className="row" style={{ padding: '7px 0', borderBottom: '1px solid var(--border)' }}>
                      <span className="pill">{br(h.data)}</span>
                      <strong>{AREAS[h.area] || 'Misto'}</strong>
                      <span className="spacer" />
                      <span>
                        {h.acertos}/{h.total} · {relogio(h.seg || 0)}
                      </span>
                    </div>
                  ))}
              </div>
            )}

            <div className="card row">
              <button type="button" className="btn" onClick={baixar}>
                Baixar backup (.json)
              </button>
              <label className="btn" style={{ cursor: 'pointer' }}>
                Restaurar backup
                <input
                  type="file"
                  accept=".json"
                  style={{ display: 'none' }}
                  onChange={e => e.target.files?.[0] && restaurar(e.target.files[0])}
                />
              </label>
            </div>
          </div>
        )}

        {aba === 'erros' && (
          <div className="container-narrow stack">
            <header className="page-heading">
              <div>
                <p className="page-kicker">Revisão ativa</p>
                <h1>Caderno de erros</h1>
                <p>Retome as questões que você errou e registre o que quer revisar.</p>
              </div>
              <span className="page-heading-note">{erros.length} {erros.length === 1 ? 'questão salva' : 'questões salvas'}</span>
            </header>
            <div className="area-tabs">
              <button
                type="button"
                className="area-tab"
                aria-pressed={filtroErro === ''}
                onClick={() => setFiltroErro('')}
              >
                Todas ({erros.length})
              </button>
              {Object.entries(AREAS).map(([k, v]) => {
                const count = erros.filter(e => e.area === k).length;
                return (
                  <button
                    key={k}
                    type="button"
                    className="area-tab"
                    aria-pressed={filtroErro === k}
                    onClick={() => setFiltroErro(k)}
                  >
                    {v} ({count})
                  </button>
                );
              })}
            </div>

            {!errosFiltrados.length && (
              <div className="card empty-state">
                Seu caderno está vazio neste filtro. Faça um treino e as questões erradas aparecerão
                aqui automaticamente.
              </div>
            )}

            {errosFiltrados.map(e => (
              <article className="card" key={e.id}>
                <div className="q-head">
                  <div className="q-title">
                    <span
                      className="materia-dot"
                      style={{ background: AREA_COR[e.area] || 'var(--brand)' }}
                    />
                    <span>
                      {AREAS[e.area] || e.area} · Enem {e.ano}
                      {e.q?.index ? ` · Q${e.q.index}` : ''}
                    </span>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    {e.q?.dificuldade && (
                      <span className={`pill pill-${e.q.dificuldade}`}>
                        {DIF_LABEL[e.q.dificuldade]}
                      </span>
                    )}
                    <span className="pill">Você marcou: {e.marcada || 'nada'}</span>
                  </div>
                </div>

                <details>
                  <summary>Ver questão completa</summary>
                  <div style={{ marginTop: 10 }}>
                    <Enunciado q={e.q} />
                    {!e.q?.isCrop &&
                      (e.q?.alternatives || []).map(a => (
                        <div key={a.letter} style={{ marginTop: 6 }}>
                          <strong>{a.letter})</strong> {a.text}
                          {a.file && <img src={a.file} alt={`Alternativa ${a.letter}`} />}
                        </div>
                      ))}
                  </div>
                </details>

                <details>
                  <summary>Ver gabarito e estatísticas</summary>
                  <p style={{ margin: '8px 0 0' }}>
                    Resposta correta: <strong>{e.q?.correctAlternative}</strong>
                    {e.q?.taxaAcerto !== null && e.q?.taxaAcerto !== undefined
                      ? ` · ${e.q.taxaAcerto}% acertaram no Enem`
                      : ''}
                  </p>
                  {e.q?.competencia && (
                    <p className="muted" style={{ margin: '6px 0 0' }}>
                      <strong>{e.q.competencia}</strong> — {e.q.habilidadeTexto}
                    </p>
                  )}
                </details>

                <label className="field" style={{ marginTop: 12 }}>
                  <span>Por que errei / o que revisar</span>
                  <textarea
                    className="nota-area"
                    placeholder="Anote o conceito ou pegadinha que fez você errar..."
                    value={e.nota || ''}
                    onChange={ev =>
                      salvarErros(
                        erros.map(x => (x.id === e.id ? { ...x, nota: ev.target.value } : x))
                      )
                    }
                  />
                </label>

                <div className="row" style={{ marginTop: 12 }}>
                  <a
                    className="btn btn-sm btn-yt"
                    href={linkAulaYouTube(e.q || { area: e.area, year: e.ano })}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    ▶ Ver aula no YouTube
                  </a>
                  <span className="spacer" />
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => salvarErros(erros.filter(x => x.id !== e.id))}
                  >
                    ✓ Já aprendi, remover
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  );
}

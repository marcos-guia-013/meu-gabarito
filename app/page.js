'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import plano from './plano.json';
import {
  calcularDesempenhoPorArea,
  calcularDesempenhoPorDificuldade,
  configBlocoPlano,
  consolidarSessaoNoHistorico,
  deveConfirmarTrocaSessao,
  mergeErros,
  registrarQuestaoNoHistorico,
} from './lib/estudo';

const AREAS = {
  'ciencias-natureza': 'Ciências da Natureza',
  linguagens: 'Linguagens',
  'ciencias-humanas': 'Ciências Humanas',
  matematica: 'Matemática',
};

const AREA_COR = {
  matematica: '#90abff',
  linguagens: '#f68d8e',
  'ciencias-humanas': '#ea9b55',
  'ciencias-natureza': '#79c57c',
  misto: '#9f75ff',
};

const MATERIAS_POR_AREA = {
  'ciencias-natureza': [
    ['', 'Todas'],
    ['fisica', 'Física'],
    ['quimica', 'Química'],
    ['biologia', 'Biologia'],
  ],
  'ciencias-humanas': [
    ['', 'Todas'],
    ['historia', 'História'],
    ['geografia', 'Geografia'],
    ['filosofia', 'Filosofia'],
    ['sociologia', 'Sociologia'],
  ],
  matematica: [
    ['', 'Todas'],
    ['algebra', 'Álgebra e Funções'],
    ['geometria', 'Geometria'],
    ['estatistica', 'Estatística e Prob.'],
  ],
  linguagens: [
    ['', 'Todas (Port. + idioma)'],
    ['ingles', 'Inglês (só Q1–Q5)'],
    ['espanhol', 'Espanhol (só Q1–Q5)'],
  ],
};

const MATERIA_LABEL = {
  fisica: 'Física',
  quimica: 'Química',
  biologia: 'Biologia',
  historia: 'História',
  geografia: 'Geografia',
  filosofia: 'Filosofia',
  sociologia: 'Sociologia',
  algebra: 'Álgebra e Funções',
  geometria: 'Geometria',
  estatistica: 'Estatística e Prob.',
  ingles: 'Inglês',
  espanhol: 'Espanhol',
};

const ATALHOS_MATERIAS = [
  { nome: 'Matemática', area: 'matematica', materia: '', cor: '#90abff' },
  { nome: 'Linguagens', area: 'linguagens', materia: '', cor: '#f68d8e' },
  { nome: 'História', area: 'ciencias-humanas', materia: 'historia', cor: '#ea9b55' },
  { nome: 'Geografia', area: 'ciencias-humanas', materia: 'geografia', cor: '#c3b145' },
  { nome: 'Filosofia', area: 'ciencias-humanas', materia: 'filosofia', cor: '#c898ec' },
  { nome: 'Sociologia', area: 'ciencias-humanas', materia: 'sociologia', cor: '#ec8cbb' },
  { nome: 'Biologia', area: 'ciencias-natureza', materia: 'biologia', cor: '#79c57c' },
  { nome: 'Química', area: 'ciencias-natureza', materia: 'quimica', cor: '#2dcab3' },
  { nome: 'Física', area: 'ciencias-natureza', materia: 'fisica', cor: '#39c0ec' },
];

const ANOS = Array.from({ length: 2025 - 2009 + 1 }, (_, i) => 2025 - i);

const FONTES = [
  { id: 'auto', label: 'Automático (recomendado)' },
  { id: 'atlas', label: 'Atlas ENEM · Prova oficial (2016–2025)' },
  { id: 'enemdev', label: 'enem.dev · Texto + imagens (2009–2023)' },
  { id: 'maritaca', label: 'Maritaca · Texto + acessib. (2022–2024)' },
  { id: 'hf-challenge', label: 'ENEM Challenge · Texto (2009–2017)' },
];

const DIF_LABEL = { facil: 'Fácil', media: 'Média', dificil: 'Difícil' };
const LETTERS = ['A', 'B', 'C', 'D', 'E'];

const ABAS = {
  inicio: 'Início',
  treino: 'Questões',
  hoje: 'Hoje',
  redacao: 'Redação',
  progresso: 'Progresso',
  erros: 'Erros',
};

const TEMAS = [
  'Os desafios da saúde mental entre jovens no Brasil',
  'Caminhos para reduzir o desperdício de alimentos',
  'O acesso à água potável em questão no Brasil',
  'Desinformação nas redes e seus efeitos na sociedade',
  'A valorização das culturas regionais brasileiras',
  'Mobilidade urbana e desigualdade no Brasil',
  'Desafios para a valorização do Sistema Único de Saúde (SUS)',
  'A persistência da insegurança alimentar e o papel do Estado',
];

const COMP = [
  'Escrevi na norma culta da língua portuguesa',
  'Entendi o tema e usei repertório sociocultural produtivo',
  'Organizei argumentos em defesa de uma tese clara',
  'Liguei bem frases e parágrafos com conectivos',
  'Fiz proposta com agente, ação, meio, finalidade e detalhamento',
];

const CHAVE_ERROS = 'meu-gabarito-erros';
const CHAVE_SESSAO_ATIVA = 'meu-gabarito-sessao-ativa';
const dia = (d = new Date()) => d.toLocaleDateString('sv-SE');
const br = d => d.split('-').reverse().slice(0, 2).join('/');
const relogio = s =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const corBloco = t =>
  {
    const texto = String(t).toLower();
    if (texto.startsWith('física')) return 0;
    if (texto.startsWith('química')) return 1;
    if (texto.startsWith('biologia')) return 2;
    if (texto.startsWith('redação')) return 3;
    if (texto.startsWith('inglês')) return 4;
    if (texto.startsWith('linguagens')) return 5;
    if (texto.startsWith('matemática')) return 6;
    if (texto.startsWith('história') || texto.startsWith('geografia')) return 4;
    if (texto.startsWith('filosofia') || texto.startsWith('sociologia')) return 5;
    if (texto.startsWith('caderno')) return 3;
    if (texto.startsWith('simulado') || texto.startsWith('revisão')) return 6;
    return 6;
  };

function linkAulaYouTube(q) {
  const termos = ['Enem', AREAS[q.area] || '', MATERIA_LABEL[q.materia] || ''];
  if (q.habilidadeTexto) {
    termos.push(q.habilidadeTexto.split(/[.,;]/)[0].slice(0, 65));
  } else if (q.year && q.index) {
    termos.push(String(q.year), `questão ${q.index}`);
  }
  const query = encodeURIComponent(termos.filter(Boolean).join(' '));
  return `https://www.youtube.com/results?search_query=${query}`;
}

function useSalvo(chave, inicial) {
  const [v, set] = useState(inicial);
  useEffect(() => {
    try {
      const x = JSON.parse(localStorage.getItem(chave));
      if (x !== null && x !== undefined) set(x);
    } catch {}
  }, [chave]);
  const salvar = useCallback(
    n => {
      set(prev => {
        const val = typeof n === 'function' ? n(prev) : n;
        try {
          localStorage.setItem(chave, JSON.stringify(val));
        } catch {}
        return val;
      });
    },
    [chave]
  );
  return [v, salvar];
}

function Texto({ t }) {
  if (!t) return null;
  const blocos = String(t).split(/(!\[[^\]]*\]\([^)]+\)|\*\*[^*]+\*\*|##\s[^\n]+)/);
  return (
    <div className="q-text">
      {blocos.map((s, i) => {
        const img = s.match(/^!\[[^\]]*\]\(([^)]+)\)$/);
        if (img) return <img key={i} src={img[1]} alt="Imagem da questão" loading="lazy" />;
        if (s.startsWith('**') && s.endsWith('**')) return <strong key={i}>{s.slice(2, -2)}</strong>;
        if (s.startsWith('## ')) return <strong key={i} style={{ display: 'block', fontSize: '1.05em', marginBottom: 4 }}>{s.slice(3)}</strong>;
        return s;
      })}
    </div>
  );
}

function Enunciado({ q, zoom, onToggleZoom }) {
  if (q.isCrop) {
    return (
      <div className={`crop-wrap ${zoom ? 'zoomed' : ''}`}>
        <div className="crop-toolbar">
          <span>
            Caderno oficial INEP{q.cor ? ` · ${q.cor}` : ''}
            {q.aplicacao ? ` · ${q.aplicacao}` : ''}
          </span>
          <button type="button" className="btn btn-sm" onClick={onToggleZoom}>
            {zoom ? 'Ajustar' : 'Ampliar'}
          </button>
        </div>
        {(q.files || []).map(f => (
          <img
            key={f}
            src={f}
            alt={`Recorte oficial Enem ${q.year} questão ${q.index}`}
            onClick={onToggleZoom}
            loading="lazy"
          />
        ))}
      </div>
    );
  }

  const extras = (q.files || []).filter(f => !q.context?.includes(f));
  return (
    <>
      <Texto t={q.context} />
      {extras.map(f => (
        <div key={f} className="crop-wrap">
          <img src={f} alt="Imagem da questão" loading="lazy" />
        </div>
      ))}
      {q.alternativesIntroduction && (
        <div className="q-intro">
          <Texto t={q.alternativesIntroduction} />
        </div>
      )}
      {q.descricaoAcessivel?.length > 0 && (
        <details>
          <summary>Descrição das imagens (acessibilidade)</summary>
          {q.descricaoAcessivel.map((d, idx) => (
            <p key={idx} className="muted" style={{ margin: '6px 0 0' }}>
              {d}
            </p>
          ))}
        </details>
      )}
    </>
  );
}

function Redacao({ feitas, salvarFeitas }) {
  const [i, setI] = useState(0);
  const [fimEm, setFimEm] = useState(0);
  const [agora, setAgora] = useState(0);
  const [ok, setOk] = useState({});
  const [texto, setTexto] = useSalvo('mg-redacao', '');

  useEffect(() => {
    if (!fimEm) return;
    const t = setInterval(() => setAgora(Date.now()), 500);
    return () => clearInterval(t);
  }, [fimEm]);

  const resta = fimEm ? Math.max(0, Math.round((fimEm - agora) / 1000)) : 3600;
  const palavras = texto.trim() ? texto.trim().split(/\s+/).length : 0;
  const linhasEstimadas = Math.round(palavras / 10);

  return (
    <div className="container-narrow stack">
      <div className="card">
        <div className="row" style={{ marginBottom: 10 }}>
          <span className="pill pill-source">Tema {i + 1}/{TEMAS.length}</span>
          <span className="spacer" />
          <span className="pill pill-timer">{relogio(resta)}</span>
        </div>
        <h2 style={{ fontSize: '1.35rem', marginBottom: 12 }}>{TEMAS[i]}</h2>
        <div className="row" style={{ marginBottom: 16 }}>
          <button className="btn btn-sm" onClick={() => setI((i + 1) % TEMAS.length)}>
            Outro tema
          </button>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => {
              setAgora(Date.now());
              setFimEm(fimEm ? 0 : Date.now() + 3600000);
            }}
          >
            {fimEm ? 'Zerar cronômetro' : 'Iniciar 1 hora'}
          </button>
        </div>
        <label className="field">
          <span>Sua redação (salva automaticamente neste navegador)</span>
          <textarea
            className="redacao-area"
            placeholder="Escreva sua proposta dissertativo-argumentativa aqui..."
            value={texto}
            onChange={e => setTexto(e.target.value)}
          />
        </label>
        <div className="row muted" style={{ marginTop: 8, fontSize: '0.86rem' }}>
          <span>{palavras} palavras</span>
          <span>·</span>
          <span>{texto.length} caracteres</span>
          <span>·</span>
          <span>≈ {linhasEstimadas} linhas manuscritas</span>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 10 }}>Autoavaliação · 5 competências do Enem</h3>
        {COMP.map((c, n) => (
          <label className="check-row" key={c}>
            <input
              type="checkbox"
              checked={!!ok[n]}
              onChange={e => setOk({ ...ok, [n]: e.target.checked })}
            />
            <span>
              <strong>C{n + 1}:</strong> {c}
            </span>
          </label>
        ))}
        <div className="row" style={{ marginTop: 14 }}>
          <button
            className="btn btn-primary"
            onClick={() => {
              salvarFeitas([...feitas, dia()]);
              setOk({});
            }}
          >
            Marcar redação como concluída ({feitas.length})
          </button>
          {feitas.length > 0 && (
            <span className="muted" style={{ fontSize: '0.86rem' }}>
              Última: {br(feitas.at(-1))}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Pagina() {
  const [aba, setAba] = useState('inicio');
  const [tema, setTema] = useState('light');

  // Filtros de treino
  const [ano, setAno] = useState(2025);
  const [area, setArea] = useState('ciencias-natureza');
  const [materia, setMateria] = useState('');
  const [fonte, setFonte] = useState('auto');
  const [aplicacao, setAplicacao] = useState('Regular');
  const [lingua, setLingua] = useState('ingles');
  const [dificuldade, setDificuldade] = useState('');
  const [qtd, setQtd] = useState(10);
  const [modo, setModo] = useState('estudo'); // 'estudo' | 'simulado'
  const [verTodas, setVerTodas] = useState(false);

  // Estado da sessão
  const [qs, setQs] = useState([]);
  const [metaSessao, setMetaSessao] = useState(null);
  const [atual, setAtual] = useState(0);
  const [resp, setResp] = useState({});
  const [reveladas, setReveladas] = useState({});
  const [eliminadas, setEliminadas] = useState({});
  const [zoomMap, setZoomMap] = useState({});
  const sessaoAtivaRef = useRef(null);
  const [fim, setFim] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [avisoTipo, setAvisoTipo] = useState('info');
  const [seg, setSeg] = useState(0);

  // Dados salvos (compatível com chaves antigas)
  const [erros, setErros] = useState([]);
  const [filtroErro, setFiltroErro] = useState('');
  const [hist, setHist] = useSalvo('mg-hist', []);
  const [feitos, setFeitos] = useSalvo('mg-feitos', {});
  const [redacoes, setRedacoes] = useSalvo('mg-redacoes', []);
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
    const cfg = {
      ano,
      area,
      materia,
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

    const apenasIdioma =
      cfg.apenasIdioma ??
      (cfg.area === 'linguagens' &&
        (cfg.materia === 'ingles' || cfg.materia === 'espanhol'));

    setAba('treino');
    setBuscando(true);
    setAviso('Buscando questões reais do Enem...');
    setAvisoTipo('info');
    setQs([]);
    setMetaSessao(null);
    setAtual(0);
    setResp({});
    setReveladas({});
    setEliminadas({});
    setZoomMap({});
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
      setAba('redacao');
      return;
    }
    if (cfg.aba === 'erros') {
      setAba('erros');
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

  function renderQuestao(q, i) {
    const marcada = resp[i];
    const revelada = fim || !!reveladas[i];
    const acertou = marcada === q.correctAlternative;

    return (
      <article className="card q-card" key={q.id || `${q.year}-${q.index}-${i}`}>
        <div className="q-head">
          <div className="q-title">
            <span
              className="materia-dot"
              style={{ background: AREA_COR[q.area] || 'var(--brand)' }}
            />
            <span>
              Questão {i + 1} · Enem {q.year} · {AREAS[q.area] || q.area}
              {q.index ? ` (Q${q.index})` : ''}
            </span>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {q.materia && MATERIA_LABEL[q.materia] && (
              <span className="pill">{MATERIA_LABEL[q.materia]}</span>
            )}
            {q.dificuldade && (
              <span className={`pill pill-${q.dificuldade}`}>
                {DIF_LABEL[q.dificuldade]}
              </span>
            )}
            <span className="pill pill-source">{q.fonteLabel}</span>
          </div>
        </div>

        <Enunciado
          q={q}
          zoom={!!zoomMap[i]}
          onToggleZoom={() => setZoomMap(prev => ({ ...prev, [i]: !prev[i] }))}
        />

        {q.isCrop && (
          <p className="muted" style={{ fontSize: '0.86rem', margin: '0 0 6px' }}>
            Leia a questão no recorte oficial acima e marque sua alternativa abaixo:
          </p>
        )}

        <div className="alts">
          {q.alternatives.map(a => {
            const isSel = marcada === a.letter;
            const isElim = !!eliminadas[`${i}|${a.letter}`];
            const isRight = revelada && a.letter === q.correctAlternative;
            const isWrong = revelada && isSel && !isRight;
            const cls = [
              'alt',
              isRight ? 'correct' : isWrong ? 'wrong' : isSel ? 'selected' : '',
              isElim && !revelada ? 'eliminated' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <div className="alt-row" key={a.letter}>
                <button
                  type="button"
                  className={cls}
                  disabled={revelada}
                  aria-pressed={isSel}
                  onClick={() => setResp(prev => ({ ...prev, [i]: a.letter }))}
                >
                  <span className="alt-letter">{a.letter}</span>
                  <span className="alt-body">
                    {a.text || (q.isCrop ? `Alternativa ${a.letter}` : '')}
                    {a.file && <img src={a.file} alt={`Alternativa ${a.letter}`} loading="lazy" />}
                  </span>
                  {isRight && <span className="alt-tag">✓ Correta</span>}
                  {isWrong && <span className="alt-tag">✗ Sua resposta</span>}
                </button>
                {!revelada && (
                  <button
                    type="button"
                    className="alt-elim"
                    aria-pressed={isElim}
                    title={`Riscar alternativa ${a.letter}`}
                    aria-label={`Riscar alternativa ${a.letter}`}
                    onClick={() => toggleEliminada(i, a.letter)}
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {revelada && (
          <div className={`feedback ${acertou ? 'ok' : 'err'}`}>
            <p className="feedback-title">
              {acertou
                ? '✓ Você acertou!'
                : `✗ Gabarito: ${q.correctAlternative}${marcada ? ` (você marcou ${marcada})` : ' (em branco)'}`}
            </p>
            {(q.taxaAcerto !== null || q.triB !== null) && (
              <p className="feedback-meta">
                {q.taxaAcerto !== null && (
                  <>
                    <strong>{q.taxaAcerto}%</strong> dos participantes acertaram no Enem ·{' '}
                  </>
                )}
                {q.triB !== null && (
                  <>
                    Dificuldade TRI (b): <strong>{q.triB}</strong>
                  </>
                )}
              </p>
            )}
            {q.competencia && (
              <p className="feedback-meta">
                <strong>{q.competencia}</strong>
                {q.habilidadeTexto ? ` — ${q.habilidadeTexto}` : ''}
              </p>
            )}
            <div className="feedback-actions">
              <a
                className="btn btn-sm btn-yt"
                href={linkAulaYouTube(q)}
                target="_blank"
                rel="noopener noreferrer"
              >
                ▶ Ver aula do tópico no YouTube
              </a>
              {!acertou && (
                <span className="pill">Salva no Caderno de Erros</span>
              )}
            </div>
          </div>
        )}

        {!verTodas && (
          <div className="q-footer">
            <button
              type="button"
              className="btn btn-sm"
              disabled={i === 0}
              onClick={() => setAtual(i - 1)}
            >
              ← Anterior
            </button>
            <span className="kbd-hint">Atalhos: A–E marca · Enter corrige · ← → navega</span>
            <div className="row" style={{ gap: 8 }}>
              {modo === 'estudo' && !revelada && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!marcada}
                  onClick={() => confirmarQuestao(i)}
                >
                  Responder
                </button>
              )}
              {i < qs.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setAtual(i + 1)}
                >
                  Próxima →
                </button>
              ) : (
                !fim && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={corrigirTudo}>
                    Finalizar ({Object.keys(resp).length}/{qs.length})
                  </button>
                )
              )}
            </div>
          </div>
        )}
      </article>
    );
  }

  return (
    <>
      <header className="topo">
        <div className="topo-miolo">
          <button type="button" className="marca" onClick={() => setAba('inicio')}>
            <span className="marca-logo" aria-hidden="true">G</span>
            <span>
              Meu <em>Gabarito</em>
            </span>
          </button>

          <nav className="nav" aria-label="Navegação principal">
            {Object.entries(ABAS).map(([k, v]) => (
              <button
                key={k}
                type="button"
                className="nav-btn"
                aria-pressed={aba === k}
                onClick={() => setAba(k)}
              >
                {v}
                {k === 'erros' && erros.length > 0 && (
                  <span className="nav-badge">{erros.length}</span>
                )}
              </button>
            ))}
          </nav>

          <div className="topo-acoes">
            {seguidos > 0 && <span className="pill">🔥 {seguidos}d</span>}
            <button
              type="button"
              className="icon-btn"
              onClick={alternarTema}
              title={tema === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
              aria-label="Alternar tema claro e escuro"
            >
              {tema === 'dark' ? '☀' : '☾'}
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {aba === 'inicio' && (
          <>
            <section className="hero">
              <div>
                <span className="hero-eyebrow">100% grátis · 4 fontes abertas do Enem</span>
                <h1>
                  Enem se aprende <span>na prática.</span>
                </h1>
                <p className="hero-lead">
                  Pratique com questões reais de 2009 a 2025 — incluindo recortes oficiais do INEP,
                  nível de dificuldade TRI, taxa nacional de acerto, caderno de erros e videoaulas
                  grátis do tópico.
                </p>
                <div className="hero-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    onClick={() => comecar({ ano: 2025, area: 'ciencias-natureza', materia: '' })}
                  >
                    Resolver questões agora
                  </button>
                  <button
                    type="button"
                    className="btn btn-lg"
                    onClick={() => setAba('hoje')}
                  >
                    Ver plano de hoje ({prontosHoje}/{hoje.b.length})
                  </button>
                </div>
                <dl className="hero-stats">
                  <div>
                    <dt>provas reais</dt>
                    <dd>2009–2025</dd>
                  </div>
                  <div>
                    <dt>fontes grátis</dt>
                    <dd>4 integradas</dd>
                  </div>
                  <div>
                    <dt>seu progresso</dt>
                    <dd>{totalQuestoesFeitas} q.</dd>
                  </div>
                </dl>
              </div>

              <div className="hero-preview" aria-hidden="true">
                <div className="preview-q">
                  <p className="preview-meta">Enem 2025 · Ciências da Natureza · Média (TRI)</p>
                  <p className="preview-stem">
                    Gabarito oculto até você responder — risque alternativas que descartar e veja
                    sua taxa de acerto comparada ao Brasil.
                  </p>
                  <div className="preview-alt">
                    <b>A</b> Recortes oficiais 2016–2025 (INEP)
                  </div>
                  <div className="preview-alt ok">
                    <b>B</b> Texto + TRI + fallback automático <em>Acertou</em>
                  </div>
                  <div className="preview-alt">
                    <b>C</b> Caderno de erros com anotações
                  </div>
                </div>
                <div className="preview-aula">
                  <span className="play-dot">▶</span>
                  <span>
                    <strong>Errou? Veja a aula do tópico</strong>
                    <small>Atalho direto para videoaulas grátis no YouTube</small>
                  </span>
                </div>
              </div>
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
              <h2>De onde vêm as questões grátis</h2>
              <span>Alternância automática se alguma API estiver fora do ar</span>
            </div>
            <div className="fontes-grid">
              <div className="card card-flat fonte-card">
                <span className="fonte-tag">2016–2025 · Oficial</span>
                <h3>Atlas ENEM (INEP)</h3>
                <p>Recortes reais dos cadernos impressos, parâmetros TRI, taxa de acerto e habilidades.</p>
              </div>
              <div className="card card-flat fonte-card">
                <span className="fonte-tag">2009–2023 · REST</span>
                <h3>enem.dev</h3>
                <p>Questões estruturadas em texto + imagens, ótimas para modo escuro e filtro por matéria.</p>
              </div>
              <div className="card card-flat fonte-card">
                <span className="fonte-tag">2022–2024 · Apache 2.0</span>
                <h3>Maritaca ENEM</h3>
                <p>Dataset aberto no HuggingFace com texto limpo, figuras e descrições de acessibilidade.</p>
              </div>
              <div className="card card-flat fonte-card">
                <span className="fonte-tag">2009–2017 · Fallback</span>
                <h3>ENEM Challenge</h3>
                <p>1.432 questões via Datasets Server do HuggingFace usadas como reserva automática.</p>
              </div>
            </div>
          </>
        )}

        {aba === 'treino' && (
          <div className="container-narrow">
            <section className="card filter-panel">
              <div className="area-tabs">
                {[...Object.entries(AREAS), ['misto', 'Todas (Misto)']].map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className="area-tab"
                    aria-pressed={area === k}
                    onClick={() => {
                      setArea(k);
                      setMateria('');
                    }}
                  >
                    <span
                      className="materia-dot"
                      style={{ background: area === k ? '#fff' : AREA_COR[k] }}
                    />
                    {label}
                  </button>
                ))}
              </div>

              <div className="filter-grid">
                <label className="field">
                  <span>Ano</span>
                  <select value={ano} onChange={e => setAno(Number(e.target.value))}>
                    {ANOS.map(a => (
                      <option key={a} value={a}>
                        Enem {a}
                      </option>
                    ))}
                  </select>
                </label>

                {MATERIAS_POR_AREA[area] && (
                  <label className="field">
                    <span>Matéria (aprox.)</span>
                    <select value={materia} onChange={e => setMateria(e.target.value)}>
                      {MATERIAS_POR_AREA[area].map(([v, n]) => (
                        <option key={v} value={v}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {area === 'linguagens' && (
                  <label className="field">
                    <span>Idioma</span>
                    <select value={lingua} onChange={e => setLingua(e.target.value)}>
                      <option value="ingles">Inglês</option>
                      <option value="espanhol">Espanhol</option>
                    </select>
                  </label>
                )}

                <label className="field">
                  <span>Fonte</span>
                  <select value={fonte} onChange={e => setFonte(e.target.value)}>
                    {FONTES.map(f => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>Dificuldade (TRI)</span>
                  <select value={dificuldade} onChange={e => setDificuldade(e.target.value)}>
                    <option value="">Todas</option>
                    <option value="facil">Fácil</option>
                    <option value="media">Média</option>
                    <option value="dificil">Difícil</option>
                  </select>
                </label>

                <label className="field">
                  <span>Aplicação</span>
                  <select value={aplicacao} onChange={e => setAplicacao(e.target.value)}>
                    <option value="Regular">Regular</option>
                    <option value="Reaplicação">Reaplicação / PPL</option>
                  </select>
                </label>

                <label className="field">
                  <span>Quantidade</span>
                  <select value={qtd} onChange={e => setQtd(Number(e.target.value))}>
                    {[5, 10, 15, 20, 45].map(n => (
                      <option key={n} value={n}>
                        {n} questões
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="filter-footer">
                <div className="mode-switch" role="group" aria-label="Modo de resolução">
                  <button
                    type="button"
                    aria-pressed={modo === 'estudo'}
                    onClick={() => setModo('estudo')}
                  >
                    Modo Estudo (na hora)
                  </button>
                  <button
                    type="button"
                    aria-pressed={modo === 'simulado'}
                    onClick={() => setModo('simulado')}
                  >
                    Modo Simulado (no fim)
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={buscando}
                  onClick={() => comecar()}
                >
                  {buscando ? 'Buscando...' : `Começar ${qtd} questões`}
                </button>
              </div>
            </section>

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
                  <button type="button" className="btn" onClick={() => setAba('erros')}>
                    Ver caderno de erros ({erros.length})
                  </button>
                </div>
              </div>
            )}

            {qs.length > 0 &&
              (verTodas ? qs.map((q, i) => renderQuestao(q, i)) : renderQuestao(qs[atual], atual))}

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
                reais do Enem. Dica: use <strong>Atlas ENEM</strong> para ver o recorte oficial do
                INEP com dificuldade TRI e taxa nacional de acerto.
              </div>
            )}
          </div>
        )}

        {aba === 'hoje' && (
          <div className="container-narrow">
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
                    <Enunciado q={e.q} zoom={false} onToggleZoom={() => {}} />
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

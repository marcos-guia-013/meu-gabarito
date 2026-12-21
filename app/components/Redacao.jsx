'use client';

import { useEffect, useState } from 'react';
import { br, dia, relogio } from '../lib/format';
import { usarEstadoSalvo } from '../lib/storage';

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

export function Redacao({ feitas, salvarFeitas }) {
  const [i, setI] = useState(0);
  const [fimEm, setFimEm] = useState(0);
  const [agora, setAgora] = useState(0);
  const [ok, setOk] = useState({});
  const [texto, setTexto] = usarEstadoSalvo('mg-redacao', '');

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
      <header className="page-heading">
        <div>
          <p className="page-kicker">Escrita e argumentação</p>
          <h1>Prática de redação</h1>
          <p>Escolha um tema, escreva seu rascunho e acompanhe sua autoavaliação.</p>
        </div>
        <span className="page-heading-note">Rascunho salvo neste navegador</span>
      </header>
      <div className="card">
        <div className="row" style={{ marginBottom: 10 }}>
          <span className="pill pill-source">Tema {i + 1}/{TEMAS.length}</span>
          <span className="spacer" />
          <span className="pill pill-timer">{relogio(resta)}</span>
        </div>
        <h2 style={{ fontSize: '1.35rem', marginBottom: 12 }}>{TEMAS[i]}</h2>
        <div className="row" style={{ marginBottom: 16 }}>
          <button className="btn btn-sm" onClick={() => setI(v => (v + 1) % TEMAS.length)}>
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
            <span><strong>C{n + 1}:</strong> {c}</span>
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

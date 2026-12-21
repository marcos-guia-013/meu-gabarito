'use client';

import { ANOS, AREA_COR, AREAS, FONTES, MATERIAS_POR_AREA } from '../lib/ui';

export function FiltrosQuestoes({
  ano, setAno, area, setArea, materia, setMateria,
  lingua, setLingua, fonte, setFonte, dificuldade, setDificuldade,
  aplicacao, setAplicacao, qtd, setQtd, modo, setModo,
  buscando, onComecar,
}) {
  return (
    <section className="card filter-panel">
      <div className="area-tabs">
        {[...Object.entries(AREAS), ['misto', 'Todas (Misto)']].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className="area-tab"
            aria-pressed={area === key}
            onClick={() => {
              setArea(key);
              setMateria('');
            }}
          >
            <span className="materia-dot" style={{ background: area === key ? '#fff' : AREA_COR[key] }} />
            {label}
          </button>
        ))}
      </div>

      <div className="filter-grid">
        <label className="field">
          <span>Ano</span>
          <select value={ano} onChange={e => setAno(Number(e.target.value))}>
            {ANOS.map(a => <option key={a} value={a}>Enem {a}</option>)}
          </select>
        </label>

        {MATERIAS_POR_AREA[area] && (
          <label className="field">
            <span>Matéria (aprox.)</span>
            <select value={materia} onChange={e => setMateria(e.target.value)}>
              {MATERIAS_POR_AREA[area].map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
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
            {FONTES.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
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
            {[5, 10, 15, 20, 45].map(n => <option key={n} value={n}>{n} questões</option>)}
          </select>
        </label>
      </div>

      <div className="filter-footer">
        <div className="mode-switch" role="group" aria-label="Modo de resolução">
          <button type="button" aria-pressed={modo === 'estudo'} onClick={() => setModo('estudo')}>
            Modo Estudo (na hora)
          </button>
          <button type="button" aria-pressed={modo === 'simulado'} onClick={() => setModo('simulado')}>
            Modo Simulado (no fim)
          </button>
        </div>
        <button type="button" className="btn btn-primary" disabled={buscando} onClick={onComecar}>
          {buscando ? 'Buscando...' : `Começar ${qtd} questões`}
        </button>
      </div>
    </section>
  );
}

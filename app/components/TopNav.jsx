'use client';

const ABAS = {
  inicio: 'Início',
  treino: 'Questões',
  hoje: 'Hoje',
  redacao: 'Redação',
  progresso: 'Progresso',
  erros: 'Erros',
};

export function TopNav({
  aba,
  errosCount,
  seguidos,
  tema,
  navegarPara,
  alternarTema,
}) {
  return (
    <header className="topo">
      <div className="topo-miolo">
        <button type="button" className="marca" onClick={() => navegarPara('inicio')}>
          <span className="marca-logo" aria-hidden="true">G</span>
          <span>Meu <em>Gabarito</em></span>
        </button>
        <nav className="nav" aria-label="Navegação principal">
          {Object.entries(ABAS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="nav-btn"
              aria-pressed={aba === key}
              onClick={() => navegarPara(key)}
            >
              {label}
              {key === 'erros' && errosCount > 0 && (
                <span className="nav-badge">{errosCount}</span>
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
  );
}

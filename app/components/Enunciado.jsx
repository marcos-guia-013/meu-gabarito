import { Texto } from './Texto';

export function Enunciado({ q, zoom, onToggleZoom }) {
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

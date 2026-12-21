'use client';

import { Enunciado } from './Enunciado';
import { AREA_COR, AREAS, DIF_LABEL, MATERIA_LABEL } from '../lib/ui';

export function linkAulaYouTube(q) {
  const termos = ['Enem', AREAS[q.area] || '', MATERIA_LABEL[q.materia] || ''];
  if (q.habilidadeTexto) {
    termos.push(q.habilidadeTexto.split(/[.,;]/)[0].slice(0, 65));
  } else if (q.year && q.index) {
    termos.push(String(q.year), `questão ${q.index}`);
  }
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(termos.filter(Boolean).join(' '))}`;
}

export function QuestionCard({
  q,
  index,
  marcada,
  revelada,
  eliminada,
  zoom,
  modo,
  fim,
  verTodas,
  total,
  onMarcar,
  onEliminar,
  onZoom,
  onResponder,
  onAnterior,
  onProxima,
  onCorrigir,
}) {
  const acertou = marcada === q.correctAlternative;
  const isRevelada = fim || revelada;

  return (
    <article className="card q-card" key={q.id || `${q.year}-${q.index}-${index}`}>
      <div className="q-head">
        <div className="q-title">
          <span className="materia-dot" style={{ background: AREA_COR[q.area] || 'var(--brand)' }} />
          <span>
            Questão {index + 1} · Enem {q.year} · {AREAS[q.area] || q.area}
            {q.index ? ` (Q${q.index})` : ''}
          </span>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {q.materia && MATERIA_LABEL[q.materia] && (
            <span className="pill">{MATERIA_LABEL[q.materia]}</span>
          )}
          {q.dificuldade && <span className={`pill pill-${q.dificuldade}`}>{DIF_LABEL[q.dificuldade]}</span>}
          <span className="pill pill-source">{q.fonteLabel}</span>
        </div>
      </div>

      <Enunciado q={q} zoom={zoom} onToggleZoom={onZoom} />

      {q.isCrop && (
        <p className="muted" style={{ fontSize: '0.86rem', margin: '0 0 6px' }}>
          Leia a questão no recorte oficial acima e marque sua alternativa abaixo:
        </p>
      )}

      <div className="alts">
        {q.alternatives.map(a => {
          const isSel = marcada === a.letter;
          const isElim = !!eliminada?.[a.letter];
          const isRight = isRevelada && a.letter === q.correctAlternative;
          const isWrong = isRevelada && isSel && !isRight;
          const cls = [
            'alt',
            isRight ? 'correct' : isWrong ? 'wrong' : isSel ? 'selected' : '',
            isElim && !isRevelada ? 'eliminated' : '',
          ].filter(Boolean).join(' ');

          return (
            <div className="alt-row" key={a.letter}>
              <button
                type="button"
                className={cls}
                disabled={isRevelada}
                aria-pressed={isSel}
                onClick={() => onMarcar(a.letter)}
              >
                <span className="alt-letter">{a.letter}</span>
                <span className="alt-body">
                  {a.text || (q.isCrop ? `Alternativa ${a.letter}` : '')}
                  {a.file && <img src={a.file} alt={`Alternativa ${a.letter}`} loading="lazy" />}
                </span>
                {isRight && <span className="alt-tag">✓ Correta</span>}
                {isWrong && <span className="alt-tag">✗ Sua resposta</span>}
              </button>
              {!isRevelada && (
                <button
                  type="button"
                  className="alt-elim"
                  aria-pressed={isElim}
                  title={`Riscar alternativa ${a.letter}`}
                  aria-label={`Riscar alternativa ${a.letter}`}
                  onClick={() => onEliminar(a.letter)}
                >
                  ✕
                </button>
              )}
            </div>
          );
        })}
      </div>

      {isRevelada && (
        <div className={`feedback ${acertou ? 'ok' : 'err'}`}>
          <p className="feedback-title">
            {acertou
              ? '✓ Você acertou!'
              : `✗ Gabarito: ${q.correctAlternative}${marcada ? ` (você marcou ${marcada})` : ' (em branco)'}`}
          </p>
          {(q.taxaAcerto !== null || q.triB !== null) && (
            <p className="feedback-meta">
              {q.taxaAcerto !== null && <><strong>{q.taxaAcerto}%</strong> dos participantes acertaram no Enem · </>}
              {q.triB !== null && <>Dificuldade TRI (b): <strong>{q.triB}</strong></>}
            </p>
          )}
          {q.competencia && (
            <p className="feedback-meta">
              <strong>{q.competencia}</strong>{q.habilidadeTexto ? ` — ${q.habilidadeTexto}` : ''}
            </p>
          )}
          <div className="feedback-actions">
            <a className="btn btn-sm btn-yt" href={linkAulaYouTube(q)} target="_blank" rel="noopener noreferrer">
              ▶ Ver aula do tópico no YouTube
            </a>
            {!acertou && <span className="pill">Salva no Caderno de Erros</span>}
          </div>
        </div>
      )}

      {!verTodas && (
        <div className="q-footer">
          <button type="button" className="btn btn-sm" disabled={index === 0} onClick={onAnterior}>
            ← Anterior
          </button>
          <span className="kbd-hint">Atalhos: A–E marca · Enter corrige · ← → navega</span>
          <div className="row" style={{ gap: 8 }}>
            {modo === 'estudo' && !isRevelada && (
              <button type="button" className="btn btn-primary btn-sm" disabled={!marcada} onClick={onResponder}>
                Responder
              </button>
            )}
            {index < total - 1 ? (
              <button type="button" className="btn btn-sm" onClick={onProxima}>Próxima →</button>
            ) : !fim && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onCorrigir}>
                Finalizar
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

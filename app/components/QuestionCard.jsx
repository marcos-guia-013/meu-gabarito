'use client';

import { Enunciado } from './Enunciado';
import { QuestionImage } from './QuestionImage';
import { AREA_COR, AREAS, DIF_LABEL, MATERIA_LABEL } from '../lib/ui';
import { obterNoTaxonomia } from '../lib/pedagogia/taxonomia.js';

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
  modo,
  fim,
  verTodas,
  total,
  onMarcar,
  onEliminar,
  onResponder,
  onAnterior,
  onProxima,
  onCorrigir,
}) {
  const acertou = marcada === q.correctAlternative;
  const isRevelada = fim || revelada;
  const exam = q.canonicalQuestion?.exam || {};
  const classification = q.canonicalQuestion?.classification || {};
  const institutionName = exam.institution?.name || q.institution || 'INEP';
  const examName = exam.examName || q.examLabel || 'ENEM';
  const topicLabels = [...new Set([
    ...(classification.topics || []).map(item => item.label),
    ...(classification.subtopics || []).map(item => item.label),
    classification.topic?.label,
    classification.subtopic?.label,
  ].filter(Boolean))];
  const areaLabel = AREAS[q.area] || (classification.area?.id && obterNoTaxonomia(classification.area.id)?.label) || classification.area?.label;
  const subjectLabels = [...new Set([
    ...(classification.subjects || []).map(subject => subject.id ? obterNoTaxonomia(subject.id)?.label || subject.label : subject.label),
    classification.subject?.id ? obterNoTaxonomia(classification.subject.id)?.label || classification.subject.label : MATERIA_LABEL[q.materia],
  ].filter(Boolean))];
  const displayTopics = topicLabels.map(label => {
    const ref = [...(classification.topics || []), ...(classification.subtopics || []), classification.topic, classification.subtopic]
      .find(item => item?.label === label);
    return ref?.id ? obterNoTaxonomia(ref.id)?.label || label : label;
  });

  return (
    <article className="card q-card" key={q.id || `${q.year}-${q.index}-${index}`}>
      <header className="q-head">
        <div className="q-heading-main">
          <p className="q-position">Questão {index + 1} de {total}</p>
          <h2 className="q-title">{examName} {exam.year || q.year}{exam.questionNumber || q.index ? ` · questão ${exam.questionNumber || q.index}` : ''}</h2>
        </div>
        <div className="q-meta">
          <span>{institutionName}</span>
          {exam.phase && <span>Fase {exam.phase}</span>}
          {exam.day && <span>Dia {exam.day}</span>}
          {(exam.booklet?.label || exam.booklet?.code || q.cor) && <span>Caderno {exam.booklet?.label || exam.booklet?.code || q.cor}</span>}
          {q.dificuldade && <span>{DIF_LABEL[q.dificuldade]}</span>}
          {q.fonteLabel && <span>{q.fonteLabel}</span>}
        </div>
        <div className="q-progress" role="progressbar" aria-label="Progresso do treino" aria-valuemin={0} aria-valuemax={total} aria-valuenow={index + 1}>
          <span style={{ width: `${total ? ((index + 1) / total) * 100 : 0}%` }} />
        </div>
      </header>

      <div className="q-classification" aria-label="Classificação pedagógica">
        {areaLabel && <span>{areaLabel}</span>}
        {subjectLabels.map(label => <span key={label}>{label}</span>)}
        {displayTopics.length ? displayTopics.map((label, topicIndex) => <span key={`${label}-${topicIndex}`}>{label}</span>) : <span className="q-unclassified">Assunto ainda não classificado</span>}
      </div>

      <Enunciado q={q} />

      {q.isCrop && (
        <p className="muted" style={{ fontSize: '0.86rem', margin: '0 0 6px' }}>
          Leia o enunciado e as alternativas no recorte e selecione a letra abaixo.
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
              {a.file && <div className="alt-media"><QuestionImage src={a.file} alt={`Imagem da alternativa ${a.letter}`} /></div>}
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

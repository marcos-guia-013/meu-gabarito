import { QuestionImage } from './QuestionImage';
import { Texto } from './Texto';
import { questionContent } from '../lib/questoes/promptPresentation.js';

export function Enunciado({ q }) {
  const { context, files, isScannedOnly, alternativesIntroduction } = questionContent(q);

  return (
    <section className={`question-prompt${isScannedOnly ? ' question-prompt-scanned' : ''}`} aria-label="Enunciado">
      {isScannedOnly && (
        <p className="scan-notice" role="note">
          Esta fonte disponibilizou somente a digitalização. O enunciado e as alternativas não foram extraídos como texto.
        </p>
      )}
      {context && <Texto t={context} />}
      {files.map((file, index) => (
        <QuestionImage key={`${file}-${index}`} src={file} alt={q.imageAlt || ''} scanned={isScannedOnly} />
      ))}
      {alternativesIntroduction && (
        <div className="q-intro"><Texto t={alternativesIntroduction} /></div>
      )}
      {q.descricaoAcessivel?.length > 0 && (
        <details className="question-image-description">
          <summary>Descrição das imagens</summary>
          {q.descricaoAcessivel.map((description, index) => (
            <p key={index}>{description}</p>
          ))}
        </details>
      )}
    </section>
  );
}

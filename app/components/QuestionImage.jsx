'use client';

import { useRef } from 'react';

export function QuestionImage({ src, alt = '', scanned = false }) {
  const dialog = useRef(null);
  if (!src) return null;
  const description = alt || (scanned ? 'Página digitalizada da questão' : 'Imagem de apoio da questão');

  return (
    <figure className={`question-figure${scanned ? ' is-scan' : ''}`}>
      <button
        type="button"
        className="question-image-open"
        aria-label={`Ampliar imagem: ${description}`}
        onClick={() => dialog.current?.showModal()}
      >
        <img src={src} alt={description} loading="lazy" />
      </button>
      {scanned && <figcaption>Página digitalizada preservada integralmente.</figcaption>}
      <dialog
        ref={dialog}
        className="question-image-dialog"
        aria-label={`Imagem ampliada: ${description}`}
        onClick={event => {
          if (event.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="question-image-dialog-tools">
          <span>{description}</span>
          <button type="button" className="btn btn-sm" onClick={() => dialog.current?.close()}>
            Fechar <span aria-hidden="true">×</span>
          </button>
        </div>
        <img src={src} alt={description} />
      </dialog>
    </figure>
  );
}

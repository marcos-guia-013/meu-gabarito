'use client';

import { useEffect, useMemo, useState } from 'react';
import { ANOS, AREA_COR, AREAS, FONTES } from '../lib/ui';
import { listarExames, listarInstituicoes } from '../lib/questoes/catalogo.js';

const INSTITUTIONS = listarInstituicoes();
const EXAMS = listarExames();

export function FiltrosQuestoes({
  ano, setAno, area, setArea, materia, setMateria,
  subjectId, setSubjectId, unitId, setUnitId, topicId, setTopicId, subtopicId, setSubtopicId,
  classificationFilter, setClassificationFilter,
  institutionId, setInstitutionId, examId, setExamId,
  lingua, setLingua, fonte, setFonte, dificuldade, setDificuldade,
  aplicacao, setAplicacao, qtd, setQtd, modo, setModo,
  buscando, onComecar,
}) {
  const [taxonomy, setTaxonomy] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/taxonomia', { signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject(new Error('Taxonomia indisponível')))
      .then(data => setTaxonomy(Array.isArray(data.nodes) ? data.nodes : []))
      .catch(error => { if (error.name !== 'AbortError') setTaxonomy([]); });
    return () => controller.abort();
  }, []);

  const subjects = useMemo(() => taxonomy.filter(node => node.type === 'subject' &&
    (area === 'misto' || node.parentId === `area:${area}`)), [taxonomy, area]);
  const units = useMemo(() => taxonomy.filter(node => node.type === 'unit' && node.parentId === subjectId), [taxonomy, subjectId]);
  const topics = useMemo(() => taxonomy.filter(node => node.type === 'topic' &&
    (unitId ? node.parentId === unitId : node.parentId === subjectId)), [taxonomy, unitId, subjectId]);
  const subtopics = useMemo(() => taxonomy.filter(node => node.type === 'subtopic' && node.parentId === topicId), [taxonomy, topicId]);
  const exams = useMemo(() => EXAMS.filter(exam => exam.institutionId === institutionId), [institutionId]);
  const availableExam = exams.find(exam => exam.id === examId);

  function changeArea(value) {
    setArea(value);
    setMateria('');
    setSubjectId('');
    setUnitId('');
    setTopicId('');
    setSubtopicId('');
  }

  function changeSubject(value) {
    setSubjectId(value);
    setMateria(value ? value.replace(/^subject:/, '') : '');
    setUnitId('');
    setTopicId('');
    setSubtopicId('');
  }

  function changeUnit(value) {
    setUnitId(value);
    setTopicId('');
    setSubtopicId('');
  }

  function changeTopic(value) {
    setTopicId(value);
    setSubtopicId('');
  }

  return (
    <section className="study-filters" aria-label="Filtros de questões">
      <div className="area-tabs" role="group" aria-label="Área do conhecimento">
        {[...Object.entries(AREAS), ['misto', 'Todas as áreas']].map(([key, label]) => (
          <button key={key} type="button" className="area-tab" aria-pressed={area === key} onClick={() => changeArea(key)}>
            <span className="materia-dot" style={{ background: area === key ? '#fff' : AREA_COR[key] }} />
            {label}
          </button>
        ))}
      </div>

      <div className="filter-grid taxonomy-filter-grid">
        <label className="field">
          <span>Instituição</span>
          <select value={institutionId} onChange={event => {
            const nextInstitution = event.target.value;
            const nextExam = EXAMS.find(exam => exam.institutionId === nextInstitution);
            setInstitutionId(nextInstitution);
            setExamId(nextExam?.id || '');
          }}>
            {INSTITUTIONS.map(institution => <option key={institution.id} value={institution.id}>{institution.nome}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Vestibular / exame</span>
          <select value={examId} onChange={event => setExamId(event.target.value)}>
            {exams.map(exam => <option key={exam.id} value={exam.id} disabled={!exam.disponivel}>
              {exam.nome}{exam.disponivel ? '' : ' · sem questões integradas'}
            </option>)}
          </select>
        </label>
        <label className="field">
          <span>Ano</span>
          <select value={ano} onChange={event => setAno(Number(event.target.value))} disabled={!availableExam?.disponivel}>
            {ANOS.map(year => <option key={year} value={year}>{availableExam?.nome || 'Prova'} {year}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Matéria</span>
          <select value={subjectId} onChange={event => changeSubject(event.target.value)}>
            <option value="">Todas / não especificada</option>
            {subjects.map(subject => <option key={subject.id} value={subject.id}>{subject.label}</option>)}
          </select>
        </label>
        {units.length > 0 && (
          <label className="field">
            <span>Unidade temática</span>
            <select value={unitId} onChange={event => changeUnit(event.target.value)} disabled={!subjectId}>
              <option value="">Todas as unidades</option>
              {units.map(unit => <option key={unit.id} value={unit.id}>{unit.label}</option>)}
            </select>
          </label>
        )}
        {(topics.length > 0 || subjectId) && (
          <label className="field">
            <span>Assunto</span>
            <select value={topicId} onChange={event => changeTopic(event.target.value)} disabled={!subjectId}>
              <option value="">Todos os assuntos</option>
              {topics.map(topic => <option key={topic.id} value={topic.id}>{topic.label}</option>)}
            </select>
          </label>
        )}
        {subtopics.length > 0 && (
          <label className="field">
            <span>Subassunto</span>
            <select value={subtopicId} onChange={event => setSubtopicId(event.target.value)}>
              <option value="">Todos os subassuntos</option>
              {subtopics.map(subtopic => <option key={subtopic.id} value={subtopic.id}>{subtopic.label}</option>)}
            </select>
          </label>
        )}
      </div>

      <details className="advanced-filters">
        <summary>Outros filtros</summary>
        <div className="filter-grid advanced-filter-grid">
          <label className="field">
            <span>Classificação do conteúdo</span>
            <select value={classificationFilter} onChange={event => setClassificationFilter(event.target.value)}>
              <option value="">Todas</option>
              <option value="classificadas">Classificadas pedagogicamente</option>
              <option value="nao-classificadas">Sem classificação pedagógica</option>
            </select>
          </label>
        {area === 'linguagens' && (
          <label className="field">
            <span>Idioma</span>
            <select value={lingua} onChange={event => setLingua(event.target.value)}>
              <option value="ingles">Inglês</option><option value="espanhol">Espanhol</option>
            </select>
          </label>
        )}
        <label className="field">
          <span>Fonte de questões</span>
          <select value={fonte} onChange={event => setFonte(event.target.value)}>
            {FONTES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Dificuldade</span>
          <select value={dificuldade} onChange={event => setDificuldade(event.target.value)}>
            <option value="">Todas</option><option value="facil">Fácil</option><option value="media">Média</option><option value="dificil">Difícil</option>
          </select>
        </label>
        <label className="field">
          <span>Aplicação</span>
          <select value={aplicacao} onChange={event => setAplicacao(event.target.value)}>
            <option value="Regular">Regular</option><option value="Reaplicação">Reaplicação / PPL</option>
          </select>
        </label>
        <label className="field">
          <span>Quantidade</span>
          <select value={qtd} onChange={event => setQtd(Number(event.target.value))}>
            {[5, 10, 15, 20, 45].map(number => <option key={number} value={number}>{number} questões</option>)}
          </select>
        </label>
        </div>
      </details>

      <p className="taxonomy-note">
        A navegação usa a taxonomia do projeto. Questões sem vínculo confirmado permanecem sem classificação; assuntos sem questões vinculadas não recebem associações automáticas.
      </p>
      <div className="filter-footer">
        <div className="mode-switch" role="group" aria-label="Modo de resolução">
          <button type="button" aria-pressed={modo === 'estudo'} onClick={() => setModo('estudo')}>Modo estudo</button>
          <button type="button" aria-pressed={modo === 'simulado'} onClick={() => setModo('simulado')}>Modo simulado</button>
        </div>
        <button type="button" className="btn btn-primary" disabled={buscando || !availableExam?.disponivel} onClick={onComecar}>
          {buscando ? 'Buscando questões…' : availableExam?.disponivel ? `Começar ${qtd} questões` : 'Questões ainda não integradas'}
        </button>
      </div>
    </section>
  );
}

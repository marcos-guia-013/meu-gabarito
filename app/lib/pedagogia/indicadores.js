function linked(question, topicId) {
  const classification = question?.canonicalQuestion?.classification || question?.classification || {};
  return (classification.topics || []).some(item => (typeof item === 'string' ? item : item.id) === topicId) ||
    (classification.topic?.id || classification.topicId) === topicId ||
    (question?.topicIds || []).includes(topicId);
}

function signal(value, sampleSize, unit = null) {
  return sampleSize ? { status: 'measured', value, sampleSize, unit } : { status: 'unknown', value: null, sampleSize: 0, unit };
}

export function resumirEvidenciasDoAssunto({ topicId, questions = [], attempts = [], scope = {} }) {
  const selected = questions.filter(question => linked(question, topicId));
  const matchedAttempts = attempts.filter(attempt => attempt.topicId === topicId || attempt.topicIds?.includes(topicId));
  const difficultyValues = selected.map(question => question?.canonicalQuestion?.pedagogy?.difficulty?.value ?? question?.pedagogy?.difficulty?.value)
    .filter(value => ({ easy: 1, medium: 2, hard: 3 })[value]);
  const difficultyMean = difficultyValues.length
    ? difficultyValues.reduce((total, value) => total + ({ easy: 1, medium: 2, hard: 3 })[value], 0) / difficultyValues.length
    : null;
  const mistakes = matchedAttempts.filter(attempt => attempt.correct === false || attempt.isCorrect === false).length;
  const answered = matchedAttempts.filter(attempt => typeof attempt.correct === 'boolean' || typeof attempt.isCorrect === 'boolean').length;
  const totalInScope = Number.isFinite(scope.totalQuestions) ? scope.totalQuestions : null;
  return {
    topicId,
    scope: { ...scope },
    questionCount: signal(selected.length, questions.length, 'questions in supplied corpus'),
    frequencyRate: totalInScope > 0
      ? { status: 'measured', value: selected.length / totalInScope, sampleSize: totalInScope, unit: 'share of supplied corpus' }
      : { status: 'unknown', value: null, sampleSize: 0, unit: 'share of corpus; denominator unavailable' },
    averageDifficulty: signal(difficultyMean, difficultyValues.length, 'ordinal 1–3; source classification'),
    studentErrorRate: answered ? { status: 'measured', value: mistakes / answered, sampleSize: answered, unit: 'share of linked answered attempts' }
      : { status: 'unknown', value: null, sampleSize: 0, unit: 'share of linked answered attempts' },
    prerequisites: [...new Set(selected.flatMap(question => question?.canonicalQuestion?.pedagogy?.prerequisiteIds || question?.pedagogy?.prerequisiteIds || []))],
  };
}

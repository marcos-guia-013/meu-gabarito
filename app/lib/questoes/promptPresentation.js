export function questionContent(q = {}) {
  const blocks = q.canonicalQuestion?.prompt?.blocks || [];
  const canonicalText = blocks.filter(block => block.type === 'text' && block.id !== 'alternatives-introduction').map(block => block.text || '').join('\n');
  const canonicalIntroduction = blocks.filter(block => block.type === 'text' && block.id === 'alternatives-introduction').map(block => block.text || '').join('\n');
  const context = typeof q.context === 'string' && q.context.trim() ? q.context : canonicalText;
  const alternativesIntroduction = typeof q.alternativesIntroduction === 'string' && q.alternativesIntroduction.trim()
    ? q.alternativesIntroduction
    : canonicalIntroduction;
  const sameText = context.trim().replace(/\s+/g, ' ') === alternativesIntroduction.trim().replace(/\s+/g, ' ');
  const rawFiles = Array.isArray(q.files) && q.files.length
    ? q.files
    : blocks.filter(block => block.type === 'image').map(block => block.asset?.uri).filter(Boolean);
  const files = q.isCrop && context.trim()
    ? []
    : rawFiles.filter(uri => typeof uri === 'string' && uri && !context.includes(uri));
  const isScannedOnly = !!q.isCrop && !context.trim();
  return { context, files, isScannedOnly, alternativesIntroduction: sameText ? '' : alternativesIntroduction };
}

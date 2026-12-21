import { QuestionImage } from './QuestionImage';

export function Texto({ t }) {
  if (!t) return null;
  const blocos = String(t).split(/(!\[[^\]]*\]\([^)]+\)|\*\*[^*]+\*\*|##\s[^\n]+)/);
  return (
    <div className="q-text">
      {blocos.map((s, i) => {
        const img = s.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (img) return <QuestionImage key={i} src={img[2]} alt={img[1]} />;
        if (s.startsWith('**') && s.endsWith('**')) return <strong key={i}>{s.slice(2, -2)}</strong>;
        if (s.startsWith('## ')) return <strong key={i} style={{ display: 'block', fontSize: '1.05em', marginBottom: 4 }}>{s.slice(3)}</strong>;
        return s;
      })}
    </div>
  );
}

const API='https://api.enem.dev/v1';
// posição das áreas nas provas de 2017 em diante
const INICIO={linguagens:1,'ciencias-humanas':46,'ciencias-natureza':91,matematica:136};
// separação aproximada por palavras-chave
const CHAVES={
 fisica:/velocidade|força|energia|elétric|corrente|tensão|onda|frequência|calor|temperatura|pressão|óptic|lente|espelho|potência|aceleração|circuito|resistor|magnétic/gi,
 quimica:/reação|molécul|átomo|\bmol\b|solução|concentração|ácido|\bbase\b|oxida|composto|ligaç|orgânic|\bpH\b|substância|íon|polímero|massa molar/gi,
 biologia:/célul|gene|DNA|espécie|organismo|ecossistema|vírus|bactéria|planta|animal|proteína|sangue|doença|evolução|hormônio|vacina|fotossíntese/gi};
const materiaDe=q=>{const t=[q.context,q.alternativesIntroduction,...(q.alternatives||[]).map(a=>a.text)].join(' ');
  return Object.entries(CHAVES).map(([m,r])=>[m,(t.match(r)||[]).length]).sort((a,b)=>b[1]-a[1])[0];};

export async function GET(req){
  const p=new URL(req.url).searchParams, ano=Number(p.get('ano')), area=p.get('area');
  if(!(ano>=2017&&ano<=2100)||!Object.hasOwn(INICIO,area)) return Response.json({erro:'Ano ou área inválidos.'},{status:400});
  const r=await fetch(`${API}/exams/${ano}/questions?offset=${INICIO[area]}&limit=44&language=ingles`,{next:{revalidate:86400}});
  if(!r.ok) return Response.json({erro:'O enem.dev não respondeu. Espere um minuto e tente de novo.'},{status:502});
  let lista=(await r.json()).questions.filter(q=>q.discipline===area&&q.correctAlternative);
  const m=p.get('materia');
  if(area==='ciencias-natureza'&&Object.hasOwn(CHAVES,m)) lista=lista.filter(q=>{const [nome,n]=materiaDe(q);return n>0&&nome===m});
  for(let i=lista.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[lista[i],lista[j]]=[lista[j],lista[i]];}
  return Response.json({questoes:lista.slice(0,10)});
}

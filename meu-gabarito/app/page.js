'use client';
import {useEffect,useState} from 'react';
const AREAS={'ciencias-natureza':'Ciências da Natureza',linguagens:'Linguagens','ciencias-humanas':'Ciências Humanas',matematica:'Matemática'};
const ANOS=[2023,2022,2021,2020,2019,2018,2017];
const CHAVE='meu-gabarito-erros';

function Texto({t}){
  if(!t) return null;
  return <div className="texto">{t.split(/(!\[[^\]]*\]\([^)]+\)|\*\*[^*]+\*\*)/).map((s,i)=>{
    const img=s.match(/^!\[[^\]]*\]\(([^)]+)\)$/);
    if(img) return <img key={i} src={img[1]} alt="Imagem da questão"/>;
    if(s.startsWith('**')&&s.endsWith('**')) return <strong key={i}>{s.slice(2,-2)}</strong>;
    return s;
  })}</div>;
}
function Enunciado({q}){
  const extras=(q.files||[]).filter(f=>!q.context?.includes(f));
  return <><Texto t={q.context}/>{extras.map(f=><img key={f} src={f} alt="Imagem da questão"/>)}<Texto t={q.alternativesIntroduction}/></>;
}

export default function Pagina(){
  const [aba,setAba]=useState('treino');
  const [ano,setAno]=useState(2023);
  const [area,setArea]=useState('ciencias-natureza');
  const [qs,setQs]=useState([]);
  const [resp,setResp]=useState({});
  const [fim,setFim]=useState(false);
  const [aviso,setAviso]=useState('');
  const [erros,setErros]=useState([]);
  useEffect(()=>{try{setErros(JSON.parse(localStorage.getItem(CHAVE))||[])}catch{}},[]);
  function salvar(l){setErros(l);try{localStorage.setItem(CHAVE,JSON.stringify(l))}catch{setAviso('O navegador não conseguiu salvar o caderno.')}}
  async function comecar(){
    setAviso('Buscando questões...');setQs([]);setResp({});setFim(false);
    try{
      const r=await fetch(`/api/questoes?ano=${ano}&area=${area}`);const d=await r.json();
      if(!r.ok) throw new Error(d.erro);
      setQs(d.questoes);setAviso(d.questoes.length?'':'Nenhuma questão encontrada. Escolha outro ano.');
    }catch(e){setAviso(e.message||'Não deu para buscar. Confira a internet e tente de novo.')}
  }
  function corrigir(){
    setFim(true);
    const novos=qs.map((q,i)=>({q,marcada:resp[i],id:`${ano}-${q.index}`,area,ano,nota:''}))
      .filter(x=>x.marcada!==x.q.correctAlternative);
    salvar([...novos,...erros.filter(e=>!novos.some(n=>n.id===e.id))]);
  }
  const acertos=qs.filter((q,i)=>resp[i]===q.correctAlternative).length;

  return <main>
    <header><h1>Meu Gabarito</h1>
      <nav>
        <button aria-pressed={aba==='treino'} onClick={()=>setAba('treino')}>Treinar</button>
        <button aria-pressed={aba==='erros'} onClick={()=>setAba('erros')}>Caderno de erros ({erros.length})</button>
      </nav></header>

    {aba==='treino'?<>
      <section className="escolha">
        <label>Ano<select value={ano} onChange={e=>setAno(Number(e.target.value))}>{ANOS.map(a=><option key={a}>{a}</option>)}</select></label>
        <label>Área<select value={area} onChange={e=>setArea(e.target.value)}>{Object.entries(AREAS).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
        <button className="principal" onClick={comecar}>Começar 10 questões</button>
      </section>
      <p role="status">{aviso}</p>
      {fim&&<p className="placar">Você acertou {acertos} de {qs.length}.</p>}
      {qs.map((q,i)=><article key={q.index}>
        <h2>Questão {i+1}</h2><Enunciado q={q}/>
        {q.alternatives.map(a=>{
          const marcada=resp[i]===a.letter;
          const estado=fim?(a.letter===q.correctAlternative?'certa':marcada?'errada':''):marcada?'marcada':'';
          return <button key={a.letter} className={`alt ${estado}`} disabled={fim} aria-pressed={marcada}
            onClick={()=>setResp({...resp,[i]:a.letter})}>
            <b>{a.letter}</b><span>{a.text}{a.file&&<img src={a.file} alt={`Alternativa ${a.letter}`}/>}</span>
            {fim&&a.letter===q.correctAlternative&&<em>correta</em>}{fim&&marcada&&a.letter!==q.correctAlternative&&<em>sua resposta</em>}
          </button>})}
      </article>)}
      {qs.length>0&&!fim&&<button className="principal" onClick={corrigir}>Corrigir ({Object.keys(resp).length}/{qs.length} marcadas)</button>}
    </>:<>
      {!erros.length&&<p>Seu caderno está vazio. Faça um treino e as questões erradas aparecem aqui.</p>}
      {erros.map(e=><article key={e.id}>
        <h2>{AREAS[e.area]}, Enem {e.ano}, questão {e.q.index}</h2>
        <details><summary>Ver a questão</summary><Enunciado q={e.q}/>
          {e.q.alternatives.map(a=><div key={a.letter}><b>{a.letter}) </b>{a.text}{a.file&&<img src={a.file} alt={`Alternativa ${a.letter}`}/>}</div>)}
        </details>
        <p>Você marcou: {e.marcada||'nada'}</p>
        <details><summary>Ver a resposta certa</summary><p>{e.q.correctAlternative}</p></details>
        <label>Por que errei<textarea value={e.nota} onChange={ev=>salvar(erros.map(x=>x.id===e.id?{...x,nota:ev.target.value}:x))}/></label>
        <button onClick={()=>salvar(erros.filter(x=>x.id!==e.id))}>Já aprendi, remover</button>
      </article>)}
    </>}
  </main>;
}

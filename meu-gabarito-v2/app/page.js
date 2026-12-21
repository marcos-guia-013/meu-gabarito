'use client';
import {useEffect,useState} from 'react';
import plano from './plano.json';
const AREAS={'ciencias-natureza':'Ciências da Natureza',linguagens:'Linguagens','ciencias-humanas':'Ciências Humanas',matematica:'Matemática'};
const ANOS=[2023,2022,2021,2020,2019,2018,2017];
const CHAVE='meu-gabarito-erros';
const dia=(d=new Date())=>d.toLocaleDateString('sv-SE');
const br=d=>d.split('-').reverse().slice(0,2).join('/');
const relogio=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
const ABAS={hoje:'Hoje',treino:'Treinar',redacao:'Redação',progresso:'Progresso',erros:'Erros'};
const TEMAS=['Os desafios da saúde mental entre jovens no Brasil','Caminhos para reduzir o desperdício de alimentos','O acesso à água potável em questão no Brasil','Desinformação nas redes e seus efeitos na sociedade','A valorização das culturas regionais brasileiras','Mobilidade urbana e desigualdade no Brasil'];
const COMP=['Escrevi na norma culta','Entendi o tema e usei repertório','Organizei argumentos em defesa de uma tese','Liguei bem frases e parágrafos','Fiz proposta com agente, ação, meio, finalidade e detalhe'];
const cor=t=>['Física','Química','Biologia','Redação','Inglês','Linguagens','Matemática'].findIndex(k=>t.startsWith(k));

function useSalvo(chave,inicial){
  const [v,set]=useState(inicial);
  useEffect(()=>{try{const x=JSON.parse(localStorage.getItem(chave));if(x)set(x)}catch{}},[chave]);
  return [v,n=>{set(n);try{localStorage.setItem(chave,JSON.stringify(n))}catch{}}];
}
function Redacao({feitas,salvarFeitas}){
  const [i,setI]=useState(0);
  const [fimEm,setFimEm]=useState(0);
  const [agora,setAgora]=useState(0);
  const [ok,setOk]=useState({});
  const [texto,setTexto]=useSalvo('mg-redacao','');
  useEffect(()=>{if(!fimEm)return;const t=setInterval(()=>setAgora(Date.now()),500);return()=>clearInterval(t)},[fimEm]);
  const resta=fimEm?Math.max(0,Math.round((fimEm-agora)/1000)):3600;
  return <article><h2>{TEMAS[i]}</h2>
    <p><button onClick={()=>setI((i+1)%TEMAS.length)}>Outro tema</button> <button className="principal" onClick={()=>{setAgora(Date.now());setFimEm(fimEm?0:Date.now()+3600000)}}>{fimEm?'Zerar cronômetro':'Começar 1 hora'}</button></p>
    <p className="placar">{relogio(resta)}</p>
    <label>Sua redação<textarea className="grande" value={texto} onChange={e=>setTexto(e.target.value)}/></label>
    <p>{texto.trim()?texto.trim().split(/\s+/).length:0} palavras</p>
    <h2>Confira as 5 competências</h2>
    {COMP.map((c,n)=><label className="linha" key={c}><input type="checkbox" checked={!!ok[n]} onChange={e=>setOk({...ok,[n]:e.target.checked})}/>{c}</label>)}
    <button onClick={()=>{salvarFeitas([...feitas,dia()]);setOk({})}}>Marcar redação como feita ({feitas.length})</button>
  </article>;
}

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
  const [aba,setAba]=useState('hoje');
  const [ano,setAno]=useState(2023);
  const [area,setArea]=useState('ciencias-natureza');
  const [qs,setQs]=useState([]);
  const [resp,setResp]=useState({});
  const [fim,setFim]=useState(false);
  const [aviso,setAviso]=useState('');
  const [erros,setErros]=useState([]);
  const [materia,setMateria]=useState('');
  const [hist,setHist]=useSalvo('mg-hist',[]);
  const [feitos,setFeitos]=useSalvo('mg-feitos',{});
  const [redacoes,setRedacoes]=useSalvo('mg-redacoes',[]);
  const [data,setData]=useState('2026-12-21');
  const [seg,setSeg]=useState(0);
  useEffect(()=>{const h=dia();setData(plano.find(x=>x.d>=h)?.d||plano.at(-1).d)},[]);
  useEffect(()=>{if(!qs.length||fim)return;const t=setInterval(()=>setSeg(s=>s+1),1000);return()=>clearInterval(t)},[qs,fim]);
  const hoje=plano.find(x=>x.d===data);
  const n=plano.indexOf(hoje);
  const prontos=hoje.b.filter((_,i)=>feitos[`${data}|${i}`]).length;
  const ativos=new Set([...hist.map(h=>h.data),...redacoes,...Object.keys(feitos).filter(k=>feitos[k]).map(k=>k.split('|')[0])]);
  let seguidos=0;{const d=new Date();if(!ativos.has(dia(d)))d.setDate(d.getDate()-1);while(ativos.has(dia(d))){seguidos++;d.setDate(d.getDate()-1)}}
  function baixar(){const o={};Object.keys(localStorage).filter(k=>/^(mg-|meu-gabarito)/.test(k)).forEach(k=>o[k]=localStorage.getItem(k));
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)]));a.download='meu-progresso.json';a.click();}
  async function restaurar(f){try{Object.entries(JSON.parse(await f.text())).forEach(([k,v])=>{if(/^(mg-|meu-gabarito)/.test(k))localStorage.setItem(k,v)});location.reload()}catch{alert('Arquivo inválido.')}}
  useEffect(()=>{try{setErros(JSON.parse(localStorage.getItem(CHAVE))||[])}catch{}},[]);
  function salvar(l){setErros(l);try{localStorage.setItem(CHAVE,JSON.stringify(l))}catch{setAviso('O navegador não conseguiu salvar o caderno.')}}
  async function comecar(){
    setAviso('Buscando questões...');setQs([]);setResp({});setFim(false);setSeg(0);
    try{
      const r=await fetch(`/api/questoes?ano=${ano}&area=${area}&materia=${materia}`);const d=await r.json();
      if(!r.ok) throw new Error(d.erro);
      setQs(d.questoes);setAviso(d.questoes.length?'':'Nenhuma questão encontrada. Escolha outro ano.');
    }catch(e){setAviso(e.message||'Não deu para buscar. Confira a internet e tente de novo.')}
  }
  function corrigir(){
    setFim(true);
    const novos=qs.map((q,i)=>({q,marcada:resp[i],id:`${ano}-${q.index}`,area,ano,nota:''}))
      .filter(x=>x.marcada!==x.q.correctAlternative);
    setHist([...hist,{data:dia(),area,acertos,total:qs.length,seg}]);
    salvar([...novos,...erros.filter(e=>!novos.some(n=>n.id===e.id))]);
  }
  const acertos=qs.filter((q,i)=>resp[i]===q.correctAlternative).length;

  return <main>
    <header><h1>Meu Gabarito</h1>
      <nav>{Object.entries(ABAS).map(([k,v])=><button key={k} aria-pressed={aba===k} onClick={()=>setAba(k)}>{v}{k==='erros'?` (${erros.length})`:''}</button>)}</nav></header>

    {aba==='hoje'&&<>
      <div className="dias"><button disabled={n===0} onClick={()=>setData(plano[n-1].d)}>Anterior</button><strong>{br(data)}</strong><button disabled={n===plano.length-1} onClick={()=>setData(plano[n+1].d)}>Próximo</button></div>
      <progress max={hoje.b.length} value={prontos}/><p>{prontos} de {hoje.b.length} blocos concluídos</p>
      {hoje.b.map(([h,t],i)=>{const k=`${data}|${i}`;return <label key={k} className={`bloco c${cor(t)} ${feitos[k]?'feito':''}`}>
        <input type="checkbox" checked={!!feitos[k]} onChange={e=>setFeitos({...feitos,[k]:e.target.checked})}/><span><b>{t}</b><br/>{h}</span></label>})}
    </>}
    {aba==='redacao'&&<Redacao feitas={redacoes} salvarFeitas={setRedacoes}/>}
    {aba==='progresso'&&<>
      <p className="placar">{seguidos} dias seguidos, {hist.reduce((s,h)=>s+h.total,0)} questões, {redacoes.length} redações</p>
      {Object.entries(AREAS).map(([k,v])=>{const l=hist.filter(h=>h.area===k),t=l.reduce((s,h)=>s+h.total,0),c=l.reduce((s,h)=>s+h.acertos,0);
        return <article key={k}><h2>{v}</h2><progress max={t||1} value={c}/><p>{t?`${Math.round(100*c/t)}% de acerto em ${t} questões`:'Sem treinos ainda.'}</p></article>})}
      {hist.slice(-5).reverse().map((h,i)=><p key={i}>{br(h.data)}: {h.acertos}/{h.total} em {relogio(h.seg)}</p>)}
      <p><button onClick={baixar}>Baixar cópia do progresso</button></p>
      <label>Restaurar cópia<input type="file" accept=".json" onChange={e=>e.target.files[0]&&restaurar(e.target.files[0])}/></label>
    </>}
    {aba==='treino'&&<>
      <section className="escolha">
        <label>Ano<select value={ano} onChange={e=>setAno(Number(e.target.value))}>{ANOS.map(a=><option key={a}>{a}</option>)}</select></label>
        <label>Área<select value={area} onChange={e=>setArea(e.target.value)}>{Object.entries(AREAS).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
        {area==='ciencias-natureza'&&<label>Matéria<select value={materia} onChange={e=>setMateria(e.target.value)}><option value="">Todas</option><option value="fisica">Física (aproximado)</option><option value="quimica">Química (aproximado)</option><option value="biologia">Biologia (aproximado)</option></select></label>}
        <button className="principal" onClick={comecar}>Começar 10 questões</button>
      </section>
      <p role="status">{aviso}</p>
      {fim&&<p className="placar">Você acertou {acertos} de {qs.length}.</p>}
      {qs.length>0&&<p className="relogio">{relogio(seg)}</p>}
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
    </>}
    {aba==='erros'&&<>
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

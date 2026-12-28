import {z} from 'zod'

export const fields = {
  problem:'Problem', question:'Research question', method:'Methodology', data:'Datasets',
  baseline:'Baselines', metrics:'Evaluation metrics', results:'Key results',
  limits:'Limitations', future:'Future work'
}
export type Field = keyof typeof fields
export const keys = Object.keys(fields) as Field[]
const cues:Record<Field, RegExp>={
  problem:/problem|challenge|difficult|we address|suffer|bottleneck/i,
  question:/research question|we (ask|investigate|explore|study|examine)|whether|\?$/i,
  method:/method|propose|introduce|we (use|train|develop)|architecture|our approach|model consists/i,
  data:/data\s?set|corpus|corpora|trained on|samples|participants|benchmark|imagenet|cifar/i,
  baseline:/baseline|compared (with|to)|prior work|control group|outperform/i,
  metrics:/metric|accuracy|precision|recall|f1|bleu|perplexity|error rate|auc|measured/i,
  results:/results?|improv|achiev|we (find|found|show|demonstrate)|significant|outperform|increase|decrease|reduc/i,
  limits:/limitation|limited|drawback|however|fail|weakness|cannot|does not/i,
  future:/future|further work|we plan|remains open/i
}
export type Passage={page:number,text:string,id:string,vector?:number[]}
export type Paper={
  id:string,title:string,author:string,year:string,collection:string,pages:string[],
  status:'Ready'|'Failed'|'Processing'|'Pending'|'Deleting',chunks:Passage[],hash:string,
  file?:File,created:number,ms:number,attempt:number,error?:string,parser:string,index:string,
  filename?:string,uploader?:string,sample?:boolean, size?:number
}
export type Hit=Passage & {doc:string}
export const schema=z.object({doc:z.string(),page:z.number().int().positive(),text:z.string().min(1),id:z.string()})
export function extract(p:Paper){
  const rows = p.pages.flatMap((page,i)=>page.split(/(?<=[.?!])\s+|\n+/).map((text,j)=>({text:text.trim(),page:i+1,id:p.id+'-'+i+'-'+j,doc:p.id}))).filter(x=>x.text.length>14)
  const result:Partial<Record<Field,Hit>>={}
  for(const key of keys){
    const row=rows.find(x=>cues[key].test(x.text))
    if(row)result[key]=schema.parse(row)
  }
  return result
}

export function chunk(pages:string[],size=900,overlap=120){
  if(size<=overlap||overlap<0)throw Error('Invalid overlap')
  const chunks:Passage[]=[]
  pages.forEach((page,i)=>{
    for(let start=0;start<page.length;start+=size-overlap){
      const text=page.slice(start,start+size).trim()
      if(text)chunks.push({text,page:i+1,id:i+1+':'+start})
      if(start+size>=page.length)break
    }
  })
  return chunks
}
const stop=new Set('for from what with the and which how are did does this was were that about used use using there their they these paper papers study show tell findings main key compare between across explain give can you me has have any into results summarize summarise please may will could would when where why being each all some many most much according per find out based related list describe provide'.split(' '))
function words(s:string){
  return Array.from(new Set((s.toLowerCase().match(/[\p{L}\d]+/gu)||[]).filter(w=>w.length>2&&!stop.has(w)).map(w=>w.replace(/(ing|es|s)$/,'').slice(0,9))))
}
function vec(s:string){
  const v=Array(384).fill(0)
  for(const w of words(s)){
    let n=0
    for(const c of w)n=(n*31+c.charCodeAt(0))>>>0
    v[n%384]++
  }
  const norm=Math.hypot(...v)||1
  return v.map(x=>x/norm)
}
export function indexPages(pages:string[],size=900,overlap=120){
  return chunk(pages,size,overlap).map(x=>({...x,vector:vec(x.text)}))
}
export type Mode='Hybrid'|'Vector'|'Keyword'
export function search(docs:Paper[],q:string,k=5,mode:Mode='Hybrid',embedding?:number[],rerank=true){
  const compare=/compar|contrast|differ|versus| vs |review/i.test(q)
  const field:Field|undefined=/method|approach|technique/i.test(q)?'method':/limitation|weakness|drawback/i.test(q)?'limits':/dataset|corpus/i.test(q)?'data':keys.find(f=>cues[f].test(q)) || (/finding|result|summar|conclu|review|compare/i.test(q)?'results':undefined)
  let terms=words(q).filter(t=>!['identify','limitatio','limitat','method','methodolo','approach','approache','dataset','weakness','technique','metric','baseline','future','work','data','result','performan','review','conclusio'].includes(t))
  const all=docs.filter(p=>p.status==='Ready')
  const named=all.filter(p=>terms.some(t=>words(p.title).includes(t)&&!['model','learn','language','network','deep','retrieval','generation','attention','transform'].includes(t)))
  const scope=named.length&&!compare?named:all
  if(named.length)terms=terms.filter(t=>!named.some(p=>words(p.title).includes(t)))
  const vector=embedding||vec(q)
  const trace=[compare?'Compare':field?'Extract':'Question','Plan',mode]
  let attempt=0
  function retrieve(tokens:string[]){
    const candidates=scope.flatMap(p=>p.chunks.map(c=>{
      const text=words(c.text)
      const count=tokens.filter(t=>text.includes(t)).length
      const cue=field&&cues[field].test(c.text)?1:0
      const similarity=c.vector?.reduce((s,v,i)=>s+v*vector[i],0)||0
      const good=tokens.length?count>=Math.ceil(tokens.length*.65)||(embedding&&similarity>.46):field?cue:(named.length||compare)
      return {hit:{...c,doc:p.id},lex:count+cue*.6,similarity,good}
    }))
    const top=(key:'lex'|'similarity')=>[...candidates].sort((a,b)=>b[key]-a[key]).slice(0,60)
    const ranks=new Map<typeof candidates[number],number>()
    for(const list of mode==='Hybrid'?[top('lex'),top('similarity')]:[top(mode==='Keyword'?'lex':'similarity')]){
      list.forEach((row,i)=>ranks.set(row,(ranks.get(row)||0)+1/(60+i+1)))
    }
    const ranked=[...ranks.keys()].filter(c=>c.good).sort((a,b)=>ranks.get(b)!-ranks.get(a)!)
    if(rerank)ranked.sort((a,b)=>b.lex-a.lex)
    if(compare){
      const first=new Set(new Map([...ranked].reverse().map(row=>[row.hit.doc,row])).values())
      ranked.sort((a,b)=>Number(first.has(b))-Number(first.has(a)))
    }
    trace.push('Retrieve',...(rerank?['Rerank']:[]),'Grade')
    return ranked.slice(0,k).map(x=>{
      const sentences=x.hit.text.split(/(?<=[.!?])\s+|\n+/)
      const score=(s:string)=>tokens.filter(t=>words(s).includes(t)).length+(field&&cues[field].test(s)?1.5:0)
      const text=sentences.filter(s=>s.trim()).sort((a,b)=>score(b)-score(a))[0]
      return schema.parse({...x.hit,text})
    })
  }
  let hits=retrieve(terms)
  if(!hits.length){
    trace.push('Rewrite')
    attempt++
    const alt:Record<string,string>={corpu:'dataset',shortcom:'limit',weakness:'limit',score:'accuracy',technique:'method',outcome:'result',approach:'method'}
    hits=retrieve(terms.map(t=>alt[t]||t))
  }
  const valid=hits.filter(h=>scope.some(p=>p.id===h.doc&&p.pages[h.page-1]?.includes(h.text)&&p.chunks.some(c=>c.id===h.id&&c.text.includes(h.text))))
  trace.push(valid.length?'Select excerpts':'Abstain','Validate','Record')
  return {hits:valid,trace,attempt}
}
export function disagreement(hits:Hit[]){
  const negative=/no (significant |measurable )?(increase|improvement|gain|effect)|did not improve|decreas|worsen|declin/i
  const positive=/improv|increas|gain|outperform/i
  return hits.some(h=>negative.test(h.text)&&hits.some(y=>y.doc!==h.doc&&!negative.test(y.text)&&positive.test(y.text)))
}






import {openDB} from 'idb'
import {groups,samples} from './samples'
import type {Paper,Hit,Mode} from './engine'

export type Reply={id:string,q:string,scope:string,hits:Hit[],answer:string,trace:string[],rating?:string,comment?:string,ms:number,gen:number,model:string}
export type Thread={id:string,scope:string,owner:string,replies:Reply[]}
export type Run={time:number,mode:string,k:number,recall:number,mrr:number,valid:number,abstain:number,failed:string[],latency:number}
export type Workspace={
 id:string,name:string,members:{name:string,role:string}[],groups:string[],papers:Paper[],threads:Thread[],
 logs:{time:number,id:string,event:string,actor:string}[],runs:Run[],
 config:{mb:number,max:number,size:number,overlap:number,k:number,mode:Mode,rerank:boolean,semantic:boolean,generate:boolean}
}
export function create(name:string,owner:string,demo=false):Workspace{
 return {id:crypto.randomUUID(),name,members:[{name:owner,role:'Admin'}],groups:demo?[...groups]:[],papers:demo?samples():[],threads:[],logs:[],runs:[],config:{mb:25,max:500,size:900,overlap:120,k:5,mode:'Hybrid',rerank:true,semantic:false,generate:false}}
}
const db=openDB('paperwise',1,{upgrade(db){
 db.createObjectStore('spaces',{keyPath:'id'})
 db.createObjectStore('pdf')
}})
export async function initial(){
 const database=await db
 const tx=database.transaction('spaces','readwrite')
 let list:Workspace[]=await tx.store.getAll()
 if(!list.length){
  list=[create('Personal workspace','Alex Morgan',true)]
  await tx.store.put(list[0])
 }
 await tx.done
 return list
}
export async function save(w:Workspace,write?:{id:string,file?:File}){
 const tx=(await db).transaction(['spaces','pdf'],'readwrite')
 await tx.objectStore('spaces').put(w)
 if(write){
   if(write.file)await tx.objectStore('pdf').put(write.file,write.id)
   else await tx.objectStore('pdf').delete(write.id)
 }
 await tx.done
}
export async function original(id:string):Promise<File>{return (await db).get('pdf',id)}
export function parse(file:File,config:Workspace['config']){
 const worker=new Worker(new URL('./parser.ts',import.meta.url),{type:'module'})
 return new Promise<Partial<Paper>>((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Processing timeout')),120000)
   worker.onerror=()=>reject(Error('PDF worker failed'))
   worker.onmessage=e=>{
     if(!e.data.error && !Array.isArray(e.data.pages))return
     clearTimeout(timer)
     if(e.data.error)reject(Error(e.data.error))
     else resolve(e.data)
   }
   worker.postMessage({file,limit:config.max,size:config.size,overlap:config.overlap})
 }).finally(()=>worker.terminate())
}
export async function validate(file:File,mb:number){
 if(!/\.pdf$/i.test(file.name)||(file.type&&file.type!=='application/pdf')||await file.slice(0,5).text()!=='%PDF-')throw Error('Select a valid PDF file.')
 if(file.size>mb*1048576)throw Error('File exceeds '+mb+' MB.')
 const bytes=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
 return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
}
let worker:Worker|undefined
export function model(input:{texts:string[]}|{prompt:string}){
 const instance=worker??=new Worker(new URL('./model.ts',import.meta.url),{type:'module'})
 return new Promise<any>((resolve,reject)=>{
   const timeout=setTimeout(()=>{instance.terminate();worker=undefined;reject(Error('Model timed out'))},180000)
   instance.onerror=()=>{clearTimeout(timeout);reject(Error('Model failed'))}
   instance.onmessage=e=>{
    clearTimeout(timeout)
    
     
     if(e.data.error)reject(Error(e.data.error))
    else resolve(e.data)
   }
   instance.postMessage(input)
 })
}



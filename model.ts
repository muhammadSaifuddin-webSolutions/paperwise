import {pipeline,env} from '@huggingface/transformers'
env.allowLocalModels=false
env.backends.onnx.wasm!.numThreads=1
let encoder:any,writer:any
self.onmessage=async({data:{texts,prompt}})=>{
 try{
  if(texts){
    encoder??=await pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2',{dtype:'q8'})
    const vectors:number[][]=[]
    for(let i=0;i<texts.length;i+=8){
      const batch=await encoder(texts.slice(i,i+8),{pooling:'mean',normalize:true})
      vectors.push(...batch.tolist())
    }
    self.postMessage({vectors})
  }else{
    writer??=await pipeline('text2text-generation','Xenova/flan-t5-small',{dtype:'q8'})
    const out=await writer(prompt,{max_new_tokens:90,do_sample:false})
    self.postMessage({answer:out[0].generated_text})
  }
 }catch{self.postMessage({error:'Model unavailable. Check your connection and browser memory.'})}
}

let model,working=false;
const send=(kind,text,id)=>postMessage({kind,text,id});
self.onmessage=async({data:x})=>{
 if(!x||working||!['load','chat'].includes(x.kind)||typeof x.id!=='number')return;
 if(x.kind==='chat'&&(!model||typeof x.text!=='string'||x.text.length>3000||!Array.isArray(x.history)||x.history.length>8))return;
 working=true;
 try{
  if(x.kind==='load'){
   send('progress','Menyiapkan pustaka di perangkat…',x.id);
   const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js');
   env.allowLocalModels=false;env.useBrowserCache=true;env.backends.onnx.wasm.numThreads=1;env.backends.onnx.wasm.proxy=false;
   model=await pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{device:'wasm',dtype:'q4',progress_callback:p=>{if(p.status==='progress'&&Number.isFinite(p.progress))send('progress','Mengunduh bagian model · '+Math.floor(p.progress)+'%',x.id);}});
   send('ready','AI perangkat siap.',x.id);return;
  }
  send('progress','AI perangkat menyusun jawaban…',x.id);
  const history=x.history.filter(e=>['user','assistant'].includes(e?.role)&&typeof e.content==='string').map(e=>({role:e.role,content:e.content.slice(0,540)}));
  const seq=[{role:'system',content:'Kamu Shiro Aryanzz, asisten lokal tanpa internet. Jawab dalam bahasa pengguna, jujur jika tidak tahu. Jangan mengaku membuka situs, mengirim file, atau menjalankan alat.'},...history,{role:'user',content:x.text}];
  const out=await model(seq,{max_new_tokens:320,do_sample:false,return_full_text:false}),g=out?.[0]?.generated_text;
  const msg=typeof g==='string'?g:Array.isArray(g)?g.at(-1)?.content:'';
  if(typeof msg!=='string'||!msg.trim())throw Error();
  send('answer',msg.trim().slice(0,8000),x.id);
 }catch(e){send('error','AI perangkat belum berhasil. Periksa jaringan unduhan, RAM dan dukungan browser.',x.id);}
 finally{working=false;}
};

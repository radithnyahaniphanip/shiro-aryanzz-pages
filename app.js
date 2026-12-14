'use strict';
const $=id=>document.getElementById(id),chat=$('chat'),input=$('prompt');
let worker=null,ready=false,inflight=null,seq=0,history=[];
function row(role,value){chat.querySelector('.welcome')?.remove();const div=document.createElement('article'),p=document.createElement('p');div.className='row '+role;p.textContent=value;div.append(p);chat.append(div);div.scrollIntoView({block:'nearest'});return {div,p}}
function update(message){$('engine').textContent=message;$('submit').disabled=!!inflight;$('model').textContent=inflight?'Batalkan':ready?'Matikan AI':'Aktifkan AI'}
function download(text,name){const u=URL.createObjectURL(new Blob([text],{type:'text/html;charset=utf-8'})), a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)}
function button(container,title,fn){const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=fn;container.append(b)}
function stop(message){const old=inflight;if(worker)worker.terminate();clearTimeout(old?.timer);worker=null;inflight=null;ready=false;if(old?.out)old.out.p.textContent='Jawaban dibatalkan.';update(message)}
function begin(kind,out,user){
 const id=++seq;inflight={id,kind,out,user,timer:setTimeout(()=>stop('Waktu tunggu habis. Coba perangkat lain atau gunakan alat lokal.'),kind==='load'?300000:150000)};
 worker.postMessage({kind,id,text:user||'',history:history.slice(-8)});update(kind==='load'?'Memuat AI perangkat…':'Menyusun jawaban…');
}
$('model').onclick=()=>{
 if(inflight||ready){stop('AI perangkat dimatikan.');return;}
 if(!confirm('Muat Qwen 0,5B lokal? Unduhan awal sekitar 786 MB dari Hugging Face dan pustaka dari CDN. Isi chat diproses di perangkat, bukan dikirim ke API model.'))return;
 try{
  worker=new Worker('./local-worker.js',{type:'module'});
  worker.onmessage=e=>{const x=e.data;if(x?.id!==inflight?.id||typeof x.text!=='string')return;const job=inflight;
   if(x.kind==='progress'){update(x.text);return;}if(!['ready','answer','error'].includes(x.kind))return;
   clearTimeout(job.timer);inflight=null;
   if(x.kind==='ready')ready=true;
   if(x.kind==='answer'&&job.out){job.out.p.textContent=x.text;history.push({role:'user',content:job.user},{role:'assistant',content:x.text});history=history.slice(-8);}
   if(x.kind==='error'){if(job.out)job.out.p.textContent=x.text;else{worker.terminate();worker=null;ready=false;}}
   update(x.kind==='error'?x.text:'AI perangkat siap.');
  };
  worker.onerror=()=>stop('Browser ini tidak berhasil menjalankan AI lokal.');
  begin('load');
 }catch{stop('Browser ini tidak berhasil menjalankan AI lokal.')}
};
$('reset').onclick=()=>{if(inflight)stop('AI perangkat belum dimuat');history=[];chat.replaceChildren();row('assistant','Chat baru. Model sebelumnya tidak mengingat isi chat lama.');input.value='';input.focus()};
for(const b of document.querySelectorAll('[data-prompt]'))b.onclick=()=>{input.value=b.dataset.prompt;$('send').requestSubmit()};
function website(s){
 const m=s.match(/^(?:tolong\s+)?(?:buat(?:kan)?|bikin(?:kan)?|rancang)\s+(?:website|situs)(?:\s+(?:tentang|untuk))?\s+(.+)$/i);
 if(!m)return null;
 const topic=m[1].trim().slice(0,90),esc=x=>x.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),title=esc(topic[0].toUpperCase()+topic.slice(1));
 const html='<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+title+'</title><style>body{margin:0;background:#f3f2ed;color:#233831;font:16px system-ui}main{max-width:860px;margin:auto;padding:35px 22px}.hero,section{padding:24px;border-radius:22px;margin-bottom:14px}.hero{background:#263d34;color:#fff}section{background:white}a{color:inherit}h1{font-size:clamp(32px,7vw,58px);margin:10px 0}</style><main><div class="hero"><small>ETALASE</small><h1>'+title+'</h1><p>Contoh halaman untuk memperkenalkan '+title+'.</p><a href="#isi">Jelajahi</a></div><section id="isi"><h2>Kenali kami</h2><p>Isi bagian ini dengan informasi yang sudah kamu siapkan.</p></section><section><h2>Kontak dan bantuan</h2><p>Tambahkan kanal kontak resmi saat akan menerbitkan halaman.</p></section></main></html>';
 return {html,title};
}
$('send').onsubmit=e=>{
 e.preventDefault();if(inflight)return;const text=input.value.trim();if(!text)return;
 const spec=shiroMiniIntent(text),web=spec?null:website(text);
 if(!ready&&!spec&&!web){row('assistant','Aktifkan AI perangkat untuk chat bebas. Mini-game dan contoh website bisa dipakai tanpa mengunduh model.');return}
 input.value='';row('user',text);
 if(spec){const {div}=row('assistant','Mini-game lokal siap dimainkan.');const host=document.createElement('div');div.append(host);shiroMiniStart(host,spec);return}
 if(web){const {div}=row('assistant','Pratinjau website contoh siap. Belum dipublikasikan.');const f=document.createElement('iframe');f.title='Pratinjau website';f.setAttribute('sandbox','');f.srcdoc=web.html;div.append(f);button(div,'Unduh HTML',()=>download(web.html,'shiro-website.html'));return}
 const out=row('assistant','Menyiapkan jawaban…');begin('chat',out,text);
};

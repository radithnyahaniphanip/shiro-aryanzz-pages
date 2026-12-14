'use strict';
const $=id=>document.getElementById(id),chat=$('chat'),input=$('prompt');
const previewURLs=new Set();
let forceWeb=false,demoOnce=false;
let worker=null,ready=false,inflight=null,seq=0,history=[];
function row(role,value){chat.querySelector('.welcome')?.remove();const div=document.createElement('article'),p=document.createElement('p');div.className='row '+role;p.textContent=value;div.append(p);chat.append(div);div.scrollIntoView({block:'nearest'});return {div,p}}
function update(message){$('engine').textContent=message;$('submit').disabled=!!inflight;$('model').textContent=inflight?'Batalkan':ready?'Matikan AI':'Aktifkan AI'}
function download(text,name){const u=URL.createObjectURL(new Blob([text],{type:'text/html;charset=utf-8'})), a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)}
function button(container,title,fn){const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=fn;container.append(b)}
function stop(message){const old=inflight;if(worker)worker.terminate();clearTimeout(old?.timer);worker=null;inflight=null;ready=false;if(old?.out)old.out.p.textContent='Jawaban dibatalkan.';update(message)}
function begin(kind,out,user){
 const id=++seq;inflight={id,kind,out,user,timer:setTimeout(()=>stop('Waktu tunggu habis. Coba perangkat lain atau gunakan alat lokal.'),kind==='load'?300000:kind==='website'?240000:150000)};
 worker.postMessage({kind,id,text:user||'',history:history.slice(-8)});update(kind==='load'?'Memuat AI perangkat…':'Menyusun jawaban…');
}
$('model').onclick=()=>{
 if(inflight||ready){stop('AI perangkat dimatikan.');return;}
 if(!confirm('Muat Qwen 0,5B lokal? Unduhan awal sekitar 786 MB dari Hugging Face dan pustaka dari CDN. Isi chat diproses di perangkat, bukan dikirim ke API model.'))return;
 try{
  worker=new Worker('./local-worker.js?v=site-beta-1',{type:'module'});
  worker.onmessage=e=>{const x=e.data;if(x?.id!==inflight?.id||typeof x.text!=='string')return;const job=inflight;
   if(x.kind==='progress'){update(x.text);return;}if(!['ready','answer','error','website'].includes(x.kind))return;
   clearTimeout(job.timer);inflight=null;
   if(x.kind==='ready')ready=true;
   if(x.kind==='answer'&&job.out){job.out.p.textContent=x.text;history.push({role:'user',content:job.user},{role:'assistant',content:x.text});history=history.slice(-8);}
   if(x.kind==='website'&&job.out){
    const result=shiroArtifact(x.text);
    job.out.p.textContent=result?'Model lokal membuat draf website ini. Cek isinya sebelum dipakai.':'Model belum menghasilkan halaman HTML/CSS yang lengkap. Coba persempit fitur atau ulangi. Tidak ada contoh desain yang disisipkan.';
    if(result)showStudio(job.out.div,result);
   }
   if(x.kind==='error'){if(job.out)job.out.p.textContent=x.text;else{worker.terminate();worker=null;ready=false;}}
   update(x.kind==='error'?x.text:'AI perangkat siap.');
  };
  worker.onerror=()=>stop('Browser ini tidak berhasil menjalankan AI lokal.');
  begin('load');
 }catch{stop('Browser ini tidak berhasil menjalankan AI lokal.')}
};
$('reset').onclick=()=>{if(inflight)stop('AI perangkat belum dimuat');history=[];setWeb(false);chat.replaceChildren();for(const url of previewURLs)URL.revokeObjectURL(url);previewURLs.clear();row('assistant','Chat baru. Model sebelumnya tidak mengingat isi chat lama.');input.value='';input.focus()};
function setWeb(on){forceWeb=on;$('web-mode').setAttribute('aria-pressed',String(on));input.placeholder=on?'Ceritakan tujuan, isi, dan suasana websitemu…':'Tulis pesan…'}
$('web-mode').onclick=()=>{setWeb(!forceWeb);input.focus()};
$('web-start').onclick=()=>{setWeb(true);input.focus()};
for(const b of document.querySelectorAll('[data-prompt]'))b.onclick=()=>{demoOnce=b.hasAttribute('data-demo');input.value=b.dataset.prompt;$('send').requestSubmit();demoOnce=false};
function showStudio(div,web){
 const card=document.createElement('section');card.className='studio-preview';
 const meta=document.createElement('div');meta.className='studio-meta';
 const title=document.createElement('strong');title.textContent=web.title;
 const badge=document.createElement('small');badge.textContent=web.label;
 meta.append(badge,title);
 const controls=document.createElement('div');controls.className='preview-actions';controls.setAttribute('aria-label','Kontrol pratinjau');
 const viewport=document.createElement('div');viewport.className='preview-viewport';
 const f=document.createElement('iframe');f.title='Pratinjau website';f.setAttribute('sandbox','allow-same-origin');const previewURL=URL.createObjectURL(new Blob([web.html],{type:'text/html;charset=utf-8'}));previewURLs.add(previewURL);f.src=previewURL;viewport.append(f);
 button(controls,'Ramping',()=>mode(true));button(controls,'Penuh',()=>mode(false));
 const [narrow,full]=controls.children;
 function mode(x){viewport.classList.toggle('narrow',x);narrow.setAttribute('aria-pressed',String(x));full.setAttribute('aria-pressed',String(!x))}
 mode(false);
 button(controls,'Buka penuh',()=>{
  const dialog=document.createElement('dialog');dialog.className='studio-dialog';dialog.setAttribute('aria-label','Pratinjau layar penuh: '+web.title);
  const top=document.createElement('div');top.className='dialog-bar';const cap=document.createElement('strong');cap.textContent=web.title;top.append(cap);
  button(top,'Tutup',()=>dialog.close());const enlarged=f.cloneNode(false);dialog.append(top,enlarged);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();
 });
 button(controls,'Unduh HTML',()=>download(web.html,'shiro-website.html'));
 card.append(meta,controls,viewport);div.append(card);
}
$('send').onsubmit=e=>{
 e.preventDefault();if(inflight)return;const text=input.value.trim();if(!text)return;
 const spec=!forceWeb||demoOnce?shiroMiniIntent(text):null;
 const obvious=!spec&&/\b(?:website|situs|web|landing page|halaman online|dashboard)\b/i.test(text)&&/\b(?:buat\w*|bikin\w*|rancang|desain|generate|create|design|bangun|pengen|mau)\b/i.test(text);
 const wantAI=!demoOnce&&(forceWeb||obvious),web=demoOnce&&!spec?studioSite(text):null;
 if(wantAI&&!ready){row('assistant','Aktifkan AI perangkat dulu untuk membuat draf baru. Ide kamu tetap di kolom pesan. Contoh siap pakai bisa dicoba dari Chat baru.');return}
 if(wantAI){input.value='';row('user',text);const out=row('assistant','Menyiapkan draf website baru…');begin('website',out,text);return}
 if(!ready&&!spec&&!web){row('assistant','Aktifkan AI perangkat untuk chat bebas. Mini-game dan contoh website bisa dipakai tanpa mengunduh model.');return}
 input.value='';row('user',text);
 if(spec){const {div}=row('assistant','Mini-game lokal siap dimainkan.');const host=document.createElement('div');div.append(host);shiroMiniStart(host,spec);return}
 if(web?.unsupported){row('assistant','Edisi GitHub ini belum bisa membuat login, pembayaran, atau database aktif. Minta pratinjau desain tanpa fitur server untuk melihat tampilannya.');return}
 if(web){const {div}=row('assistant','Contoh tata letak siap pakai, bukan hasil model AI.');showStudio(div,web);return}
 const out=row('assistant','Menyiapkan jawaban…');begin('chat',out,text);
};

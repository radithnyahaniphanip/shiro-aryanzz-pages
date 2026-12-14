function craftNormalize(t){return String(t).trim().replace(/^(?:tolong|coba)\s+/i,'')}
function shiroMiniIntent(value){
 const s=craftNormalize(value).toLowerCase();
 if(!/^(?:buat(?:kan|in)?|bikin(?:kan|in)?|bangun|ciptakan|generate|create)\b/.test(s))return null;
 if(!/\b(?:mini[- ]?game|game|gim|permainan)\b/.test(s)||/\b(?:ide|tutorial|prompt|roblox|godot|unity|unreal|multiplayer|backend|apk|3d|battle royale|platformer|full[ -]?stack)\b/.test(s))return null;
 const kind=/\b(?:labirin|maze)\b/.test(s)?'maze':/\b(?:koin|coin|koleksi|tangkap)\b/.test(s)?'coins':null;
 if(!kind)return null;
 const theme=/\b(?:neon|ungu|malam)\b/.test(s)?'neon':/\b(?:laut|biru|air|samudra)\b/.test(s)?'ocean':/\b(?:gurun|pasir|oranye|jingga)\b/.test(s)?'sunset':'forest';
 const size=/\b(?:sulit|besar|hard)\b/.test(s)?11:/\b(?:mudah|kecil|easy)\b/.test(s)?7:9;
 const seed=Array.from(s.slice(0,1200)).reduce((h,c)=>Math.imul(h^c.codePointAt(0),16777619)>>>0,2166136261)||1;
 return {kind,theme,size,seed};
}
function shiroMiniStart(host,spec){
 const title=spec.kind==='maze'?'Labirin '+({forest:'Rimba',ocean:'Samudra',neon:'Neon',sunset:'Senja'}[spec.theme]):'Kejar Koin';
 const css=':host{display:block}.game{--bg:#101d18;--grid:#25473a;--done:#4be59b;--pop:#ffd75c;--ink:#f2fbf6;color:var(--ink);background:var(--bg);padding:14px;max-width:440px;border:1px solid var(--grid);margin:8px auto;border-radius:19px;font:15px/1.4 system-ui}.game.ocean{--bg:#102747;--grid:#295f88;--done:#72edff}.game.neon{--bg:#241a41;--grid:#5e478b;--done:#eb9fff}.game.sunset{--bg:#3a241c;--grid:#744d30;--done:#ffb978}.head{display:flex;align-items:baseline;justify-content:space-between;gap:10px}h2{margin:0;font-size:19px;color:var(--ink)}p{margin:4px 0 9px;color:#e4ebed}.board{display:grid;gap:2px;padding:5px;background:#0004;border:1px solid var(--grid);border-radius:10px;outline:none;max-width:400px;margin:auto;touch-action:manipulation}.board:focus-visible,button:focus-visible{outline:2px solid var(--done);outline-offset:2px}.cell{aspect-ratio:1;display:grid;place-items:center;border-radius:2px;background:var(--grid);font-size:clamp(10px,3vw,17px);font-weight:700;color:var(--pop)}.cell.wall{background:#05090d}.cell.player{background:var(--done);color:#101624}.cell.goal{background:var(--pop);color:#231f16}.pad{display:grid;grid-template-columns:repeat(4,minmax(42px,1fr)) auto;gap:5px;margin-top:10px}.pad button{min-height:43px;border:1px solid var(--grid);border-radius:10px;background:#0004;color:var(--ink);font-size:18px;touch-action:manipulation}.pad button:last-child{font-size:13px;padding:0 7px}.pad button:active{background:var(--grid)}.flag{font-size:13px;font-weight:700;color:var(--done)}.status{min-height:21px;font-size:13px}@media (max-width:360px){.game{padding:8px}.pad{gap:3px;grid-template-columns:repeat(4,minmax(35px,1fr)) auto}}';
 const root=host.attachShadow?host.attachShadow({mode:'open'}):host,st=document.createElement('style');st.textContent=css+`
.game{padding:clamp(10px,3vw,20px);overflow:hidden;box-shadow:0 12px 28px #0005;background:radial-gradient(ellipse at top,var(--grid),var(--bg) 66%)}
.head{align-items:center}.flag{border:1px solid var(--grid);border-radius:100px;padding:5px 10px;white-space:nowrap;background:var(--bg)}.board{touch-action:none;user-select:none;aspect-ratio:1;box-sizing:border-box;box-shadow:inset 0 0 15px #0009}
.cell{font-size:clamp(9px,3vw,16px);min-width:0;min-height:0}.cell.player,.cell.goal,.cell.coin{box-shadow:inset 0 0 0 1px #fff5}.cell.coin{background:var(--grid);color:#ffe469}
.pad{display:grid;grid-template-columns:repeat(3,minmax(44px,56px)) minmax(74px,1fr);grid-template-rows:repeat(2,46px);gap:5px;max-width:320px;margin:12px auto 5px;align-items:stretch}
.pad button{min-height:44px;justify-self:stretch;padding:0 4px;background:var(--bg);border-color:var(--grid);user-select:none;-webkit-tap-highlight-color:transparent}
.pad button[data-dir="0"]{grid-area:1 / 2}.pad button[data-dir="1"]{grid-area:2 / 2}.pad button[data-dir="2"]{grid-area:2 / 1}.pad button[data-dir="3"]{grid-area:2 / 3}.pad button:last-child{grid-area:2 / 4;color:var(--ink);font:600 12px system-ui}
.status{text-align:center;margin:6px auto 0}.board .player{position:relative;z-index:1;outline:1px solid #fff6}
@media(prefers-reduced-motion:no-preference){.pad button:active{transform:scale(.96)}}`;
 const game=document.createElement('section');game.className='game '+spec.theme;
 const head=document.createElement('div');head.className='head';const h=document.createElement('h2');h.textContent=title;const meter=document.createElement('span');meter.className='flag';head.append(h,meter);
 const hint=document.createElement('p');hint.textContent=spec.kind==='maze'?'Capai petak ★. Geser papan atau pakai tombol arah.':'Ambil 6 koin dalam 25 detik. Geser papan atau pakai tombol arah.';
 const board=document.createElement('div');board.className='board';board.tabIndex=0;board.setAttribute('role','group');board.setAttribute('aria-label','Papan '+title);
 const status=document.createElement('p');status.className='status';status.setAttribute('role','status');
 const pad=document.createElement('div');pad.className='pad';game.append(head,hint,board,pad,status);root.append(st,game);
 const n=spec.size,index=(x,y)=>y*n+x;board.style.gridTemplateColumns='repeat('+n+',minmax(0,1fr))';
 const dirs=[[0,-1],[0,1],[-1,0],[1,0]];let rnd=spec.seed,round=0,map=[],cells=[],pos,goal,coins=0,coin=-1,steps=0,deadline=0,timer=null,ended=false;
 function rand(max){rnd^=rnd<<13;rnd^=rnd>>>17;rnd^=rnd<<5;return (rnd>>>0)%max}
 function carve(){
  map=Array(n*n).fill(false);const path=[[1,1]];map[index(1,1)]=true;
  while(path.length){const [x,y]=path.at(-1),mov=dirs.map(([u,v])=>[x+2*u,y+2*v]).filter(([a,b])=>a>0&&a<n-1&&b>0&&b<n-1&&!map[index(a,b)]);
   if(!mov.length){path.pop();continue}const [a,b]=mov[rand(mov.length)];map[index((x+a)/2,(y+b)/2)]=map[index(a,b)]=true;path.push([a,b]);}
 }
 function nextCoin(){
  const x=pos%n,y=Math.floor(pos/n),opts=[];for(let i=0;i<n*n;i++)if(map[i]&&i!==pos&&Math.abs(i%n-x)+Math.abs(Math.floor(i/n)-y)>=2&&Math.abs(i%n-x)+Math.abs(Math.floor(i/n)-y)<=4)opts.push(i);
  return opts.length?opts[rand(opts.length)]:index(n-2,n-2);
 }
 function reset(){
  if(timer)clearInterval(timer);timer=null;deadline=0;ended=false;coins=0;steps=0;round++;rnd=(spec.seed^Math.imul(round,2654435761))>>>0||1;
  if(spec.kind==='maze')carve();else map=Array.from({length:n*n},(_,i)=>i%n>0&&i%n<n-1&&Math.floor(i/n)>0&&Math.floor(i/n)<n-1);
  goal=index(n-2,n-2);pos=index(1,1);coin=spec.kind==='coins'?nextCoin():-1;
  status.textContent=spec.kind==='maze'?'Cari jalan keluar.':'Siap? Gerakkan pemain untuk mulai.';render();
 }
 function render(){
  if(!cells.length){cells=map.map(()=>{const c=document.createElement('div');c.setAttribute('aria-hidden','true');board.append(c);return c})}
  cells.forEach((c,i)=>{const role=i===pos?'player':i===goal&&spec.kind==='maze'?'goal':!map[i]?'wall':i===coin?'coin':'';c.className='cell '+role;c.textContent=role==='player'?'◆':role==='goal'?'★':role==='coin'?'●':''});
  const sec=deadline?Math.max(0,Math.ceil((deadline-Date.now())/1000)):25;
  meter.textContent=spec.kind==='maze'?steps+' langkah':coins+'/6 · '+sec+' dtk';
 }
 function conclude(s){ended=true;status.textContent=s;if(timer)clearInterval(timer);timer=null;render();}
 function move(d){
  if(ended)return;const [u,v]=dirs[d],x=pos%n+u,y=Math.floor(pos/n)+v;
  if(x<0||y<0||x>=n||y>=n||!map[index(x,y)]){status.textContent='Ada tembok.';return}pos=index(x,y);steps++;
  if(spec.kind==='maze'){if(pos===goal){conclude('Menang! Pintu keluar ditemukan dalam '+steps+' langkah.');return;}status.textContent='Terus cari jalan keluar.';}
  else{
   if(!deadline){deadline=Date.now()+25000;timer=setInterval(()=>{if(!host.isConnected){clearInterval(timer);timer=null;return}if(Date.now()>=deadline){conclude('Waktu habis. Kamu dapat '+coins+' koin.');return}render()},250);}
   if(Date.now()>=deadline){conclude('Waktu habis. Kamu dapat '+coins+' koin.');return}
   if(pos===coin){coins++;if(coins>=6){conclude('Menang! Semua 6 koin terkumpul.');return}coin=nextCoin();status.textContent='Koin didapat! Cari berikutnya.';}else status.textContent='Kejar petak ●.';
  }render();
 }
 for(const [i,[symbol,label]] of [['↑','Atas'],['↓','Bawah'],['←','Kiri'],['→','Kanan']].entries()){const b=document.createElement('button');b.type='button';b.textContent=symbol;b.setAttribute('aria-label',label);b.dataset.dir=i;b.onclick=()=>move(i);pad.append(b)}
 const restart=document.createElement('button');restart.type='button';restart.textContent='Mulai ulang';restart.onclick=reset;pad.append(restart);
 let gesture=null;
 board.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY};board.setPointerCapture(e.pointerId)});
 board.addEventListener('pointercancel',()=>{gesture=null});
 board.addEventListener('lostpointercapture',()=>{gesture=null});
 board.addEventListener('pointerup',e=>{if(gesture?.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;
  const ax=Math.abs(dx),ay=Math.abs(dy);if(Math.max(ax,ay)<20||Math.max(ax,ay)<Math.min(ax,ay)*1.16)return;
  move(ax>ay?(dx>0?3:2):(dy>0?1:0));
 });
 game.addEventListener('keydown',e=>{const d=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(e.key);if(d>=0){e.preventDefault();move(d)}});
 reset();
 return title;
}

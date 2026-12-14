'use strict';
function shiroCleanCSS(text) {
 if(/[<>\\]/.test(text))return '';
 const sheet=new CSSStyleSheet();sheet.replaceSync(text);
 const serialize=(rules,depth=0)=>depth>3?'':Array.from(rules,r=>{
  if(r.type===1){
   const vals=Array.from(r.style,k=>[k,r.style.getPropertyValue(k),r.style.getPropertyPriority(k)])
    .filter(([k,v])=>!/(?:url|image(?:-set)?|paint)\s*\(|(?:https?|data|blob):|[<>\\]/i.test(v))
    .map(([k,v,p])=>k+':'+v+(p?' !important':'')).join(';');
   return vals?r.selectorText+'{'+vals+'}':'';
  }
  if((r.type===4||r.type===12)&&!/[<>\\]/.test(r.conditionText))return (r.type===4?'@media ':'@supports ')+r.conditionText+'{'+serialize(r.cssRules,depth+1)+'}';
  return '';
 }).join('\n');
 return serialize(sheet.cssRules);
}
function shiroArtifact(raw) {
 if(typeof raw!=='string'||raw.length>24000)return null;
 const full=raw.match(/(?:<!doctype html>\s*)?<html(?:\s[^>]*)?>[\s\S]*?<\/html>/i)?.[0];
 if(!full)return null;
 const box=document.createElement('template');box.innerHTML=full;
 const root=box.content;
 for(const e of root.querySelectorAll('script,iframe,object,embed,link,meta,base,form,input,button,textarea,select,img,picture,video,audio,svg,math,template'))e.remove();
 const css=shiroCleanCSS([...root.querySelectorAll('style')].map(e=>e.textContent).join('\n'));
 for(const e of root.querySelectorAll('style,title'))e.remove();
 if(css.length<26||css.length>15000||/[<>]/.test(css))return null;
 const safe=new Set('A ABBR ARTICLE ASIDE B BLOCKQUOTE BR CAPTION CODE DD DETAILS DIV DL DT EM FIGCAPTION FIGURE FOOTER H1 H2 H3 H4 HEADER HR I KBD LI MAIN MARK NAV OL P PRE S SECTION SMALL SPAN STRONG SUMMARY TABLE TBODY TD TH THEAD TIME TR UL'.split(' '));
 for(const e of [...root.querySelectorAll('*')]){
  if(!safe.has(e.tagName)||e.namespaceURI!=='http://www.w3.org/1999/xhtml'){e.remove();continue}
  for(const a of [...e.attributes]){
   if(e.tagName==='A'&&a.name==='href'&&/^#[A-Za-z0-9_-]{1,80}$/.test(a.value))continue;
   if(/^(id|class|title|lang|role|aria-label|aria-labelledby|open|colspan|rowspan|scope)$/.test(a.name)&&a.value.length<200)continue;
   e.removeAttribute(a.name);
  }
 }
 for(const e of root.querySelectorAll('a[href]'))if(![...root.querySelectorAll('[id]')].some(x=>'#'+x.id===e.getAttribute('href')))e.removeAttribute('href');
 const title=root.querySelector('h1')?.textContent.trim().slice(0,88);
 if(!title||!root.querySelector('h2')||root.textContent.trim().length<90||root.querySelectorAll('*').length>600)return null;
 const casing=studioEscape(title);
 const html='<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+casing+'</title><style>'+css+'\nhtml,body{max-width:100%;overflow-wrap:anywhere}*{box-sizing:border-box}pre{white-space:pre-wrap}@media(prefers-reduced-motion:reduce){*{animation:none!important;scroll-behavior:auto!important}}</style><body>'+box.innerHTML+'</body></html>';
 return {title,html,label:'DIBUAT MODEL LOKAL · EKSPERIMEN'};
}

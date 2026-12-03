import {SEED} from './data.js';
import {API_BASE} from './config.js';
import {readBarcodes,prepareZXingModule} from './vendor/es/reader/index.js';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2})+' ج';
const ICON='<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="#24247a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/></svg>';
let products=structuredClone(SEED),cart=[],cat='الكل',hit=null;
try{cart=JSON.parse(localStorage.getItem('alaila-list')||'[]')}catch{}
const save=()=>{try{localStorage.setItem('alaila-list',JSON.stringify(cart))}catch{}};
prepareZXingModule({overrides:{locateFile:(p,pre)=>p.endsWith('.wasm')?'./vendor/zxing_reader.wasm':pre+p},fireImmediately:true});
// variants = sellable options (never shows barcode digits). key = barcode code, internal only.
const variants=p=>p.barcodes.length?p.barcodes.map(b=>({key:b.code,label:b.label||'',price:b.price??p.price})):[{key:'',label:'',price:p.price}];
const find=c=>{for(const p of products){const b=p.barcodes.find(b=>b.code===c);if(b)return [p,b.code]}return null};
const stockTxt=p=>p.stock<=0?['غير متوفر',1]:p.stock<25?['كمية محدودة',1]:['متوفر',0];
function renderChips(){const cats=['الكل',...new Set(products.map(p=>p.cat))];
 $('#chips').innerHTML=cats.map(c=>`<button role="tab" aria-selected="${c===cat}" data-c="${esc(c)}">${esc(c)}</button>`).join('')}
function filtered(){const q=$('#q').value.trim().toLowerCase();
 return products.filter(p=>(cat==='الكل'||p.cat===cat)&&(!q||p.name.toLowerCase().includes(q)))}
function renderGrid(){const list=filtered(),q=$('#q').value.trim();
 $('#count').textContent=`${list.length} منتج`;
 $('#grid').innerHTML=list.map(p=>{const [t,low]=stockTxt(p);
  return `<article class="pc ${hit===p.id?'hit':''}" data-id="${p.id}"><button class="pim" data-open="${p.id}" aria-label="تفاصيل ${esc(p.name)}">${ICON}</button><div class="pb"><span class="cat">${esc(p.cat)}</span><h3>${esc(p.name)}</h3><div class="vars">${variants(p).map(v=>`<div class="v"><span>${esc(v.label)||'السعر'}</span><b>${money(v.price)}</b></div>`).join('')}</div><div class="pr"><small class="${low?'low':''}">${t}</small></div><button class="add" data-open="${p.id}">التفاصيل</button></div></article>`}).join('')
  ||`<div class="empty">لا توجد منتجات مطابقة لـ "${esc(q)}".</div>`}
function sheet(p,key){const [t,low]=stockTxt(p);$('#p-title').textContent=p.name;
 $('#p-body').innerHTML=`<div class="pd"><div class="big">${ICON}</div>${key?'<span class="badge">تم التعرف على المنتج</span>':''}<div class="meta"><span>القسم: <b>${esc(p.cat)}</b></span><span>الحالة: <b class="${low?'low':''}">${t}</b></span></div>${variants(p).map(v=>`<div class="vrow ${v.key&&v.key===key?'hit':''}"><span>${esc(v.label)||'السعر'}</span><b>${money(v.price)}</b><button class="add" data-add="${p.id}" data-k="${esc(v.key)}" ${p.stock<=0?'disabled':''}>أضف لقائمتي</button></div>`).join('')}<div class="row" style="margin-top:14px"><button class="btn ghost" data-close>إغلاق</button></div></div>`;
 if(!$('#prod').open)$('#prod').showModal()}
function line(i){const p=products.find(x=>x.id===i.id);if(!p)return null;const v=variants(p).find(v=>v.key===i.key)||variants(p)[0];return {p,v}}
function renderCart(){let n=0,t=0;
 const rows=cart.map(i=>{const l=line(i);if(!l)return'';n+=i.qty;t+=l.v.price*i.qty;
  return `<div class="it"><span>${esc(l.p.name)}<small>${esc(l.v.label)} · ${money(l.v.price)}</small></span><span class="q"><button data-d="-1" data-id="${i.id}" data-k="${esc(i.key)}" aria-label="أنقص">−</button><b>${i.qty}</b><button data-d="1" data-id="${i.id}" data-k="${esc(i.key)}" aria-label="زِد">+</button></span><b>${money(l.v.price*i.qty)}</b></div>`}).join('');
 $('#cart-n').textContent=n;
 $('#cart').innerHTML=n?rows+`<div class="tot"><span>الإجمالي</span><span>${money(t)}</span></div><div class="row"><button class="btn ghost" id="clear">تفريغ القائمة</button></div>`:'<p class="muted">القائمة فارغة.</p>';
 $('#bar').hidden=!n;$('#bar-n').textContent=`${n} في قائمتي`;$('#bar-t').textContent=money(t);save()}
function add(id,key){id=+id;const i=cart.find(x=>x.id===id&&x.key===key);i?i.qty++:cart.push({id,key,qty:1});renderCart()}
function beep(){try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.frequency.value=880;g.gain.value=.08;o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.09)}catch{}}
const note=t=>$('#scan-note').textContent=t;
function onCode(raw){let code=String(raw).trim();if(/^\d{12}$/.test(code))code='0'+code;if(!code)return;
 const f=find(code);
 if(f){beep();stop();$('#scan').close();cat='الكل';$('#q').value='';hit=f[0].id;renderChips();renderGrid();sheet(f[0],f[1]);setTimeout(()=>{hit=null;renderGrid()},2500)}
 else{stop();if($('#scan').open)$('#scan').close();$('#dlg').showModal()}}
let stream=null,raf=0,busy=false,lastCode='',lastAt=0;const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
const FMT=['EAN13','EAN8','UPCA','UPCE','Code128'];
async function start(){
 if(!navigator.mediaDevices?.getUserMedia){note('الكاميرا غير متاحة. اكتب رقم الباركود أو اختر صورة.');return}
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280}},audio:false})}catch{note('لم يتم السماح بالكاميرا. اكتب الرقم أو اختر صورة.');return}
 const v=$('#video');v.srcObject=stream;await v.play();$('#cam').classList.add('on');$('#start').hidden=true;$('#stop').hidden=false;note('وجّه الكاميرا إلى الباركود.');loop()}
function stop(){cancelAnimationFrame(raf);stream?.getTracks().forEach(t=>t.stop());stream=null;$('#video').srcObject=null;$('#cam').classList.remove('on');$('#start').hidden=false;$('#stop').hidden=true}
async function loop(){const v=$('#video');if(!stream)return;
 if(!busy&&v.videoWidth){busy=true;try{const s=Math.min(1,960/v.videoWidth);cv.width=v.videoWidth*s;cv.height=v.videoHeight*s;cx.drawImage(v,0,0,cv.width,cv.height);
  const r=await readBarcodes(cx.getImageData(0,0,cv.width,cv.height),{formats:FMT,tryHarder:true,maxNumberOfSymbols:1});
  if(r[0]?.text){const t=r[0].text,n=Date.now();if(t!==lastCode||n-lastAt>2500){lastCode=t;lastAt=n;onCode(t)}}}catch{}busy=false}
 raf=requestAnimationFrame(()=>setTimeout(loop,120))}
$('#start').onclick=start;$('#stop').onclick=stop;
$('#file').onchange=async e=>{const f=e.target.files[0];if(!f)return;note('جارٍ قراءة الصورة...');
 try{const r=await readBarcodes(f,{formats:FMT,tryHarder:true,maxNumberOfSymbols:1});r[0]?onCode(r[0].text):note('لم أجد باركوداً في الصورة.')}catch{note('تعذرت قراءة الصورة.')}e.target.value=''};
$('#manual').onsubmit=e=>{e.preventDefault();const c=$('#code').value.replace(/\s/g,'');if(!/^\d{6,14}$/.test(c)){note('اكتب من 6 إلى 14 رقماً.');return}onCode(c);$('#code').value=''};
$('#open-scan').onclick=()=>{note('');$('#scan').showModal()};
$('#scan').addEventListener('close',stop);
$('#search-form').onsubmit=e=>{e.preventDefault();const q=$('#q').value.trim();if(/^\d{6,14}$/.test(q)){const f=find(/^\d{12}$/.test(q)?'0'+q:q);if(f)onCode(q)}};
$('#q').oninput=renderGrid;
$('#chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;cat=b.dataset.c;renderChips();renderGrid()};
$('#grid').onclick=e=>{const o=e.target.closest('[data-open]');if(o)sheet(products.find(p=>p.id==o.dataset.open))};
$('#p-body').onclick=e=>{const a=e.target.closest('[data-add]');if(a){add(a.dataset.add,a.dataset.k);a.textContent='تمت الإضافة ✓'}};
document.addEventListener('click',e=>{if(e.target.closest('[data-close]'))e.target.closest('dialog').close()});
for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{if(e.target===d)d.close()});
$('#open-cart').onclick=$('#bar-open').onclick=()=>$('#cartd').showModal();
$('#cart').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='clear')cart=[];else{const i=cart.find(x=>x.id==b.dataset.id&&x.key===b.dataset.k);i.qty+=+b.dataset.d;if(i.qty<1)cart=cart.filter(x=>x!==i)}renderCart()};
function renderAll(){renderChips();renderGrid();renderCart()}
renderAll();
// Catalogue comes from the Rails API (read-only). If it is asleep or unreachable we keep the baked-in sample.
async function loadApi(){
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),9000);
 try{const r=await fetch(API_BASE+'/api/v2/products',{signal:ctl.signal});if(!r.ok)throw 0;const d=await r.json();
  if(!Array.isArray(d)||!d.length)throw 0;products=d;renderAll();return true}
 catch{return false}finally{clearTimeout(t)}}
loadApi().then(ok=>{if(!ok)setTimeout(loadApi,35000)});
window.__sk={onCode};

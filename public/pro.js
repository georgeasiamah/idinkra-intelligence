/* iDINKRA Intelligence: partner accounts, co-branding, standards checklists, buyer leads,
   sources, downloadable reports, CSV export and analyst reliability.
   Loaded after the main board script; extends its functions in place. */
(function(){
const KB = window.IDK_KB;
const qs = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
const mk = (tag, cls, text) => { const e=document.createElement(tag); if(cls) e.className=cls; if(text!=null) e.textContent=text; return e; };
const STATE = {me:null, brand:null, lastAdvice:null, lastShortlist:null};
const X = window.IDK || {};
const {S,M,REG,INC,PRESETS,compact,val,fmt,select,filtered,computeOpp,renderAll,loadHS,hsSearch,pickHS} = X;
if(!S){ console.warn('iDINKRA board hooks missing'); return; }
window.IDK_PRO = STATE;

/* ---------- styles ---------- */
const css = `
.acct{display:flex;align-items:center;gap:8px}
.acct .btn{text-decoration:none;min-height:38px;padding:7px 12px;font-size:13px}
.acct .who{font-size:12px;color:var(--muted);max-width:220px;line-height:1.3;text-align:right}
.acct .who b{color:var(--text);display:block;font-weight:600}
.pby{font-size:11px;color:var(--muted);letter-spacing:.04em;margin-top:2px}
.plogo{height:40px;width:auto;max-width:160px;object-fit:contain;border-radius:6px;background:#fff;padding:3px}
.toprow{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:8px 0 0}
.topnav{display:flex;gap:14px;flex-wrap:wrap;font-size:13px}
.topnav a{color:var(--muted);text-decoration:none}.topnav a:hover{color:var(--text)}
.modal-bg{position:fixed;inset:0;background:rgba(5,6,18,.72);display:flex;align-items:center;justify-content:center;z-index:1000;padding:16px}
.modal{background:var(--panel);border:1px solid var(--line);border-radius:16px;max-width:420px;width:100%;padding:20px;box-shadow:0 30px 60px -20px #000}
.modal h2{margin:0 0 6px;font-family:'DM Serif Display',serif;font-weight:400}
.modal label{display:block;font-size:12px;color:var(--muted);margin:12px 0 4px}
.modal .row{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}
.modal .err{color:#F2A58E;font-size:13px;min-height:18px;margin-top:8px}
details.kb{border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin-top:10px;background:var(--panel2)}
details.kb summary{cursor:pointer;font-weight:600;font-size:14px;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:32px}
details.kb summary::-webkit-details-marker{display:none}
details.kb summary::after{content:'+';color:var(--purple2);font-size:18px}
details.kb[open] summary::after{content:'–'}
.ck{display:grid;grid-template-columns:18px 1fr;gap:8px;padding:8px 0;border-top:1px solid var(--line)}
.ck:first-of-type{border-top:0}
.ck input{margin-top:3px;accent-color:var(--purple)}
.ck b{font-size:13px;font-weight:600}.ck p{margin:2px 0 0;font-size:12px;color:#CFCBE3;line-height:1.5}
.ck .meta{font-size:11px;color:var(--muted);margin-top:3px}
.who-tag{font-size:10px;font-weight:700;letter-spacing:.06em;border-radius:4px;padding:1px 6px;margin-left:6px;vertical-align:1px;background:#22303a;color:#9CC3E6;text-transform:uppercase}
.who-tag.buyer{background:#2f2448;color:#CDB8FF}.who-tag.importer{background:#1d3a32;color:#8ED6C1}
.ckh{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold2);margin:10px 0 2px;font-weight:600}
.lead{padding:7px 0;border-top:1px solid var(--line);font-size:13px}.lead:first-of-type{border-top:0}
.lead a{font-weight:600;text-decoration:none}.lead p{margin:2px 0 0;font-size:12px;color:#CFCBE3}
.srcs{font-size:11px;color:var(--muted);line-height:1.6;margin-top:12px;border-top:1px solid var(--line);padding-top:10px}
.srcs a{color:var(--purple2)}
.tools{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.tools .btn{min-height:38px;padding:7px 12px;font-size:13px}
.disc{font-size:11px;color:var(--muted);border-left:2px solid var(--gold);padding:4px 0 4px 10px;margin:12px 0 0;line-height:1.5}
.fallback-note{font-size:13px;color:#F2C766;margin:10px 0 4px}
.flinks{display:flex;gap:6px 16px;flex-wrap:wrap;margin:10px 0 4px}
.flinks a{color:var(--text);text-decoration:none;font-weight:500}.flinks a:hover{color:var(--gold2)}
@media (max-width:700px){.acct .who{display:none}}
`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

/* ---------- header: navigation and account ---------- */
function buildHeader(){
  const top = document.querySelector('header.top'); if(!top) return;
  const row = mk('div','toprow'); const acct = mk('div','acct'); acct.id='acct';
  const nav = mk('nav','topnav'); nav.setAttribute('aria-label','Site');
  [['index.html','Home'],['products.html','Export products'],['insights.html','Insights'],['index.html#partners','Partners'],['methodology.html','Methodology'],['api.html','API']].forEach(([h,t])=>{ const a=mk('a',null,t); a.href=h; nav.appendChild(a); });
  row.append(nav, acct); top.after(row);
}
function renderAcct(){
  const box=$('acct'); if(!box) return; box.textContent='';
  const me=STATE.me;
  if(!me||!me.enabled) return;
  if(me.member){
    const w=mk('div','who'); w.append(mk('b',null,me.org.name), document.createTextNode(me.member.name||me.member.email)); box.appendChild(w);
    const u=mk('a','btn ghost','Usage'); u.href='account.html'; box.appendChild(u);
    const o=mk('button','btn ghost','Sign out'); o.type='button'; o.onclick=async()=>{ await fetch('/api/auth/logout',{method:'POST'}); location.reload(); }; box.appendChild(o);
  } else {
    const b=mk('button','btn ghost','Partner sign-in'); b.type='button'; b.onclick=openJoin; box.appendChild(b);
  }
}
function openJoin(){
  const bg=mk('div','modal-bg'); const m=mk('div','modal'); m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true'); m.setAttribute('aria-labelledby','joinT');
  const h=mk('h2',null,'Partner sign-in'); h.id='joinT';
  const p=mk('p','hint','Use the access code your organisation received from iDINKRA. Your activity is reported to your organisation in aggregate.');
  const f=document.createElement('form');
  const field=(id,l,type,ph,ac)=>{ const lb=mk('label',null,l); lb.htmlFor=id; const i=mk('input','in'); i.id=id; i.type=type; i.placeholder=ph||''; i.autocomplete=ac||'off'; i.required=id!=='jName'; f.append(lb,i); return i; };
  const code=field('jCode','Organisation access code','text','XXXX-XXXX-XXXX'), email=field('jEmail','Work email','email','name@organisation.org','email'), name=field('jName','Your name (optional)','text','','name');
  const err=mk('div','err'); err.setAttribute('role','alert');
  const row=mk('div','row'); const c=mk('button','btn ghost','Cancel'); c.type='button'; const s=mk('button','btn','Sign in'); s.type='submit'; row.append(c,s);
  f.append(err,row); m.append(h,p,f); bg.appendChild(m); document.body.appendChild(bg); code.focus();
  const close=()=>bg.remove(); c.onclick=close; bg.addEventListener('click',e=>{ if(e.target===bg) close(); }); bg.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
  f.onsubmit=async e=>{ e.preventDefault(); s.disabled=true; err.textContent='';
    try{ const r=await fetch('/api/auth/join',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code:code.value,email:email.value,name:name.value})}); const j=await r.json().catch(()=>({}));
      if(!r.ok) throw new Error(j.error||'Sign-in failed.'); location.reload(); }
    catch(x){ err.textContent=x.message; s.disabled=false; } };
}

/* ---------- co-branding ---------- */
function applyBrand(org){
  if(!org) return;
  const b=org.brand||{}; STATE.brand={name:org.name, ...b};
  const brand=document.querySelector('header.top .brand'); if(!brand) return;
  const h1=brand.querySelector('h1');
  if(b.logo){ const im=document.createElement('img'); im.className='plogo'; im.src=b.logo; im.alt=org.name; im.referrerPolicy='no-referrer'; brand.insertBefore(im, brand.firstChild); const dv=mk('span','bdiv'); brand.insertBefore(dv, im.nextSibling); }
  if(h1){ h1.textContent=b.title||(org.name+' Market Intelligence'); const pb=mk('div','pby','Powered by iDINKRA Intelligence'); h1.after(pb); }
  if(b.accent){ const i=document.querySelector('.brandbar i'); if(i) i.style.background=b.accent; document.documentElement.style.setProperty('--gold', b.accent); }
  if(b.tagline){ const hp=document.querySelector('.hero-copy p'); if(hp) hp.textContent=b.tagline; }
  const ey=document.querySelector('.hero-copy .eyebrow'); if(ey) ey.textContent=org.name+' · powered by iDINKRA Intelligence';
  document.title=(b.title||org.name+' Market Intelligence')+' · powered by iDINKRA';
}

/* ---------- sources line ---------- */
function sourcesEl(c){
  const d=mk('div','srcs');
  const bits=['Indicators: World Bank WDI, year shown under each figure'];
  if(S.prod) bits.push('Product trade: UN Comtrade ('+(S.prod.source||'')+'), fetched '+new Date(S.prod.fetched_at||Date.now()).toLocaleDateString('en-GB'));
  bits.push('Exchange rates: daily mid-market (fawazahmed0 currency-api)');
  bits.push('Rules and standards reviewed '+(window.IDK_RULES?IDK_RULES.reviewed:'')+' / '+KB.REVIEWED);
  d.append(document.createTextNode(bits.join(' · ')+'. '));
  const a=mk('a',null,'How the scores work'); a.href='methodology.html'; d.append(a, document.createTextNode(' · '));
  const a2=mk('a',null,'All sources and licences'); a2.href='sources.html'; d.append(a2);
  return d;
}

/* ---------- checklist and leads ---------- */
function product(){ return ($('product')&&$('product').value.trim())||''; }
function hs(){ return (S.hs)?S.hs[0]:''; }
function checklistEl(c){
  const origin=$('origin').value, prod=product();
  const det=document.createElement('details'); det.className='kb';
  const sm=document.createElement('summary'); sm.textContent='Standards & paperwork checklist'; det.appendChild(sm);
  if(!prod&&!hs()){ det.appendChild(mk('p','hint','Enter a product (or pick an HS code) in the Advisor to build a checklist for this market.')); return det; }
  const cl=KB.checklist(c.iso3, origin, prod, hs());
  if(!cl.items.length){ det.appendChild(mk('p','hint','No specific checklist for this product family yet. Check the destination authority and your buyer\'s specification.')); return det; }
  const key='idk_ck_'+c.iso3+'_'+(hs()||prod.toLowerCase()).slice(0,30);
  let done={}; try{ done=JSON.parse(localStorage.getItem(key)||'{}'); }catch(e){}
  let sect='';
  cl.items.forEach((x,i)=>{
    if(x.sect!==sect){ sect=x.sect; det.appendChild(mk('div','ckh',sect)); }
    const row=mk('label','ck'); const cb=document.createElement('input'); cb.type='checkbox'; cb.checked=!!done[x.t];
    cb.onchange=()=>{ done[x.t]=cb.checked; try{ localStorage.setItem(key,JSON.stringify(done)); }catch(e){} };
    const body=mk('div'); const b=mk('b',null,x.t); b.appendChild(mk('span','who-tag '+x.who,{exporter:'you',importer:'importer',buyer:'buyer standard'}[x.who])); body.appendChild(b);
    body.appendChild(mk('p',null,x.d));
    if(x.law||x.link){ const m=mk('div','meta'); if(x.law) m.append(document.createTextNode(x.law)); if(x.link){ if(x.law) m.append(document.createTextNode(' · ')); const a=mk('a',null,'official source'); a.href=x.link; a.target='_blank'; a.rel='noopener'; m.append(a); } body.appendChild(m); }
    row.append(cb,body); det.appendChild(row);
  });
  det.appendChild(mk('p','hint','Indicative checklist for '+cl.groupLabel+', reviewed '+KB.REVIEWED+'. Confirm with official sources and your buyer before shipping. Ticks are saved on this device.'));
  return det;
}
function leadsEl(c){
  const L=KB.leads(c.iso3, product(), hs());
  const det=document.createElement('details'); det.className='kb';
  const sm=document.createElement('summary'); sm.textContent='Find buyers in '+c.n; det.appendChild(sm);
  const block=(title,arr)=>{ if(!arr.length) return; det.appendChild(mk('div','ckh',title)); arr.forEach(x=>{ const d=mk('div','lead'); const a=mk('a',null,x.t); a.href=x.url; a.target='_blank'; a.rel='noopener'; d.append(a, mk('p',null,x.d)); det.appendChild(d); }); };
  block('Import-promotion programmes & official tools', L.programmes);
  block('Trade fairs (check dates with the organiser)', L.fairs);
  block('Importer directories', L.directories);
  return det;
}

/* ---------- CBAM estimator ---------- */
STATE.cbam = {qty:1000, intensity:null, paid:0, price:KB.CBAM.eurPrice, year:2026};
function cbamCtx(c){
  const f=(c.acc&&c.acc.flags||[]).find(x=>x.cbam); if(!f) return null;
  const sector=window.IDK_RULES.cbamSector(hs()||null, hs()?'':product()); if(!sector) return null;
  return {market:f.cbam, sector};
}
function cbamInputs(sector){ const I=STATE.cbam; return {...I, intensity: I.intensity!=null&&I.sector===sector ? I.intensity : KB.CBAM.sectors[sector].v}; }
const money=(cur,v)=>cur+(v>=1e6?(v/1e6).toFixed(2)+'m':v>=1e4?Math.round(v/1e3)+'k':Math.round(v).toLocaleString('en-GB'));
function cbamEl(c){
  const ctx=cbamCtx(c); if(!ctx) return null;
  const sec=KB.CBAM.sectors[ctx.sector];
  const det=document.createElement('details'); det.className='kb'; det.open=true;
  const sm=document.createElement('summary'); sm.textContent=(ctx.market==='UK'?'UK':'EU')+' CBAM cost estimator · '+sec.l; det.appendChild(sm);
  const grid=mk('div'); grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:6px';
  const I=cbamInputs(ctx.sector);
  const field=(lbl,key,val,step)=>{ const w=mk('label'); w.style.cssText='font-size:11px;color:var(--muted)'; w.textContent=lbl; const i=mk('input','in'); i.type='number'; i.min='0'; i.step=step||'any'; i.value=val; i.style.marginTop='3px'; i.oninput=()=>{ STATE.cbam[key]=+i.value; if(key==='intensity') STATE.cbam.sector=ctx.sector; draw(); }; w.appendChild(i); grid.appendChild(w); return i; };
  field('Quantity per year ('+(sec.u==='MWh'?'MWh':'tonnes')+')','qty',I.qty,'1');
  field('Emissions intensity','intensity',I.intensity,'0.01');
  field('Carbon price already paid at origin (€/tCO2e)','paid',I.paid,'1');
  if(ctx.market==='EU'){
    field('EU carbon price (€/tCO2e)','price',I.price,'1');
    const w=mk('label'); w.style.cssText='font-size:11px;color:var(--muted)'; w.textContent='Import year'; const sl=mk('select','in'); sl.style.marginTop='3px';
    for(let y=2026;y<=2034;y++){ const o=mk('option',null,String(y)); o.value=y; if(y===I.year) o.selected=true; sl.appendChild(o); }
    sl.onchange=()=>{ STATE.cbam.year=+sl.value; draw(); }; w.appendChild(sl); grid.appendChild(w);
  }
  det.appendChild(grid);
  det.appendChild(mk('p','hint',sec.note+'. Use your verified figure if you have one.'));
  const out=mk('div'); out.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:8px'; det.appendChild(out);
  const note=mk('p','hint'); det.appendChild(note);
  function tile(l,v,r){ const t=mk('div','pm'); t.append(mk('div','l',l), mk('div','v',v), mk('div','r',r||' ')); return t; }
  function draw(){
    const r=KB.CBAM.calc({...cbamInputs(ctx.sector), sector:ctx.sector, market:ctx.market}); out.textContent='';
    if(!r) return;
    if(r.notCovered){ out.appendChild(tile('Status','Not covered','UK CBAM excludes electricity')); return; }
    out.append(tile('Embedded emissions', Math.round(r.emissions).toLocaleString('en-GB')+' t', 'CO2e per year'),
               tile(ctx.market==='UK'?'UK CBAM per year':'Payable for '+r.year, money(r.cur,r.payable), ctx.market==='UK'?'at illustrative sector rate':(+(r.share*100).toFixed(1))+'% of emissions charged'),
               tile('Per '+(sec.u==='MWh'?'MWh':'tonne'), r.cur+r.perUnit.toFixed(2), ctx.market==='EU'?'rising to '+r.cur+r.fullPerUnit.toFixed(0)+' by 2034':'from 1 Jan 2027'));
    const d=S.prod&&S.prod.by[c.iso3];
    note.textContent=(ctx.market==='EU'
      ? 'Indicative. The EU charge is phased in as free allocation falls (2.5% of emissions charged in 2026, 100% from 2034); actual liability deducts free allocation by product benchmark, so plants above benchmark pay more, and EU default values carry mark-ups. Importers below 50 t a year of covered goods are exempt.'
      : 'Indicative, using GOV.UK illustrative sector rates (£ per tCO2e, already net of UK free allowances; final rates are set quarterly from 1 Jan 2027). Importers below £50,000 a year are exempt.')
      +(d&&d.uv?' Average import price here: about $'+Math.round(d.uv*1000).toLocaleString('en-GB')+' per tonne.':'');
  }
  draw();
  return det;
}
function cbamForReport(c){
  const ctx=cbamCtx(c); if(!ctx) return null;
  const inp={...cbamInputs(ctx.sector), sector:ctx.sector, market:ctx.market};
  const r=KB.CBAM.calc(inp); if(!r||r.notCovered) return null;
  const sec=KB.CBAM.sectors[ctx.sector];
  return {market:ctx.market, sector:sec.l, unit:sec.u, qty:inp.qty, intensity:inp.intensity, paid:inp.paid, price:inp.price, ...r};
}

/* ---------- reports and CSV ---------- */
function compactSafe(c){ try{ return compact(c); }catch(e){ return {country:c.n, iso3:c.iso3}; } }
function brandForReport(){ return STATE.brand ? {name:STATE.brand.name, title:STATE.brand.title||'', logo:STATE.brand.logo||'', accent:STATE.brand.accent||''} : null; }
function openReport(payload){
  payload.generated=new Date().toISOString(); payload.brand=brandForReport();
  payload.reviewed={rules:window.IDK_RULES?IDK_RULES.reviewed:'', kb:KB.REVIEWED};
  try{ localStorage.setItem('idk_report', JSON.stringify(payload)); }catch(e){ alert('Your browser blocked local storage, so the report cannot open.'); return; }
  window.open('report.html','_blank');
}
function marketBlock(c){
  const origin=$('origin').value, prod=product(), d=S.prod&&S.prod.by[c.iso3];
  return {name:c.n, iso3:c.iso3, opp:c.opp, rix:c.rix, fin:c.fin, data:compactSafe(c),
    access:(c.acc&&c.acc.access)||[], flags:(c.acc&&c.acc.flags)||[],
    product:d?{value:d.value, year:d.year, cagr:d.cagr, base_year:d.base_year, uv:d.uv}:null,
    suppliers:(S.suppliers&&S.suppliers[c.iso3]&&S.suppliers[c.iso3].suppliers)?{year:S.suppliers[c.iso3].year,total:S.suppliers[c.iso3].total,list:S.suppliers[c.iso3].suppliers.slice(0,8).map(x=>({...x,name:(S.byIso[x.iso3]||{}).n||x.iso3}))}:null,
    checklist:KB.checklist(c.iso3, origin, prod, hs()), leads:KB.leads(c.iso3, prod, hs()), cbam:cbamForReport(c)};
}
function baseReport(){
  const oc=S.byIso[$('origin').value];
  return {product:product(), hs:S.hs?{code:S.hs[0],desc:S.hs[1]}:null, origin:oc?{name:oc.n, iso3:oc.iso3}:null,
    emphasis:(PRESETS&&PRESETS[S.preset])?PRESETS[S.preset].l:'', prodSource:S.prod?{source:S.prod.source, fetched_at:S.prod.fetched_at}:null};
}
function countryReport(c){
  const r=baseReport(); r.type='country'; r.markets=[marketBlock(c)];
  const bo=$('briefOut'); if(bo&&bo.textContent.trim()) r.brief=bo.innerText.trim();
  if(STATE.lastAdvice){ const m=(STATE.lastAdvice.markets||[]).find(x=>x.iso3===c.iso3); if(m) r.advice={markets:[m]}; }
  openReport(r);
}
function shortlistReport(){
  const r=baseReport(); r.type='shortlist';
  const adv=STATE.lastAdvice;
  const isos=adv&&adv.markets&&adv.markets.length ? adv.markets.map(m=>m.iso3) : (STATE.lastShortlist||[]).slice(0,6);
  r.markets=isos.map(i=>S.byIso[i]).filter(Boolean).map(marketBlock);
  r.advice=adv||null; r.shortlist=(STATE.lastShortlist||[]).slice(0,10).map(i=>({iso3:i, name:(S.byIso[i]||{}).n, opp:(S.byIso[i]||{}).opp}));
  openReport(r);
}
function csvCell(v){ if(v==null) return ''; const s=String(v); return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; }
function download(name, text, type){ const b=new Blob([text],{type}); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); }
function exportCSV(list, label){
  const cols=[['Country',c=>c.n],['ISO3',c=>c.iso3],['Region',c=>REG[c.reg]],['Income group',c=>INC[c.inc]],['Opportunity score',c=>c.opp==null?'':c.opp.toFixed(1)],['Regulatory ease',c=>c.rix==null?'':c.rix.toFixed(1)],['Financial stability',c=>c.fin==null?'':c.fin.toFixed(1)]];
  if(S.metric&&!['opp','rix','fin'].includes(S.metric)) cols.push([M[S.metric].l+(M[S.metric].u?' ('+M[S.metric].u+')':''),c=>{ const v=val(c,S.metric); return v==null?'':v; }]);
  if(S.prod) cols.push(['Product imports US$ (HS '+S.prod.hs+')',c=>{ const d=S.prod.by[c.iso3]; return d?d.value:''; }],['Product import growth % p.a.',c=>{ const d=S.prod.by[c.iso3]; return d&&d.cagr!=null?d.cagr.toFixed(2):''; }],['Import unit value US$/kg',c=>{ const d=S.prod.by[c.iso3]; return d&&d.uv?d.uv.toFixed(2):''; }]);
  cols.push(['Preferential access',c=>(c.acc&&c.acc.access||[]).map(x=>x.t).join('; ')],['Barriers flagged',c=>(c.acc&&c.acc.flags||[]).map(x=>x.t+' ['+x.lvl+']').join('; ')]);
  const lines=[cols.map(x=>csvCell(x[0])).join(',')].concat(list.map(c=>cols.map(x=>csvCell(x[1](c))).join(',')));
  lines.push(''); lines.push(csvCell('Source: iDINKRA Intelligence ('+location.host+'), '+new Date().toISOString().slice(0,10)+'. World Bank WDI; UN Comtrade; iDINKRA rules reviewed '+(window.IDK_RULES?IDK_RULES.reviewed:'')+'. Indicative only.'));
  download('idinkra-'+label+'-'+new Date().toISOString().slice(0,10)+'.csv', '﻿'+lines.join('\r\n'), 'text/csv;charset=utf-8');
}

/* ---------- extend the board ---------- */
function extendProfile(){
  window.IDK_HOOKS=window.IDK_HOOKS||{};
  IDK_HOOKS.afterProfile=function(c){
    const p=$('profile'); if(!c) return;
    const brief=$('briefBtn'), anchor=brief?brief.parentElement:null;
    const frag=document.createDocumentFragment();
    if(c.iso3!==$('origin').value){ const cb=cbamEl(c); if(cb) frag.appendChild(cb); frag.appendChild(checklistEl(c)); frag.appendChild(leadsEl(c)); }
    const tools=mk('div','tools'); const rb=mk('button','btn ghost','Download market report (PDF)'); rb.type='button'; rb.onclick=()=>countryReport(c); tools.appendChild(rb);
    frag.appendChild(tools);
    if(anchor) p.insertBefore(frag, anchor); else p.appendChild(frag);
    p.appendChild(sourcesEl(c));
  };
}
function extendAsk(){
  window.IDK_HOOKS=window.IDK_HOOKS||{};
  IDK_HOOKS.ask=async function(core, payload, statusEl){
    let r=await core(payload, statusEl);
    if(!r && /could not finish|Failed to fetch|network|Load failed/i.test(statusEl.textContent)){ statusEl.textContent='Retrying…'; r=await core(payload, statusEl); }
    if(payload.mode==='advisor'){
      STATE.lastShortlist=(payload.candidates||[]).map(x=>x.iso3);
      STATE.lastAdvice=r||null;
      setTimeout(()=>finishAdvisor(!r, payload), 0);
    } else if(r){
      setTimeout(()=>{ const o=$('briefOut'); if(o&&!o.querySelector('.disc')) o.appendChild(disclaimer()); }, 0);
    }
    return r;
  };
}
function disclaimer(){ return mk('p','disc','Guidance generated by the iDINKRA analyst from the data shown and general knowledge. It is not legal, financial or investment advice; verify requirements with official sources and your buyers before committing.'); }
function finishAdvisor(failed, payload){
  const out=$('advOut'); if(!out) return;
  if(failed){
    const stt=$('advStatus'); if(stt) stt.textContent='';
    out.appendChild(mk('p','fallback-note','The analyst is unavailable right now, so here is the data-only shortlist with access and barriers for each market.'));
    (STATE.lastShortlist||[]).slice(0,6).forEach((iso,i)=>{
      const c=S.byIso[iso]; if(!c) return;
      const card=mk('div','mk'); const t=mk('div','t'); t.append(mk('b',null,(i+1)+'. '+c.n), mk('span','fit','Score '+Math.round(c.opp))); card.appendChild(t);
      const d=S.prod&&S.prod.by[c.iso3];
      card.appendChild(mk('div','hint','Reg. ease '+fmt(c.rix,'score')+' · financial stability '+fmt(c.fin,'score')+(d?' · product imports '+fmt(d.value,'usd')+(d.cagr!=null?' · '+fmt(d.cagr,'pct')+' p.a.':''):' · imports '+fmt(val(c,'imp'),'usd'))));
      const ch=mk('div','chips'); (c.acc.access||[]).forEach(x=>ch.appendChild(mk('span','lv ok',x.t))); (c.acc.flags||[]).filter(x=>x.lvl!=='info').forEach(x=>ch.appendChild(mk('span','lv '+x.lvl,x.t))); if(ch.children.length) card.appendChild(ch);
      const vb=mk('button','btn ghost','View profile'); vb.type='button'; vb.style.marginTop='8px'; vb.style.minHeight='38px'; vb.onclick=()=>select(c.iso3); card.appendChild(vb);
      out.appendChild(card);
    });
  } else {
    out.appendChild(disclaimer());
    if(STATE.lastAdvice&&STATE.lastAdvice._partial) out.appendChild(mk('p','hint','Part of the analyst\'s reply was cut short; complete markets are shown.'));
  }
  const tools=mk('div','tools');
  const rb=mk('button','btn','Download report (PDF)'); rb.type='button'; rb.onclick=shortlistReport;
  const cb=mk('button','btn ghost','Export shortlist (CSV)'); cb.type='button'; cb.onclick=()=>exportCSV((STATE.lastShortlist||[]).map(i=>S.byIso[i]).filter(Boolean),'shortlist');
  tools.append(rb,cb); out.appendChild(tools);
}
function addRankCSV(){
  const card=$('rankCard'); if(!card) return;
  const b=mk('button','btn ghost','Export table (CSV)'); b.type='button'; b.style.minHeight='38px'; b.style.padding='6px 12px'; b.style.fontSize='13px';
  b.onclick=()=>{ const m=S.metric, low=M[m]&&M[m].low; const list=filtered().filter(c=>val(c,m)!=null).sort((a,z)=>low?val(a,m)-val(z,m):val(z,m)-val(a,m)); exportCSV(list, (m||'ranking')); };
  const bar=card.querySelector('div[style*="flex"]'); if(bar) bar.appendChild(b); else card.appendChild(b);
}
function footerLinks(){
  const f=document.querySelector('footer'); if(!f) return;
  const l=mk('div','flinks');
  [['methodology.html','Methodology'],['sources.html','Sources & licences'],['insights.html','Insights'],['products.html','Ghana export products'],['api.html','Data API'],['terms.html','Terms of use'],['privacy.html','Privacy']].forEach(([h,t])=>{ const a=mk('a',null,t); a.href=h; l.appendChild(a); });
  f.insertBefore(l, f.firstChild);
}

/* ---------- deep links: ?hs=180500&product=cocoa%20powder&origin=GHA ---------- */
function quickForm(){
  const f=$('qForm'), qp=$('qProduct'), qo=$('qOrigin'), o=$('origin'); if(!f||!o) return;
  qo.innerHTML=o.innerHTML; qo.value=o.value;
  o.addEventListener('change',()=>{ qo.value=o.value; });
  f.onsubmit=e=>{ e.preventDefault(); const v=qp.value.trim(); if(!v){ qp.focus(); return; }
    $('product').value=v.slice(0,120); o.value=qo.value; o.dispatchEvent(new Event('change'));
    const adv=$('advisor'); if(adv) adv.scrollIntoView({behavior:'smooth',block:'start'});
    setTimeout(()=>{ const b=$('advBtn'); if(b) b.click(); }, 350); };
}
async function deepLink(){
  const h=qs.get('hs'), p=qs.get('product'), o=qs.get('origin'), tab=qs.get('tab'), reg=qs.get('region'), run=qs.get('run')==='1';
  if(!X.ready) await new Promise(r=>document.addEventListener('idk:ready',r,{once:true}));
  quickForm();
  if(tab){ const i=['opp','prod','eco','trade','market','sus','fin','regl'].indexOf(tab); const btn=document.querySelectorAll('#tabs button')[i]; if(btn) btn.click(); }
  if(reg&&$('regionF')){ const rf=$('regionF'); if([...rf.options].some(x=>x.value===reg)){ rf.value=reg; rf.dispatchEvent(new Event('change')); } const tr=$('targetReg'); if(tr&&[...tr.options].some(x=>x.value===reg)) tr.value=reg; }
  if(location.hash==='#signin'&&STATE.me&&STATE.me.enabled&&!STATE.me.member) openJoin();
  if(!h&&!p&&!o){ if(tab){ const t=$('tabs'); if(t) t.scrollIntoView({behavior:'smooth'}); } return; }
  if(o&&/^[A-Z]{3}$/.test(o)&&S.byIso[o]&&$('origin')){ $('origin').value=o; }
  if(p&&$('product')) $('product').value=p.slice(0,120);
  if(h&&/^\d{4,6}$/.test(h)&&typeof loadHS==='function'&&typeof hsSearch==='function'&&typeof pickHS==='function'){
    await loadHS(); const hit=hsSearch(h).find(x=>x[0]===h)||hsSearch(h)[0];
    if(hit) await pickHS(hit);
  } else { computeOpp(); renderAll(); }
  if(o&&$('qOrigin')) $('qOrigin').value=$('origin').value;
  if(p&&$('qProduct')) $('qProduct').value=p.slice(0,120);
  const adv=$('advisor'); if(adv) adv.scrollIntoView({behavior:'smooth',block:'start'});
  if(run&&(p||h)) setTimeout(()=>{ const b=$('advBtn'); if(b) b.click(); }, 500);
}

/* ---------- boot ---------- */
async function boot(){
  buildHeader(); footerLinks(); addRankCSV(); if(S.sel&&X.renderProfile) X.renderProfile();
  try{ STATE.me=await fetch('/api/auth/me',{cache:'no-store'}).then(r=>r.ok?r.json():null); }catch(e){ STATE.me=null; }
  renderAcct();
  if(STATE.me&&STATE.me.org) applyBrand(STATE.me.org);
  else if(qs.get('p')){ try{ const b=await fetch('/api/brand?p='+encodeURIComponent(qs.get('p'))).then(r=>r.ok?r.json():null); if(b) applyBrand(b); }catch(e){} }
  deepLink();
}
extendProfile(); extendAsk();
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

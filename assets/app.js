'use strict';
const $=s=>document.querySelector(s), D=window.DCK;
const KOM=new Map(D.kommuner.map(k=>[k.k,k])), NAMN=new Map(D.kommuner.map(k=>[k.n.toLowerCase(),k.k]));
const lan=k=>D.lan[k.k.slice(0,2)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(x,d=0)=>x==null?'saknas':Number(x).toLocaleString('sv-SE',{maximumFractionDigits:d,minimumFractionDigits:0});
// Avrunda till två värdesiffror, eftersom resultaten bara är storleksordningar
const ca=x=>{ if(!x) return 0; const p=10**(Math.floor(Math.log10(Math.abs(x)))-1); return Math.round(x/p)*p; };
const caf=x=>nf(ca(x), ca(x)<1?2:ca(x)<10?1:0);
const src=(...ids)=>ids.map(id=>{const i=KALLOR.findIndex(x=>x.id===id);return i<0?'':`<button type="button" class="src" data-src="${id}" aria-label="Källa ${i+1}: ${esc(KALLOR[i].namn)}">${i+1}</button>`}).join('');
const lagra={ get(k,d){try{return JSON.parse(localStorage.getItem('dck2-'+k))??d}catch{return d}}, set(k,v){try{localStorage.setItem('dck2-'+k,JSON.stringify(v))}catch{}} };

/* ---------- Tillstånd ---------- */
const TABS=['karta','projekt','underlag','jamfor','kallor'];
const S={ tab:'karta', k:'2281', lager:'index', zon:'', vikt:FAKTORER.map(f=>f.vikt), jam:['2281','2580','2080'], sort:['index',-1], filt:'',
  p:{ mw:150, last:80, pue:1.2, varme:true, andel:50, kyl:'slutet', flex:0, svar:'' } };
let egen=lagra.get('egen',{}), svar=lagra.get('svar',{});

/* ---------- Beräkning av index ---------- */
const KLASS=[[49,'under 50 MW',0],[149,'50–149 MW',1],[299,'150–299 MW',2],[499,'300–499 MW',3],[Infinity,'minst 500 MW',4]];
const kapKlass=v=>v==null?null:KLASS.find(c=>v<=c[0]);
const steg=(v,g)=>{let i=0;while(i<g.length&&v>=g[i])i++;return i};
function betyg(k,id){
  if(id==='grid'){const c=kapKlass(lan(k).kap);return c?c[2]:null}
  if(id==='ko')   return lan(k).ans==null?null:4-steg(lan(k).ans,[250,750,1500,3000]);
  if(id==='varme')return k.fj==null?null:steg(k.fj,[50,200,500,1000]);
  if(id==='natur')return k.nat==null?null:4-steg(k.nat,[2,5,10,20]);
  const e=egen[k.k]?.[id]; return e==null||e===''?null:Number(e);
}
function index(k,rader){
  let s=0,w=0,n=0;
  FAKTORER.forEach((f,i)=>{
    const b=betyg(k,f.id), poang=b==null?null:b*25, vikt=S.vikt[i];
    const bidrag=poang!=null&&vikt>0?poang*vikt:null;
    if(bidrag!=null){s+=bidrag;w+=vikt;n++}
    rader?.push({f,poang,vikt,bidrag});
  });
  return {v:w?Math.round(s/w):null,n,s,w};
}
const indexTackning=ix=>`Bygger på ${ix.n} av ${FAKTORER.length} faktorer.`;
const indexNot='Saknade faktorer kan göra jämförelser osäkra.';
const natNot='Andelen skyddad natur är ett grovt kommunmått. Platsens påverkan på naturen behöver bedömas separat.';
const elNot='Länsvärdet ger en indikation för stamnätet. Fråga ansvarig nätägare om kapacitet i region- eller lokalnätet för den aktuella tomten.';
function indexDetalj(ix,rader){
  const raderHtml=rader.map(({f,poang,vikt,bidrag})=>{
    const status=[poang==null?(f.egen?'Egen bedömning saknas':'Statistik saknas'):f.egen?'Egen bedömning':'',vikt===0?'Vikt 0':''].filter(Boolean).join(' · ');
    return `<tr><th scope="row">${f.namn}${status?`<span class="small">${status}</span>`:''}</th>
      <td>${poang??'–'}</td><td>${nf(vikt,2)}</td><td>${bidrag==null?'–':nf(bidrag,2)}</td></tr>`;
  }).join('');
  return `<table class="index-tabell" aria-label="Faktorernas bidrag till indexet">
      <thead><tr><th scope="col">Faktor</th><th scope="col">Poäng</th><th scope="col">Vikt</th><th scope="col">Viktat bidrag</th></tr></thead>
      <tbody>${raderHtml}</tbody>
    </table>
    <p class="index-formel"><b>Viktat medel</b><br>${ix.w?`${nf(ix.s,2)} ÷ ${nf(ix.w,2)} ≈ ${ix.v} av 100`:'Kan inte räknas. Summan av räknade vikter är 0.'}</p>
    <p class="small">Viktat bidrag är poäng × vikt. Index delar summan av bidragen (täljaren) med summan av de räknade vikterna (nämnaren) och avrundar till heltal. Saknade poäng och faktorer med vikt 0 utelämnas.</p>`;
}
const idxText=v=>v==null?'Kan inte räknas':v>=70?'Goda förutsättningar i underlaget':v>=45?'Blandade förutsättningar':'Svåra förutsättningar i underlaget';

/* ---------- Kartlager ---------- */
const LAGER={
  index:{ namn:'Samlat index', titel:'Samlat index, 0–100', v:k=>index(k).v, g:[30,45,60,70], l:['under 30','30–44','45–59','60–69','70 eller mer'], t:v=>v+' av 100', s:[] },
  grid:{ namn:'Kapacitet i stamnätet (län)', titel:'Indikativt tillgängligt uttag i länet', v:k=>lan(k).kap, g:[50,150,300,500], l:['under 50 MW','50–149 MW','150–299 MW','300–499 MW','minst 500 MW'], t:v=>kapKlass(v)[1]+' i länet', s:['svk'] },
  ko:{ namn:'Ansökt effekt i kö (län)', titel:'Ansökt uttag i länet', v:k=>lan(k).ans, g:[250,750,1500,3000], l:['under 250 MW','250–749 MW','750–1 499 MW','1 500–2 999 MW','minst 3 000 MW'], t:v=>nf(v)+' MW i länet', s:['svk'] },
  varme:{ namn:'Fjärrvärmeanvändning', titel:'Fjärrvärme per år', v:k=>k.fj, g:[50,200,500,1000], l:['under 50 GWh','50–199 GWh','200–499 GWh','500–999 GWh','minst 1 000 GWh'], t:v=>nf(v)+' GWh per år', s:['energi'] },
  el:{ namn:'Elanvändning', titel:'El per år', v:k=>k.el, g:[150,400,1000,3000], l:['under 150 GWh','150–399 GWh','400–999 GWh','1 000–2 999 GWh','minst 3 000 GWh'], t:v=>nf(v)+' GWh per år', s:['energi'] },
  natur:{ namn:'Skyddad natur', titel:'Skyddad andel av landytan', v:k=>k.nat, g:[2,5,10,20], l:['under 2 %','2–4,9 %','5–9,9 %','10–19,9 %','minst 20 %'], t:v=>nf(v,1)+' %', s:['natur'] }
};
let map,geo,valt,pins;
const farg=i=>getComputedStyle(document.documentElement).getPropertyValue(i==null?'--cn':'--c'+i).trim();
const vars=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function stil(f){
  const k=KOM.get(f.properties.k),L=LAGER[S.lager],v=L.v(k),ute=S.zon&&!k.z.includes(S.zon);
  return {fillColor:farg(v==null?null:steg(v,L.g)),fillOpacity:ute?.15:1,color:vars('--paper'),weight:.6,opacity:.9};
}
function initMap(){
  map=L.map('map',{zoomSnap:.25,minZoom:4,maxZoom:10}).setView([62.5,17],5);
  geo=L.geoJSON(window.DCK_GEO,{style:stil,onEachFeature:(f,l)=>{
    l.bindTooltip(()=>{const k=KOM.get(f.properties.k),L2=LAGER[S.lager],v=L2.v(k);return `<b>${esc(k.n)}</b><br>${v==null?'Uppgift saknas':L2.t(v)}`},{sticky:true});
    l.on('click',()=>valj(f.properties.k));
  }}).addTo(map);
  L.geoJSON(window.DCK_LAN,{interactive:false,style:{fill:false,color:'#15322e',weight:.9,opacity:.55}}).addTo(map);
  D.elomr.forEach(x=>L.polyline(x,{color:vars('--mark'),weight:2,dashArray:'7 5',interactive:false}).addTo(map));
  pins=L.layerGroup().addTo(map);
  const antal={};
  PROJEKT.forEach(p=>{const n=antal[p.k]=(antal[p.k]||0)+1,k=KOM.get(p.k);
    L.marker([k.p[0]+.02,k.p[1]+(n-1)*.28],{icon:L.divIcon({className:'',html:'<div class="pin"></div>',iconSize:[13,13]}),alt:p.namn+', datacenterprojekt',keyboard:false})
      .bindTooltip(`<b>${esc(p.namn)}</b><br>${esc(p.effekt)}`).on('click',()=>valj(p.k)).addTo(pins)});
  map.attributionControl.setPrefix('Leaflet').addAttribution('Gränser: SCB (CC0). Projekt: DataCenterSweden');
  hem();
}
const hem=()=>map.fitBounds(geo.getBounds(),{padding:[6,6],animate:false});
function ritaKarta(){
  geo.setStyle(stil);
  if(valt)valt.remove();
  const f=window.DCK_GEO.features.find(f=>f.properties.k===S.k);
  valt=L.geoJSON(f,{interactive:false,style:{fill:false,color:vars('--mark'),weight:3.5}}).addTo(map);
  const G=LAGER[S.lager];
  const lagerNot={index:indexNot,grid:elNot,ko:'Ansökningar för hela länet och alla typer av elanvändning.',natur:natNot}[S.lager];
  $('#legend').innerHTML=`<b>${G.titel}${src(...G.s)}</b>${G.l.map((t,i)=>`<div><i style="background:${farg(i)}"></i>${t}</div>`).join('')}<div><i style="background:${farg(null)}"></i>uppgift saknas</div><div style="margin-top:6px"><i class="p"></i>datacenterprojekt${src('dcs')}</div><div class="small">Placerade i kommunen, inte på exakt adress. Streckad linje: elområde.</div>${lagerNot?`<div class="small lager-not">${lagerNot}</div>`:''}`;
}
function valj(k,zoom){
  if(!KOM.has(k))return; S.k=k; $('#sok').value=KOM.get(k).n;
  if(map){ritaKarta(); if(zoom)map.fitBounds(valt.getBounds(),{maxZoom:7.5,padding:[60,60]})}
  ritaBlad();ritaProjekt(true);ritaUnderlag();ritaJamfor();
  $('#blad').scrollTop=0;
}

/* ---------- Kommunblad ---------- */
const stegHtml=b=>b==null?'<span class="small">Inte bedömt</span>':`<span class="steg" role="img" aria-label="${b+1} av 5">${[0,1,2,3,4].map(i=>`<i class="${i<=b?'on':''}"></i>`).join('')}</span>`;
const natag=k=>k.own.length?k.own.map(o=>o[0]).join(', '):'uppgift saknas';
const vaErSe=['Mycket svagt','Svagt','Medel','Gott','Mycket gott'];
function ritaBlad(){
  const k=KOM.get(S.k),l=lan(k),rader=[],ix=index(k,rader),kl=kapKlass(l.kap),pr=PROJEKT.filter(p=>p.k===k.k),fall=FALL[k.k];
  const rad=(id,namn,s,varde,extra='')=>`<tr><td>${namn}${src(...s)}${extra?`<span class="small">${extra}</span>`:''}${id?stegHtml(betyg(k,id)):''}</td><td class="num">${varde}</td></tr>`;
  const oppen=$('#vikter')?.open, indexOppen=$('#index-detalj')?.open;
  $('#blad').innerHTML=`
  <div><h2>${esc(k.n)}</h2><p class="small">${esc(l.n)}. Elområde ${k.z.join(' och ')}${src('elomr')}. ${nf(k.pop)} invånare${src('folk')}.</p></div>
  <div class="index"><strong class="num">${ix.v??'–'}</strong><b>${idxText(ix.v)}</b><span class="small">Index 0–100. <span id="index-tackning">${indexTackning(ix)}</span> För en första jämförelse. Indexet ger inget godkännande.</span></div>
  <details id="index-detalj" ${indexOppen?'open':''}><summary>Så räknas indexet för ${esc(k.n)}</summary>
    <div id="index-utrakning">${indexDetalj(ix,rader)}</div>
    <p class="small">Vikterna och poänggränserna är gruppens preliminära val. De har ännu ingen vetenskaplig kalibrering. ${indexNot}</p>
  </details>
  <div class="btns" style="margin-top:16px"><button class="btn" data-go="projekt">Prova ett projekt här</button><button class="btn quiet" data-jam="${k.k}">${S.jam.includes(k.k)?'Visa i jämförelsen':'Lägg till i jämförelse'}</button></div>
  ${fall?`<p class="note">${fall.t}${src(...fall.s)}</p>`:''}
  <div><h3>Det här vet vi</h3><table class="fakta"><tbody>
    ${rad('grid','Kapacitet i stamnätet',['svk'],kl?kl[1]:'ej angivet','2026. '+elNot)}
    ${rad('ko','Ansökt effekt i kö',['svk'],nf(l.ans)+' MW',`Hela länet. Dessutom ${nf(l.res)} MW reserverat och ${nf(l.till)} MW tilldelat för 2027–2035`)}
    ${rad('varme','Fjärrvärme',['energi'],nf(k.fj)+' GWh',`Användning i kommunen ${k.fjy||''}`)}
    ${rad('natur','Skyddad natur',['natur'],nf(k.nat,1)+' %','Andel av kommunens landyta 2025. '+natNot)}
    ${rad('','Elanvändning',['energi'],k.el==null?'sekretess':nf(k.el)+' GWh',k.ely?`Alla användare ${k.ely}`:'')}
    ${rad('','Elnätsföretag',['natagare'],'',esc(natag(k)))}
  </tbody></table></div>
  <div><h3>Det här behöver kommunen bedöma själv</h3><p class="small" style="margin-bottom:10px">Här saknas jämförbar öppen statistik per kommun. Din bedömning räknas in när vikten är över 0 och sparas bara i din webbläsare.</p>
    <div class="egen">${FAKTORER.filter(f=>f.egen).map(f=>`<label>${f.namn}<select data-egen="${f.id}"><option value="">Inte bedömt</option>${vaErSe.map((t,i)=>`<option value="${i}" ${String(egen[k.k]?.[f.id]??'')===String(i)?'selected':''}>${t}</option>`).join('')}</select></label>`).join('')}</div></div>
  ${pr.length?`<div><h3>Datacenterprojekt i kommunen${src('dcs')}</h3><ul class="plain">${pr.map(p=>`<li><a href="${p.url}" target="_blank" rel="noopener"><b>${esc(p.namn)}</b></a><br>${esc(p.effekt)}. ${esc(p.status)}</li>`).join('')}</ul></div>`:''}
  <details id="vikter" ${oppen?'open':''}><summary>Ändra vad som är viktigast</summary>
    <p class="small">Startvikterna är gruppens preliminära val. De har ännu ingen vetenskaplig kalibrering.</p>
    <div class="snabb" style="margin-bottom:14px">${Object.entries(PROFILER).map(([id,p])=>`<button type="button" data-profil="${id}" aria-pressed="${p.v.join()===S.vikt.join()}">${p.namn}</button>`).join('')}</div>
    <div class="vag">${FAKTORER.map((f,i)=>`<label>${f.namn}<output>${S.vikt[i]}</output><input type="range" min="0" max="100" step="5" value="${S.vikt[i]}" data-vikt="${i}"></label>`).join('')}</div>
  </details>`;
}

/* ---------- Projekt ---------- */
const PAUS_SLUT=new Date('2027-07-01');
function rakna(k,p=S.p){
  const r={}; r.topp=p.mw*(1-p.flex/100); r.el=p.mw*8.76*p.last/100; r.it=r.el/p.pue;            // GWh per år
  r.varmeMax=r.it*80/87.6;                                                                         // WSP: 10 MW ger 80 GWh
  r.mottag=(k.fj??0)*p.andel/100; r.varme=p.varme?Math.min(r.varmeMax,r.mottag):0;
  r.vatten=p.kyl==='slutet'?0:r.it*0.36;                                                           // GWh * l/kWh = 1000 m3
  r.pers=r.vatten*1000/84; r.co2=r.el*59/1000; r.undvik=r.varme*55/1000;                           // kton
  r.xEl=k.el?r.el/k.el:null; r.xSe=r.el/3000; r.riket=r.el/(D.riketEl*1000)*100;
  return r;
}
function kontroller(k,r,p=S.p){
  const l=lan(k),kl=kapKlass(l.kap),ut=[],topp=caf(r.topp),add=(typ,rubrik,text)=>ut.push({typ,rubrik,text});
  const T=Math.round(r.topp*10)/10;
  if(p.svar!==''&&+p.svar>=0) add(T<=+p.svar?'ok':'bad','Elnät',T<=+p.svar?`Behovet på ${nf(T,1)} MW ryms i de ${nf(+p.svar)} MW som nätägaren har angett.`:`Behovet på ${nf(T,1)} MW är större än de ${nf(+p.svar)} MW som nätägaren har angett.`);
  else if(!kl) add('wait','Elnät',`Svenska kraftnät anger ingen indikativ kapacitet för ${l.n}. Fråga nätägaren.${src('svk')}`);
  else{
    const lo=[0,50,150,300,500][kl[2]],hi=[50,150,300,500,Infinity][kl[2]];
    if(T>=hi) add('bad','Elnät',`Behovet på ${nf(T,1)} MW är större än länets indikativa stamnätskapacitet, som är ${kl[1]}.${src('svk')} Lokala nät kan ha ännu mindre.`);
    else if(T>lo||kl[2]===0) add('wait','Elnät',`Behovet på ${nf(T,1)} MW kan rymmas eller överstiga länets indikativa kapacitet, som är ${kl[1]}.${src('svk')} Begär besked från nätägaren.`);
    else add('wait','Elnät',`Behovet på ${nf(T,1)} MW ligger under länets indikativa stamnätskapacitet, som är ${kl[1]}.${src('svk')} Det är ingen garanti för platsen. Begär besked från nätägaren.`);
  }
  if(r.topp>=50&&p.svar!==''&&T<=+p.svar) add('info','Anslutningspaus',`Kontrollera att nätägarens besked fortfarande gäller. Svenska kraftnät ger inga nya besked för uttag på 50 MW eller mer till och med 30 juni 2027.${src('paus')}`);
  else if(r.topp>=50) add(new Date()<PAUS_SLUT?'bad':'wait','Anslutningspaus',new Date()<PAUS_SLUT?`Svenska kraftnät ger inga nya besked för uttag på 50 MW eller mer till och med 30 juni 2027.${src('paus')} Projekt som bidrar med motsvarande ny elproduktion kan få undantag.`:`En paus för uttag på 50 MW eller mer gällde till och med 30 juni 2027.${src('paus')} Kontrollera vad som gäller nu.`);
  if(p.varme){
    const del=r.varmeMax?r.varme/r.varmeMax*100:0;
    add(del>=70?'ok':'wait','Spillvärme',del>=70?`Fjärrvärmenätet kan i teorin ta emot omkring ${nf(ca(del))} procent av värmen.${src('energi','wsp')} Temperatur, avstånd och sommarbehov måste utredas.`:`Fjärrvärmenätet kan bara ta emot omkring ${caf(del)} procent av värmen med ditt antagande.${src('energi','wsp')} Resten behöver en annan mottagare, till exempel växthus eller industri.`);
  } else add('wait','Spillvärme',`Upp till ${caf(r.varmeMax)} GWh värme per år går förlorad.${src('wsp')}${p.mw>1?` Regeringen föreslår krav på att använda spillvärmen över 1 MW, om det är tekniskt och ekonomiskt möjligt.${src('prop')}`:''}`);
  if(p.kyl==='slutet') add('ok','Vatten','Ett slutet system antas förbruka lite vatten i drift. Fråga ändå om påfyllning och tillfällig vattenkylning under varma dagar.');
  else add('wait','Vatten',`Kylningen kan använda omkring ${caf(r.vatten*1000)} kubikmeter per år, lika mycket som det kommunala uttaget för ${caf(r.pers)} personer.${src('wue','vatten')} Spannet är stort beroende på teknik.${src('epri')}`);
  if(r.xEl!=null) add(r.xEl>=1?'wait':'info','Storlek',r.xEl>=1?`Datacentret skulle använda ${nf(r.xEl,1)} gånger så mycket el som alla i kommunen gör i dag.${src('energi')} Undersök vilka andra planer som påverkas.`:`Datacentret skulle använda el motsvarande ${caf(r.xEl*100)} procent av kommunens användning i dag.${src('energi')}`);
  add('info','Regler',`Energiprestandan ska rapporteras varje år om IT-effekten är minst 500 kW.${src('lag')} En kostnads-nyttoanalys föreslås bli krav över 1 MW från 1 april 2027.${src('prop')}`);
  return ut;
}
const TAGG={bad:'Hinder',wait:'Behöver utredas',ok:'Ser bra ut',info:'Att känna till'};
const rubrik=c=>{const b=c.filter(x=>x.typ==='bad').length,w=c.filter(x=>x.typ==='wait').length;
  return b?`${b} hinder och ${w} ${w===1?'fråga':'frågor'} att utreda`:w?`Inga tydliga hinder, men ${w} ${w===1?'fråga':'frågor'} att utreda`:'Inga hinder i underlaget'};
const kontrollHtml=c=>`<ul class="kontroll">${c.map(x=>`<li><span class="tag ${x.typ}">${TAGG[x.typ]}</span><div><b>${x.rubrik}</b><p>${x.text}</p></div></li>`).join('')}</ul>`;
const kommunVal=()=>D.kommuner.map(k=>`<option value="${k.k}" ${k.k===S.k?'selected':''}>${esc(k.n)}</option>`).join('');
function ritaProjekt(form){
  const p=S.p;
  if(form)$('#form').innerHTML=`
  <div><label class="lab" for="p-k">Kommun</label><select id="p-k">${kommunVal()}</select></div>
  <div><div class="val"><label for="p-mw">Effekt från elnätet</label><output id="o-mw"></output></div><input id="p-mw" data-p="mw" type="range" min="5" max="1000" step="5" value="${p.mw}">
    <div class="snabb">${[20,150,650,1000].map(m=>`<button type="button" data-mw="${m}">${nf(m)} MW</button>`).join('')}</div></div>
  <fieldset><legend>Spillvärme</legend>
    <label class="radio"><input type="radio" name="varme" value="1" ${p.varme?'checked':''}>Ansluts till fjärrvärme</label><label class="radio"><input type="radio" name="varme" value="0" ${p.varme?'':'checked'}>Tas inte till vara</label></fieldset>
  <fieldset><legend>Kylning</legend>
    <label class="radio"><input type="radio" name="kyl" value="slutet" ${p.kyl==='slutet'?'checked':''}>Slutet system</label><label class="radio"><input type="radio" name="kyl" value="vatten" ${p.kyl==='vatten'?'checked':''}>Kylning som avdunstar vatten</label></fieldset>
  <div><label class="lab" for="p-svar">Besked från nätägaren, om det finns (MW)</label><input id="p-svar" type="number" min="0" max="5000" inputmode="numeric" value="${esc(p.svar)}" placeholder="Inget besked ännu"></div>
  <details><summary style="font-size:16px">Ändra antaganden</summary><div style="display:grid;gap:14px">
    <div><div class="val"><label for="p-last">Genomsnittlig belastning</label><output id="o-last"></output></div><input id="p-last" data-p="last" type="range" min="40" max="100" step="5" value="${p.last}"></div>
    <div><div class="val"><label for="p-pue">PUE, total el delat med IT-el</label><output id="o-pue"></output></div><input id="p-pue" data-p="pue" type="range" min="1.05" max="1.6" step="0.05" value="${p.pue}"></div>
    <div><div class="val"><label for="p-andel">Del av fjärrvärmen som kan ersättas</label><output id="o-andel"></output></div><input id="p-andel" data-p="andel" type="range" min="10" max="100" step="10" value="${p.andel}"></div>
    <div><div class="val"><label for="p-flex">Effekt som kan kapas vid toppar</label><output id="o-flex"></output></div><input id="p-flex" data-p="flex" type="range" min="0" max="30" step="5" value="${p.flex}"></div>
    <p class="small">Startvärdena är gruppens antaganden. Byt till sökandens siffror när de finns.</p></div></details>`;
  $('#o-mw').textContent=nf(p.mw)+' MW';$('#o-last').textContent=p.last+' %';$('#o-pue').textContent=nf(p.pue,2);$('#o-andel').textContent=p.andel+' %';$('#o-flex').textContent=p.flex+' %';
  document.querySelectorAll('[data-mw]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mw===p.mw));
  const k=KOM.get(S.k),r=rakna(k),c=kontroller(k,r);
  const rader=(t,s,xs,enh)=>{const m=Math.max(...xs.map(x=>x[1]||0));return `<div><dt>${t}${src(...s)}</dt>${xs.map(([n,v,dc])=>`<dd class="rad"><span>${n}</span><span class="bar"><i class="${dc?'dc':''}" style="width:${v&&m?Math.max(v/m*68,.4):0}%"></i><span class="num">${v==null?'uppgift saknas':(dc?'cirka '+caf(v):nf(v))+' '+enh}</span></span></dd>`).join('')}</div>`};
  $('#resultat').innerHTML=`<div class="rubrik"><h2>${rubrik(c)}</h2><p class="lead">Ett datacenter på ${nf(p.mw)} MW i ${esc(k.n)}. Simulatorn visar vad som behöver utredas och ger inget godkännande.</p><p class="lead">${elNot}${src('svk-metod')} ${natNot}${src('natur')}</p></div>
  ${kontrollHtml(c)}
  <div class="stor"><h3>Hur stort är det?</h3><dl class="stapel">
    ${rader('El per år',['energi','rise'],[['Datacentret',r.el,1],[`Hela ${esc(k.n)} ${k.ely||''}`,k.el],['Alla datacenter i Sverige 2022',3000]],'GWh')}
    ${rader('Värme per år',['energi','wsp'],[['Datacentrets spillvärme',r.varmeMax,1],['Varav kan användas',r.varme,1],[`Fjärrvärme i ${esc(k.n)} ${k.fjy||''}`,k.fj]],'GWh')}
  </dl></div>
  <div class="stor"><h3>Klimat</h3><p style="margin-top:6px">Elen ger omkring <b>${caf(r.co2)} tusen ton CO2e per år</b> med nordisk elmix. ${r.varme?`Spillvärmen kan ersätta fjärrvärme som motsvarar upp till <b>${caf(r.undvik)} tusen ton</b>.`:'Ingen fjärrvärme ersätts.'}${src('co2')}</p><p class="small" style="margin-top:8px">Bygget, servrarna, reservkraften och el till värmepumpar ingår inte. Därför är siffrorna inte en komplett klimatberäkning.</p></div>
  <div class="btns"><button class="btn" data-go="underlag">Fortsätt till beslutsunderlaget</button><button class="btn quiet" data-go="karta">Tillbaka till kartan</button></div>`;
}

/* ---------- Beslutsunderlag ---------- */
const ST=['Saknas','Efterfrågad','Besvarad','Ej relevant'];
function ritaUnderlag(){
  const k=KOM.get(S.k),r=rakna(k),c=kontroller(k,r),A=svar[k.k]||{},p=S.p,ix=index(k);
  const fr=FRAGOR.filter(f=>!f.om||f.om(r)),klar=fr.filter(f=>['2','3'].includes(A[f.id]?.s)).length;
  $('#underlag').innerHTML=`<h2>Beslutsunderlag för ${esc(k.n)}</h2>
  <p class="lead">Fyll i vad ni vet och vem som ska svara på resten. Skriv sedan ut sidan eller spara den som PDF. Svaren sparas bara i din webbläsare, så skriv inte in hemliga uppgifter på en delad dator.</p>
  <dl class="nyckel"><div><dt>Projekt</dt><dd>${nf(p.mw)} MW</dd></div><div><dt>El per år</dt><dd>cirka ${caf(r.el)} GWh</dd></div><div><dt>Spillvärme som kan användas</dt><dd>cirka ${caf(r.varme)} GWh</dd></div><div><dt>Kylning</dt><dd>${p.kyl==='slutet'?'Slutet system':'Avdunstning'}</dd></div><div><dt>Index</dt><dd>${ix.v==null?'Kan inte räknas':ix.v+' av 100'}</dd><dd class="small index-underlag">${indexTackning(ix)}</dd></div></dl>
  <p class="small">${elNot}${src('svk-metod')} ${natNot}${src('natur')} Underlaget ger inget godkännande. ${indexNot}</p>
  <h3 style="margin:28px 0 10px">${rubrik(c)}</h3>${kontrollHtml(c)}
  <h3>Frågor att få svar på</h3><p class="num">${klar} av ${fr.length} klara</p><div class="prog noprint"><i style="width:${klar/fr.length*100}%"></i></div>
  ${fr.map(f=>`<div class="fraga"><div><b>${f.f}</b>${src(...(f.s||[]))}<p class="small">${f.varfor}</p><p class="small">Svarar: ${esc(f.vem.replace('{natagare}',k.own[0]?.[0]||'Lokala nätägaren'))}</p></div>
    <div><label class="lab" for="s-${f.id}">Status</label><select id="s-${f.id}" data-svar="${f.id}">${ST.map((t,i)=>`<option value="${i}" ${String(A[f.id]?.s??0)===String(i)?'selected':''}>${t}</option>`).join('')}</select></div>
    <div><label class="lab" for="t-${f.id}">Svar, källa och datum</label><textarea id="t-${f.id}" data-text="${f.id}">${esc(A[f.id]?.t||'')}</textarea></div></div>`).join('')}
  <div class="btns"><button class="btn" id="skriv">Skriv ut eller spara som PDF</button><button class="btn quiet" id="kopiera">Kopiera som text</button><button class="btn quiet" id="rensa">Rensa svaren för ${esc(k.n)}</button></div>
  <div class="onlyprint"><p>Skapat med DC-Kompassen, studentprototyp från KTH AL1504. Underlag hämtat 2026-12-22. Siffrorna är uppskattningar.</p><ol class="kallor">${KALLOR.map(x=>`<li>${esc(x.av)}. ${esc(x.namn)}, ${esc(x.datum)}. ${esc(x.url)}</li>`).join('')}</ol></div>`;
}
const utanTaggar=h=>{const d=document.createElement('div');d.innerHTML=h;d.querySelectorAll('.src').forEach(b=>b.replaceWith(' ['+b.textContent+']'));return d.textContent.trim()};
function underlagText(){
  const k=KOM.get(S.k),r=rakna(k),c=kontroller(k,r),A=svar[k.k]||{};
  return [`Beslutsunderlag, ${k.n}, ${nf(S.p.mw)} MW`,`Skapat med DC-Kompassen (studentprototyp). Underlag hämtat 2026-12-22.`,`${elNot} ${natNot} Underlaget ger inget godkännande. ${indexNot}`,'',rubrik(c),...c.map(x=>`${TAGG[x.typ]}: ${x.rubrik}. ${utanTaggar(x.text)}`),'','Frågor',
   ...FRAGOR.filter(f=>!f.om||f.om(r)).map(f=>`${ST[A[f.id]?.s||0]}: ${f.f}${A[f.id]?.t?' Svar: '+A[f.id].t:''}`),'','Källor',...KALLOR.map((x,i)=>`[${i+1}] ${x.av}. ${x.namn}, ${x.datum}. ${x.url}`)].join('\n');
}

/* ---------- Jämför ---------- */
const KOL=[['n','Kommun',k=>k.n],['z','Elområde',k=>k.z.join('/')],['index','Index',k=>index(k).v],['kap','Stamnät i länet',k=>lan(k).kap,v=>v==null?'ej angivet':kapKlass(v)[1]],['ans','Ansökt i länet, MW',k=>lan(k).ans],['fj','Fjärrvärme, GWh',k=>k.fj],['el','El, GWh',k=>k.el,v=>v==null?'sekretess':nf(v)],['nat','Skyddad natur, %',k=>k.nat,v=>nf(v,1)]];
function ritaJamfor(){
  const v=S.jam.map(x=>KOM.get(x)),p=S.p;
  const rad=(t,s,f)=>`<tr><th scope="row">${t}${src(...s)}</th>${v.map(k=>`<td>${f(k)}</td>`).join('')}</tr>`;
  $('#jamfor').innerHTML=`<h2>Jämför kommuner</h2><p class="lead">Välj upp till fyra kommuner. Projektraderna använder samma datacenter på ${nf(p.mw)} MW som du har valt under Prova ett projekt.</p>
  <p class="lead">Kommunerna kan ha olika uppsättningar faktorer bakom poängen. ${indexNot} ${elNot}${src('svk-metod')} ${natNot}${src('natur')}</p>
  <div class="val-chips">${v.map(k=>`<span class="chip">${esc(k.n)}<button type="button" data-bort="${k.k}" aria-label="Ta bort ${esc(k.n)}">×</button></span>`).join('')}
  ${v.length<4?`<select id="lagg" aria-label="Lägg till kommun"><option value="">Lägg till kommun</option>${D.kommuner.filter(k=>!S.jam.includes(k.k)).map(k=>`<option value="${k.k}">${esc(k.n)}</option>`).join('')}</select>`:''}</div>
  ${v.length?`<div class="scroll"><table class="tab"><thead><tr><td></td>${v.map(k=>`<th scope="col"><button data-oppna="${k.k}">${esc(k.n)}</button></th>`).join('')}</tr></thead><tbody>
  ${rad('Index',[],k=>`<b>${index(k).v??'–'}</b>, ${index(k).n} av 6 faktorer`)}
  ${rad('Kapacitet i stamnätet, län',['svk'],k=>(kapKlass(lan(k).kap)||[,'ej angivet'])[1]+stegHtml(betyg(k,'grid')))}
  ${rad('Ansökt effekt, län',['svk'],k=>nf(lan(k).ans)+' MW'+stegHtml(betyg(k,'ko')))}
  ${rad('Fjärrvärme',['energi'],k=>nf(k.fj)+' GWh'+stegHtml(betyg(k,'varme')))}
  ${rad('Skyddad natur',['natur'],k=>nf(k.nat,1)+' %'+stegHtml(betyg(k,'natur')))}
  ${rad(`Projektet mot kommunens el`,['energi'],k=>{const r=rakna(k);return r.xEl==null?'sekretess':`${caf(r.xEl*100)} %`})}
  ${rad('Spillvärme som kan användas',['energi','wsp'],k=>{const r=rakna(k);return p.varme?`${caf(r.varme)} av ${caf(r.varmeMax)} GWh`:'ingen'})}
  ${rad('Bedömning',[],k=>rubrik(kontroller(k,rakna(k))))}
  </tbody></table></div><p class="small" style="margin-top:8px">Fler fyllda steg betyder bättre förutsättningar för just den faktorn.</p>`:'<p>Lägg till en kommun för att börja jämföra.</p>'}
  <div class="sek"><h2>Alla 290 kommuner</h2><div class="verktyg"><div><label class="lab" for="filt">Filtrera på namn eller län</label><input type="text" id="filt" value="${esc(S.filt)}"></div><button class="btn quiet" id="csv">Ladda ner som CSV</button></div>
  <div class="lista"><table class="tab" id="alla"></table></div></div>`;
  ritaAlla();
}
function ordnade(){
  const q=S.filt.trim().toLowerCase(),[key,dir]=S.sort,f=KOL.find(c=>c[0]===key)[2];
  return D.kommuner.filter(k=>(!q||k.n.toLowerCase().includes(q)||lan(k).n.toLowerCase().includes(q))).sort((a,b)=>{const x=f(a),y=f(b);if(x==null||y==null)return (x==null)-(y==null);return (typeof x==='string'?x.localeCompare(y,'sv'):x-y)*dir||a.n.localeCompare(b.n,'sv')});
}
function ritaAlla(){
  $('#alla').innerHTML=`<thead><tr>${KOL.map(([id,t],i)=>`<th scope="col" class="${i>1?'r':''}" ${S.sort[0]===id?`aria-sort="${S.sort[1]>0?'ascending':'descending'}"`:''}><button data-sort="${id}">${t}${S.sort[0]===id?(S.sort[1]>0?' ▲':' ▼'):''}</button></th>`).join('')}</tr></thead><tbody>${ordnade().map(k=>`<tr>${KOL.map(([id,,f,vis],i)=>`<td class="${i>1?'r':''}">${i?(vis?vis(f(k)):typeof f(k)==='number'?nf(f(k)):f(k)??'–'):`<button class="lank" data-oppna="${k.k}">${esc(k.n)}</button>`}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="8">Ingen kommun matchar. Prova ett annat namn eller län.</td></tr>`}</tbody>`;
}

/* ---------- Källor ---------- */
function ritaKallor(){
  $('#kallor').innerHTML=`<h2>Källor och metod</h2><p class="lead">Siffran inom hakparentes i verktyget visar vilken källa en uppgift bygger på. Klicka på den för att se årtal och begränsningar.</p>
  <div class="sek text"><h3>Vad verktyget är till för</h3><p>DC-Kompassen hjälper kommunala handläggare att snabbt se vilka frågor en datacenterförfrågan väcker. Det ersätter inte besked från nätägare, miljöprövning eller detaljplan, och det godkänner eller avslår inget projekt.</p></div>
  <div class="sek"><h3>Så räknas indexet</h3><p class="text" style="margin:6px 0 12px">Varje faktor får 0, 25, 50, 75 eller 100 poäng. Indexet är ett viktat medelvärde av de faktorer som har en poäng (även 0) och en vikt över 0. En faktor som saknar poäng bidrar varken till poängsumman eller till summan av vikterna. Källorna ger underlag för fyra faktorer. De två övriga får poäng från användarens egen bedömning. Poänggränser, vikter och profiler är gruppens preliminära val. De har ännu ingen vetenskaplig kalibrering.</p>
  <div class="scroll"><table class="tab"><thead><tr><th>Faktor</th><th>0</th><th>25</th><th>50</th><th>75</th><th>100</th></tr></thead><tbody>
  <tr><td>Stamnät, län${src('svk')}</td><td>under 50 MW</td><td>50–149</td><td>150–299</td><td>300–499</td><td>minst 500 MW</td></tr>
  <tr><td>Ansökt effekt, län${src('svk')}</td><td>minst 3 000 MW</td><td>1 500–2 999</td><td>750–1 499</td><td>250–749</td><td>under 250 MW</td></tr>
  <tr><td>Fjärrvärme${src('energi')}</td><td>under 50 GWh</td><td>50–199</td><td>200–499</td><td>500–999</td><td>minst 1 000 GWh</td></tr>
  <tr><td>Skyddad natur${src('natur')}</td><td>minst 20 %</td><td>10–19,9</td><td>5–9,9</td><td>2–4,9</td><td>under 2 %</td></tr>
  <tr><td>Vatten och lokala förhållanden</td><td colspan="5">Egen bedömning. Räknas när den är ifylld och vikten är över 0.</td></tr></tbody></table></div></div>
  <div class="sek text"><h3>Planetära gränser och målkonflikter</h3>
  <p>Planetära gränser beskriver processer i jordsystemet. De sätter prototypens mark-, el- och vattenfrågor i ett globalt sammanhang. De lokala indikatorerna mäter varken avståndet till en planetär gräns eller projektets miljöpåverkan.${src('granser-planet')}</p>
  <ul>
    <li><b>Stamnät och ansökt effekt.</b> Länsuppgifterna belyser konkurrens om nätet. Kopplingen till klimatgränsen är indirekt. Utsläppen beror bland annat på hur elen produceras. Ett datacenter kan behöva kapacitet som även andra verksamheter efterfrågar.${src('svk-metod','co2')}</li>
    <li><b>Spillvärme.</b> Kommunens fjärrvärmeanvändning används som en uppskattning av möjlig efterfrågan. Återvinning kan ersätta annan värmeproduktion. Klimatnyttan beror på vad som ersätts och vilken el som behövs till värmepumpar.${src('energi','rir','co2')}</li>
    <li><b>Skyddad natur.</b> Biologisk mångfald och förändrad markanvändning motiverar att markfrågan finns med. Modellen ger högre poäng vid mindre skyddad andel. Det är ett antagande om möjligheten att hitta mark. ${natNot}${src('natur','granser-planet')}</li>
    <li><b>Vattentillgång.</b> Kylning kan konkurrera med andra vattenbehov, vilket knyter faktorn till färskvattengränsen. Vissa kylsystem sparar vatten till priset av högre elanvändning. Vattenpoängen är en egen lokal bedömning.${src('granser-planet','iea-kyl')}</li>
    <li><b>Lokal acceptans och infrastruktur.</b> Det egna omdömet fångar lokala avvägningar mellan etableringsnytta, infrastrukturbehov och de som berörs. Gruppen har valt att ta med faktorn som en fråga om genomförbarhet.</li>
  </ul></div>
  <div class="sek text"><h3>Så räknas ett projekt</h3><ul>
  <li>El per år: effekt × 8 760 timmar × genomsnittlig belastning.</li>
  <li>IT-el: el per år delat med PUE.</li>
  <li>Spillvärme: högst 91 procent av IT-elen${src('wsp')}, och aldrig mer än den valda delen av kommunens fjärrvärme${src('energi')}.</li>
  <li>Vatten vid avdunstning: IT-el × 0,36 liter per kWh${src('wue')}.</li>
  <li>Klimat: el × 59 g CO2e per kWh. Ersatt fjärrvärme × 55 g per kWh${src('co2')}.</li>
  <li>Antagna startvärden: 80 procents belastning, PUE 1,2 och att hälften av fjärrvärmen kan ersättas.</li></ul></div>
  <div class="sek text"><h3>Vad siffrorna inte kan visa</h3><ul>
  <li>${elNot}${src('svk-metod')} Två kommuner i samma län får samma värde.</li>
  <li>${natNot}${src('natur')}</li>
  <li>${indexNot} Samma antal räknade faktorer kan ändå innebära olika faktorer.</li>
  <li>Ansökt effekt gäller all elanvändning, inte bara datacenter.</li>
  <li>Årsvärden döljer skillnader mellan sommar och vinter.</li>
  <li>Buller, landskapsbild, jordbruksmark, elpris och jobb finns inte i indexet. De tas upp som frågor i beslutsunderlaget.</li></ul></div>
  <div class="sek text"><h3>Verktygets egna effekter</h3><ul>
  <li>Direkt effekt: elanvändning för den statiska webbplatsen samt den externa formulärtjänsten vid återkoppling.</li>
  <li>Möjlig indirekt effekt: kommunen ställer krav på spillvärme och nät tidigare.</li>
  <li>Risk på systemnivå: om det blir lättare att hitta platser kan fler datacenter byggas, så att den totala elanvändningen ökar.</li>
  <li>Målkonflikt: digital infrastruktur (mål 9) kan stå mot tillgång till el för andra (mål 7) och mot naturvård (mål 15).</li></ul></div>
  <div class="sek"><h3>Källförteckning</h3><ol class="kallor" style="margin-top:12px">${KALLOR.map(x=>`<li id="k-${x.id}"><b>${esc(x.av)}</b>. <a href="${x.url}" target="_blank" rel="noopener">${esc(x.namn)}</a>, ${esc(x.datum)}.<br><span class="small">${esc(x.not)}</span></li>`).join('')}</ol></div>
  <div class="sek text"><h3>AI-användning</h3><p>Generativ AI har använts för att skriva kod, hämta och bearbeta data och formulera text i prototypen. Gruppen ansvarar för innehållet.</p></div>`;
}

/* ---------- Återkoppling ---------- */
function oppnaFb(){
  const dialog=$('#fb');
  if(ENKAT_URL){
    if(!dialog.querySelector('iframe')){
      const embed=new URL(ENKAT_URL);
      embed.searchParams.set('embedded','true');
      dialog.classList.add('feedback-dialog');
      dialog.innerHTML=`<div class="feedback-header"><div><h2 id="fb-title">Hjälp oss förbättra verktyget</h2><p class="small">Svara direkt här. Dina svar skickas till kursprojektets enkät och redovisas utan namn.</p></div><form method="dialog"><button class="btn quiet">Stäng</button></form></div>
      <iframe class="feedback-frame" title="Enkät om DC-Kompassen" src="${esc(embed.href)}" referrerpolicy="no-referrer"></iframe>
      <p class="small">Om formuläret inte laddas kan du <a href="${esc(ENKAT_URL)}" target="_blank" rel="noopener noreferrer">öppna enkäten i en ny flik</a>.</p>`;
    }
    dialog.showModal();
    return;
  }
  dialog.innerHTML=`<h2 id="fb-title">Hjälp oss förbättra verktyget</h2><p style="margin-top:10px"><b>Prova först detta, det tar några minuter:</b></p><ol><li>Sök upp din kommun på kartan.</li><li>Öppna Prova ett projekt och ställ in 150 MW.</li><li>Byt mellan att ta till vara spillvärmen och att inte göra det.</li><li>Öppna Beslutsunderlag och se om någon fråga saknas.</li></ol>
  <form method="dialog"><div><label class="lab" for="fb-roll">Din yrkesroll</label><input type="text" id="fb-roll" style="width:100%"></div>
  ${[['plus','Vad fungerade bra?'],['minus','Vad fungerade inte, eller var svårt att förstå?'],['fraga','Vilka frågor väcktes, och vilken information saknas?'],['ide','Vad behöver ändras för att du skulle använda det i ditt arbete?']].map(([i,t])=>`<div><label class="lab" for="fb-${i}">${t}</label><textarea id="fb-${i}"></textarea></div>`).join('')}
  <p class="small">Inget skickas från sidan. Kopiera svaren och klistra in dem i ett mejl till gruppen. Skriv inte ditt namn.</p>
  <div class="btns" style="margin-top:0"><button class="btn" type="button" id="fb-kop">Kopiera svaren</button><button class="btn quiet">Stäng</button></div></form>`;
  dialog.showModal();
}

/* ---------- Gemensamt ---------- */
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)};
async function kopiera(t,ok){
  try{await navigator.clipboard.writeText(t);toast(ok)}
  catch{const a=document.createElement('textarea');a.value=t;(document.querySelector('dialog[open]')||document.body).append(a);a.select();const g=document.execCommand('copy');a.remove();toast(g?ok:'Kunde inte kopiera. Markera texten och kopiera själv.')}
}
function visa(tab,fokus){
  S.tab=TABS.includes(tab)?tab:'karta';
  TABS.forEach(t=>{$('#view-'+t).hidden=t!==S.tab;const b=$('#tab-'+t);b.setAttribute('aria-selected',t===S.tab);b.tabIndex=t===S.tab?0:-1;if(fokus&&t===S.tab)b.focus()});
  if(S.tab==='karta')setTimeout(()=>map.invalidateSize(),0); else scrollTo(0,0);
}
function lank(){
  const p=S.p,q=new URLSearchParams({tab:S.tab,k:S.k,lager:S.lager,v:S.vikt.join(','),mw:p.mw,last:p.last,pue:p.pue,varme:+p.varme,andel:p.andel,kyl:p.kyl,flex:p.flex,jam:S.jam.join(',')});
  if(p.svar!=='')q.set('svar',p.svar); const u=new URL(location.href);u.hash=q;return u.href;
}
function las(){
  const q=new URLSearchParams(location.hash.slice(1)),p=S.p,tal=(n,a,b,d)=>{const v=q.get(n);return v!==null&&v!==''&&+v>=a&&+v<=b?+v:d};
  const gammal={lulea:'2580',boden:'2582',skelleftea:'2482',umea:'2480',ostersund:'2380',torsboda:'2262',falun:'2080',sandviken:'2181',eskilstuna:'0484',stockholm:'0180',goteborg:'1480',staffanstorp:'1230'};
  const k=q.get('k')||gammal[q.get('site')]; if(KOM.has(k))S.k=k;
  S.tab={map:'karta',sim:'projekt',compare:'jamfor'}[q.get('tab')]||q.get('tab')||'karta';
  if(LAGER[q.get('lager')])S.lager=q.get('lager');
  const v=(q.get('v')||'').split(',').map(Number); if(v.length===6&&v.every(x=>x>=0&&x<=100)&&v.some(x=>x>0))S.vikt=v;
  p.mw=tal('mw',5,1000,p.mw);p.last=tal('last',40,100,p.last);p.pue=tal('pue',1.05,1.6,p.pue);p.andel=tal('andel',10,100,p.andel);p.flex=tal('flex',0,30,p.flex);
  if(q.has('varme'))p.varme=q.get('varme')!=='0'; if(['slutet','vatten'].includes(q.get('kyl')))p.kyl=q.get('kyl');
  if(q.has('svar'))p.svar=tal('svar',0,5000,'');
  if(q.has('jam'))S.jam=[...new Set(q.get('jam').split(','))].filter(x=>KOM.has(x)).slice(0,4);
}
function dolj(){$('#pop').hidden=true}
function visaKalla(b){
  const x=KALLOR.find(x=>x.id===b.dataset.src),p=$('#pop'),r=b.getBoundingClientRect();
  p.innerHTML=`<p><b>${esc(x.av)}</b></p><p><a href="${x.url}" target="_blank" rel="noopener">${esc(x.namn)}</a>, ${esc(x.datum)}</p><p>${esc(x.not)}</p>`;
  p.hidden=false; const w=p.offsetWidth,h=p.offsetHeight;
  p.style.left=Math.max(12,Math.min(r.left,innerWidth-w-16))+scrollX+'px';
  p.style.top=(r.bottom+h+12<innerHeight?r.bottom+6:Math.max(8,r.top-h-6))+scrollY+'px';
}
function tema(m){document.documentElement.dataset.theme=m;$('#theme').textContent=m==='dark'?'Ljust läge':'Mörkt läge';$('#theme').setAttribute('aria-pressed',m==='dark');lagra.set('tema',m);if(geo)ritaKarta()}
const uppdateraVikt=()=>{ritaKarta();ritaJamfor();ritaUnderlag()};

document.addEventListener('click',e=>{
  const b=e.target.closest('button,[data-src]'); if(!b){if(!e.target.closest('#pop'))dolj();return}
  const d=b.dataset; if(d.src){e.preventDefault();visaKalla(b);return} dolj();
  if(d.tab)visa(d.tab); else if(d.go)visa(d.go);
  else if(d.jam){if(!S.jam.includes(d.jam)){if(S.jam.length>=4)S.jam.shift();S.jam.push(d.jam)}ritaJamfor();ritaBlad();visa('jamfor')}
  else if(d.bort){S.jam=S.jam.filter(x=>x!==d.bort);ritaJamfor();ritaBlad()}
  else if(d.oppna){visa('karta');map.invalidateSize();valj(d.oppna,true)}
  else if(d.sort){S.sort=[d.sort,S.sort[0]===d.sort?-S.sort[1]:(['n','z'].includes(d.sort)?1:-1)];ritaAlla();$(`[data-sort=${d.sort}]`).focus()}
  else if(d.profil){S.vikt=[...PROFILER[d.profil].v];ritaBlad();uppdateraVikt()}
  else if(d.mw){S.p.mw=+d.mw;$('#p-mw').value=d.mw;ritaProjekt();ritaUnderlag();ritaJamfor()}
  else if(b.id==='share')kopiera(lank(),'Länken är kopierad');
  else if(b.id==='theme')tema(document.documentElement.dataset.theme==='dark'?'light':'dark');
  else if(b.id==='feedback')oppnaFb();
  else if(b.id==='fb-kop'){const g=i=>$('#fb-'+i).value.trim()||'(inget svar)';kopiera(`Återkoppling på DC-Kompassen version 2\nYrkesroll: ${g('roll')}\n+ Fungerade bra: ${g('plus')}\n- Fungerade inte: ${g('minus')}\n? Frågor: ${g('fraga')}\nÄndringar: ${g('ide')}`,'Svaren är kopierade')}
  else if(b.id==='skriv')print();
  else if(b.id==='kopiera')kopiera(underlagText(),'Underlaget är kopierat');
  else if(b.id==='rensa'){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Klicka igen för att rensa'}else{delete svar[S.k];lagra.set('svar',svar);ritaUnderlag();toast('Svaren är rensade')}}
  else if(b.id==='csv'){const rows=[['Kommunkod','Län',...KOL.map(c=>c[1])],...ordnade().map(k=>[k.k,lan(k).n,...KOL.map(([, ,f,vis],i)=>i===3?vis(f(k)):f(k)??'')])];
    const t='\ufeff'+rows.map(r=>r.map(x=>`"${String(typeof x==='number'?String(x).replace('.',','):x).replace(/"/g,'""')}"`).join(';')).join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download='dc-kompassen-kommuner.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
});
document.addEventListener('input',e=>{
  const t=e.target,d=t.dataset;
  if(d.p){S.p[d.p]=+t.value;ritaProjekt();ritaUnderlag();ritaJamfor()}
  else if(t.id==='p-svar'){S.p.svar=t.value===''||+t.value<0?'':+t.value;ritaProjekt();ritaUnderlag();ritaJamfor()}
  else if(d.vikt!=null){const n=[...S.vikt];n[d.vikt]=+t.value;if(!n.some((v,i)=>v>0&&!FAKTORER[i].egen)){t.value=S.vikt[d.vikt];toast('Minst en faktor med statistik behöver en vikt över noll');return}
    S.vikt=n;t.parentNode.querySelector('output').textContent=t.value;
    const rader=[],ix=index(KOM.get(S.k),rader);
    $('.index strong').textContent=ix.v??'–';
    $('.index b').textContent=idxText(ix.v);
    $('#index-tackning').textContent=indexTackning(ix);
    $('#index-utrakning').innerHTML=indexDetalj(ix,rader);
    document.querySelectorAll('[data-profil]').forEach(b=>b.setAttribute('aria-pressed',PROFILER[b.dataset.profil].v.join()===S.vikt.join()));uppdateraVikt()}
  else if(d.text){((svar[S.k]??={})[d.text]??={}).t=t.value;lagra.set('svar',svar)}
  else if(t.id==='filt'){S.filt=t.value;ritaAlla()}
  else if(t.id==='sok'){const k=NAMN.get(t.value.trim().toLowerCase());if(k&&k!==S.k)valj(k,true)}
});
document.addEventListener('change',e=>{
  const t=e.target,d=t.dataset;
  if(t.id==='lager'){S.lager=t.value;ritaKarta()}
  else if(t.id==='zon'){S.zon=t.value;ritaKarta()}
  else if(t.id==='p-k'){valj(t.value);$('#p-k').focus()}
  else if(t.name==='varme'){S.p.varme=t.value==='1';ritaProjekt();ritaUnderlag();ritaJamfor()}
  else if(t.name==='kyl'){S.p.kyl=t.value;ritaProjekt();ritaUnderlag()}
  else if(d.egen){(egen[S.k]??={})[d.egen]=t.value;lagra.set('egen',egen);ritaBlad();$(`[data-egen=${d.egen}]`).focus();uppdateraVikt()}
  else if(d.svar){((svar[S.k]??={})[d.svar]??={}).s=t.value;lagra.set('svar',svar);ritaUnderlag();$('#s-'+d.svar).focus()}
  else if(t.id==='lagg'&&t.value){S.jam.push(t.value);ritaJamfor();ritaBlad()}
});
$('#sok').addEventListener('keydown',e=>{if(e.key!=='Enter')return;const q=e.target.value.trim().toLowerCase(),k=q&&D.kommuner.find(k=>k.n.toLowerCase().startsWith(q));k?valj(k.k,true):toast('Ingen kommun med det namnet')});
$('#sok').addEventListener('focus',e=>e.target.select());
$('#tabs').addEventListener('keydown',e=>{const i=TABS.indexOf(S.tab),n={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:4}[e.key];if(n!=null){e.preventDefault();visa(TABS[(n+5)%5],true)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')dolj()});
$('#blad').addEventListener('scroll',dolj);

las();
$('#kommunlista').innerHTML=D.kommuner.map(k=>`<option value="${esc(k.n)}">`).join('');
$('#lager').innerHTML=Object.entries(LAGER).map(([i,l])=>`<option value="${i}" ${i===S.lager?'selected':''}>${l.namn}</option>`).join('');
document.documentElement.dataset.theme=lagra.get('tema','light');
initMap();tema(document.documentElement.dataset.theme);valj(S.k);ritaKallor();visa(S.tab);
addEventListener('hashchange',()=>{las();$('#lager').value=S.lager;valj(S.k);visa(S.tab)});

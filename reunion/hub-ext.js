/* ===================== Hub Universe : compléments à l'application de réunion =====================
   Inséré à l'intérieur du script principal (même portée) par scripts/build-reunion.py.
   Fiche entreprise + % de remplissage, réseaux sociaux, rangs, équipes Excel, fiches verrouillées. */

/* ---------- petits outils ---------- */
const SVGNS='http://www.w3.org/2000/svg';
const svgEl=(html)=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstChild};
const ICO={
  edit:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  exp:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>',
  imp:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>',
  tpl:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="2"/><path d="M3 8h14M8 3v14"/><circle cx="18" cy="18" r="4.2" fill="var(--bg)"/><path d="M18 16v4M16 18h4"/></svg>',
  out:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>',
};
const SOC={
  facebook:{l:'Facebook',c:'#1877F2',ph:'https://www.facebook.com/…',svg:c=>`<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="${c}"/><path d="M13.4 19.5v-6h2l.3-2.4h-2.3V9.6c0-.7.2-1.2 1.2-1.2h1.2V6.3c-.2 0-1-.1-1.8-.1-1.8 0-3 1.1-3 3.1v1.8H9v2.4h2v6z" fill="#fff"/></svg>`},
  instagram:{l:'Instagram',c:'#E1306C',ph:'https://www.instagram.com/…',svg:c=>`<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><rect width="24" height="24" rx="7" fill="${c}"/><rect x="5.5" y="5.5" width="13" height="13" rx="4" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="3.1" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="16.1" cy="7.9" r="1" fill="#fff"/></svg>`},
  linkedin:{l:'LinkedIn',c:'#0A66C2',ph:'https://www.linkedin.com/in/…',svg:c=>`<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><rect width="24" height="24" rx="5" fill="${c}"/><path d="M7 9.5h2.4V17H7zM8.2 5.8a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8zM10.9 9.5h2.3v1c.3-.6 1.1-1.2 2.3-1.2 2.4 0 2.9 1.6 2.9 3.7V17H16v-3.5c0-.8 0-1.9-1.2-1.9s-1.4.9-1.4 1.8V17h-2.5z" fill="#fff"/></svg>`},
};
const GREY='#b9bcc0';
/* couleur de salle assombrie pour que le texte blanc reste lisible */
const deep=c=>'color-mix(in srgb,'+(c||'#888')+' 62%,#000)';
const okUrl=v=>{v=(v||'').trim();if(!v)return'';if(!/^https?:\/\//i.test(v))v='https://'+v;try{const u=new URL(v);return u.protocol.startsWith('http')?u.href:''}catch(e){return''}};

/* anneau de progression */
function ring(pct,size){
  size=size||46;const r=size/2-4,c=2*Math.PI*r,off=c*(1-pct/100);
  const col=pct>=100?'#1f9d63':pct>=50?'var(--c2)':'#e0a326';
  return svgEl(`<span class="ring2" style="width:${size}px;height:${size}px" title="Fiche remplie à ${pct} %" aria-label="Fiche remplie à ${pct} %"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="4"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 ${size/2} ${size/2})" style="transition:stroke-dashoffset .5s ease"/></svg><b style="font-size:${size<40?10:12}px">${pct}%</b></span>`);
}
const pctOf=arr=>Math.round(100*arr.filter(x=>String(x||'').trim()).length/arr.length);
const acctPct=a=>pctOf([a.entreprise,a.prenom,a.nom,a.poste,a.adresse,(a.emails||[])[0],(a.tels||[])[0]]);
const memPct=t=>pctOf([t.prenom,t.nom,t.entreprise,t.poste,t.email,t.tel,t.linkedin]);

/* petite fenêtre (pop-up) */
function popup(title,body,onOk,okLabel){
  const wrap=h('div',{class:'dlg',role:'dialog','aria-modal':'true'});
  const box=h('div',{class:'card hx-pop'});
  const close=()=>wrap.remove();
  wrap.addEventListener('click',e=>{if(e.target===wrap)close()});
  box.append(h('div',{class:'row',style:'justify-content:space-between;flex-wrap:nowrap'},h('h3',{text:title}),h('button',{class:'x',type:'button','aria-label':'Fermer',text:'×',style:'width:44px;flex:none',onclick:close})),body,
    h('div',{class:'row'},h('button',{class:'btn solid',type:'button',text:okLabel||'Valider',onclick:()=>{if(onOk()!==false)close()}}),h('button',{class:'btn',type:'button',text:'Annuler',onclick:close})));
  wrap.append(box);document.body.append(wrap);
  const i=box.querySelector('input');if(i)setTimeout(()=>i.focus(),50);
  return close;
}

/* ---------- membres du hub dans « Mes équipes » ---------- */
const HUBT=(HUB.team||[]);
function mergeTeam(team){
  team=(team||[]).map(t=>({...t}));
  HUBT.forEach(m=>{
    const i=team.findIndex(t=>t.id===m.id||(t.hub!==true&&m.email&&(t.email||'').toLowerCase()===m.email.toLowerCase()));
    const old=i>-1?team[i]:{projets:[]};
    const merged={...old,id:m.id,hub:true,prenom:m.prenom,nom:m.nom,entreprise:m.entreprise,poste:m.poste,rang:m.rang,
      email:m.email||old.email||'',tel:m.tel||old.tel||'',linkedin:m.linkedin||old.linkedin||'',
      lock:{email:!!m.email,tel:!!m.tel,linkedin:!!m.linkedin}};
    if(i>-1)team[i]=merged;else team.push(merged);
  });
  const ids=new Set(HUBT.map(m=>m.id));
  return team.map(t=>t.hub&&!ids.has(t.id)?{...t,hub:false,lock:null}:t);
}
const _renderCur=renderCur;
renderCur=function(){A.team=mergeTeam(A.team);return _renderCur.apply(this,arguments)};
A.team=mergeTeam(A.team);

/* ---------- Mon compte ---------- */
let socDraft={};
function drawSoc(){
  const b=$('aSoc');b.textContent='';
  Object.entries(SOC).forEach(([k,s])=>{
    const on=!!socDraft[k];
    const btn=h('button',{type:'button',class:'soc','aria-label':s.l+(on?' (lien enregistré)':' (ajouter le lien)'),title:on?socDraft[k]:'Ajouter '+s.l});
    btn.append(svgEl(s.svg(on?s.c:GREY)));
    btn.addEventListener('click',()=>{
      const inp=h('input',{type:'url',inputmode:'url',placeholder:s.ph,value:socDraft[k]||''});
      const body=h('div',{style:'display:grid;gap:10px'},h('p',{class:'sub',text:'Collez le lien de votre page '+s.l+'.'}),inp);
      if(socDraft[k])body.append(h('button',{type:'button',class:'link',text:'Retirer ce lien',onclick:()=>{delete socDraft[k];drawSoc();updPct();document.querySelector('.hx-pop')?.closest('.dlg')?.remove()}}));
      popup(s.l,body,()=>{const u=okUrl(inp.value);if(inp.value.trim()&&!u){toast('Lien invalide');return false}if(u)socDraft[k]=u;else delete socDraft[k];drawSoc();updPct()});
    });
    b.append(btn);
  });
}
function draftAcct(){
  return {...A,entreprise:$('aEnt').value.trim(),prenom:$('aPre').value.trim(),nom:$('aNom').value.trim(),poste:$('aPoste').value.trim(),
    adresse:$('aAdr').value.trim(),emails:vals('aMails'),tels:vals('aTels'),sites:vals('aSites').map(okUrl).filter(Boolean),socials:{...socDraft}};
}
function updPct(){const b=$('aPct');b.textContent='';b.append(ring(acctPct(draftAcct()),52))}
const _renderAcct=renderAcct;
renderAcct=function(){
  A.team=mergeTeam(A.team);
  _renderAcct();
  $('aRang').textContent=HUB.rang||'';$('aRang').classList.toggle('hide',!HUB.rang);
  $('aAdr').value=A.adresse||'';
  multiRows('aSites',A.sites||[],'url','https://www.monsite.fr');
  $('aSites').querySelectorAll('input').forEach(i=>i.setAttribute('inputmode','url'));
  socDraft={...(A.socials||{})};if(!socDraft.linkedin&&HUB.linkedin)socDraft.linkedin=HUB.linkedin;
  drawSoc();updPct();
};
$('v-acct').addEventListener('input',e=>{if(e.target.closest('#col-team'))return;updPct()});
$('v-acct').addEventListener('click',e=>{if(e.target.closest('.x'))setTimeout(updPct,0)});
$('aAddSite').addEventListener('click',()=>{const r=addMulti('aSites','','url','https://www.monsite.fr');r.querySelector('input').setAttribute('inputmode','url');r.querySelector('input').focus()});
{
  const old=$('aSave'),n=old.cloneNode(true);old.replaceWith(n);
  n.addEventListener('click',()=>{
    const a=draftAcct();saveAcct(a);renderLogo();updPct();toast('Fiche enregistrée');
    fetch('/api/hub/'+HUB.org+'/profil',{method:'PUT',headers:{'content-type':'application/json'},credentials:'same-origin',
      body:JSON.stringify({prenom:a.prenom,nom:a.nom,poste:a.poste,email:(a.emails||[])[0]||'',telephone:(a.tels||[])[0]||'',linkedin:(a.socials||{}).linkedin||''})}).catch(()=>{});
  });
}

/* ---------- Mes équipes : cartes ---------- */
memCard=function(t,onEdit,extra){
  const pj=(t.projets||[]).map(espOf).filter(Boolean).filter((e,i,a)=>a.indexOf(e)===i);
  const sub=[t.poste,t.entreprise].filter(Boolean).join(' · ');
  const tools=h('div',{class:'mtools'});
  if(onEdit){tools.append(ring(memPct(t),40));const eb=h('button',{type:'button',class:'icbtn round','aria-label':'Modifier la fiche de '+fullName(t),title:'Modifier'});eb.innerHTML=ICO.edit;eb.addEventListener('click',onEdit);tools.append(eb)}
  return h('div',{class:'mem'},
    h('div',{class:'who'},h('span',{class:'av',text:(((t.prenom||'')[0]||'')+((t.nom||'')[0]||'')).toUpperCase()||'?'}),
      h('div',{class:'info'},t.rang?h('span',{class:'rtag',text:t.rang}):null,h('strong',{text:fullName(t)}),sub?h('small',{text:sub}):null),extra||null,onEdit?tools:null),
    (t.email||t.tel||t.linkedin)?h('div',{class:'ct'},t.email?h('span',{text:'✉ '+t.email}):null,t.tel?h('span',{text:'☎ '+t.tel}):null,t.linkedin?h('a',{href:t.linkedin,target:'_blank',rel:'noopener',text:'in · LinkedIn',style:'color:#0A66C2;font-weight:600'}):null):null,
    pj.length?h('div',{class:'row',style:'gap:6px'},pj.map(e=>h('span',{class:'salle',style:'background:'+deep(e.couleur),text:e.nom}))):null);
};

/* salles de réunion : boutons de couleur (texte blanc) */
let tSel=[];
function drawSalles(){
  const b=$('tProj');b.textContent='';b.className='row';b.style.gap='8px';
  const ls=S.projects.filter(isEsp).sort((a,c)=>a.nom.localeCompare(c.nom));
  if(!ls.length){b.append(h('span',{class:'sub',text:'Aucune salle pour l\'instant (Menu › Mon desk).'}));return}
  ls.forEach(e=>{const on=tSel.includes(e.id);
    b.append(h('button',{type:'button',class:'salle'+(on?'':' off'),style:on?'background:'+deep(e.couleur):'border-color:'+deep(e.couleur)+';color:'+deep(e.couleur),'aria-pressed':String(on),text:(on?'✓ ':'')+e.nom,
      onclick:()=>{tSel=on?tSel.filter(x=>x!==e.id):[...tSel,e.id];drawSalles()}}))});
}
fillProjChecks=function(sel){tSel=[...(sel||[])];drawSalles();tDD={get:()=>[...tSel]}};

const _openMem=openMem;
openMem=function(t){
  _openMem(t);
  const lk=t&&t.hub,lock=(t&&t.lock)||{};
  $('tRang').value=t?t.rang||'':'';$('tLi').value=t?t.linkedin||'':'';
  [['tPre',lk],['tNom',lk],['tEnt',lk],['tPoste',lk],['tRang',lk],['tMail',lk&&lock.email],['tTel',lk&&lock.tel],['tLi',lk&&lock.linkedin]].forEach(([id,d])=>{$(id).disabled=!!d;$(id).title=d?'Renseigné par la personne elle-même':''});
  $('tLockNote').classList.toggle('hide',!lk);
  $('tCancel').textContent=lk?'Fermer':t?'Retirer de l\'équipe':'Annuler';
  $('tFormPct').textContent='';$('tFormPct').append(ring(memPct(t||{}),40));
  if(lk)$('tMail').focus();
};
$('memForm').addEventListener('input',()=>{const f={prenom:$('tPre').value,nom:$('tNom').value,entreprise:$('tEnt').value,poste:$('tPoste').value,email:$('tMail').value,tel:$('tTel').value,linkedin:$('tLi').value};$('tFormPct').textContent='';$('tFormPct').append(ring(memPct(f),40))});
{
  const ok=$('tOk'),n=ok.cloneNode(true);ok.replaceWith(n);
  n.addEventListener('click',()=>{
    const old=(A.team||[]).find(x=>x.id===editMem)||{};
    const li=okUrl($('tLi').value);
    if($('tLi').value.trim()&&!li){toast('Lien LinkedIn invalide');return}
    const t=old.hub
      ?{...old,email:$('tMail').value.trim(),tel:$('tTel').value.trim(),linkedin:li,projets:tDD?tDD.get():[]}
      :{...old,id:editMem||uid(),prenom:$('tPre').value.trim(),nom:$('tNom').value.trim(),entreprise:$('tEnt').value.trim(),poste:$('tPoste').value.trim(),rang:$('tRang').value.trim(),email:$('tMail').value.trim(),tel:$('tTel').value.trim(),linkedin:li,projets:tDD?tDD.get():[]};
    if(!t.prenom&&!t.nom){toast('Indiquez au moins un prénom ou un nom');return}
    const team=(A.team||[]).slice(),i=team.findIndex(x=>x.id===t.id);if(i>-1)team[i]=t;else team.push(t);
    saveAcct({...A,team});closeMem();renderTeam();toast(fullName(t)+' enregistré(e)');
  });
  const c=$('tCancel'),c2=c.cloneNode(true);c.replaceWith(c2);
  c2.addEventListener('click',()=>{
    const t=(A.team||[]).find(x=>x.id===editMem);
    if(!editMem||(t&&t.hub)){closeMem();return}
    if(!c2.dataset.c){c2.dataset.c='1';c2.textContent='Confirmer le retrait';return}
    saveAcct({...A,team:(A.team||[]).filter(x=>x.id!==editMem)});closeMem();renderTeam();
  });
}

/* ---------- Excel : modèle, import, export ---------- */
let xlsxP=null;
const loadXLSX=()=>xlsxP||(xlsxP=new Promise((ok,ko)=>{if(window.XLSX)return ok(window.XLSX);const s=document.createElement('script');s.src='/vendor/xlsx-0.18.5.min.js';s.onload=()=>ok(window.XLSX);s.onerror=()=>{xlsxP=null;ko()};document.head.append(s)}));
const COLS=['Prénom','Nom','Entreprise','Poste','Rang','Adresse mail','Téléphone','LinkedIn','Salles de réunion'];
const slug=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()||'hub';
function sheetFrom(X,rows){
  const ws=X.utils.aoa_to_sheet([COLS,...rows]);
  ws['!cols']=[14,16,20,24,16,28,16,34,34].map(w=>({wch:w}));
  ws['!autofilter']={ref:'A1:I1'};
  return ws;
}
async function dlTemplate(){
  let X;try{X=await loadXLSX()}catch(e){toast('Téléchargement impossible pour le moment');return}
  const wb=X.utils.book_new();
  X.utils.book_append_sheet(wb,sheetFrom(X,[]),'Équipe');
  const how=X.utils.aoa_to_sheet([
    ['Comment remplir ce fichier'],[''],
    ['1. Une ligne par collaborateur, dans l\'onglet « Équipe ». Le prénom ou le nom est obligatoire, le reste est facultatif.'],
    ['2. Rang : Dirigeant, Administrateur, Manager, Salarié, ou le vôtre (il sert d\'étiquette de recherche).'],
    ['3. Salles de réunion : leurs noms séparés par des virgules (ex. LSVB, Comptoir du Miam). Une salle inconnue est créée.'],
    ['4. Enregistrez le fichier, puis Hub Universe › Mon compte › Mes équipes › Importer.'],
    ['Une personne déjà présente (même adresse mail, ou même prénom et nom) est mise à jour au lieu d\'être ajoutée en double.']]);
  how['!cols']=[{wch:110}];
  X.utils.book_append_sheet(wb,how,'Mode d\'emploi');
  X.writeFile(wb,'modele-equipe-hub-universe.xlsx');
}
async function exportTeam(){
  let X;try{X=await loadXLSX()}catch(e){toast('Export impossible pour le moment');return}
  const team=(A.team||[]).slice().sort((x,y)=>fullName(x).localeCompare(fullName(y)));
  const rows=team.map(t=>[t.prenom||'',t.nom||'',t.entreprise||'',t.poste||'',t.rang||'',t.email||'',t.tel||'',t.linkedin||'',(t.projets||[]).map(espOf).filter(Boolean).map(e=>e.nom).filter((n,i,a)=>a.indexOf(n)===i).join(', ')]);
  const wb=X.utils.book_new();X.utils.book_append_sheet(wb,sheetFrom(X,rows),'Équipe');
  X.writeFile(wb,'equipe-'+slug(HUB.hub)+'-'+new Date().toISOString().slice(0,10)+'.xlsx');
  toast(team.length+' personne'+(team.length>1?'s':'')+' exportée'+(team.length>1?'s':''));
}
const normK=k=>String(k||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]/g,'');
const KEYMAP={prenom:'prenom',nom:'nom',entreprise:'entreprise',societe:'entreprise',poste:'poste',fonction:'poste',rang:'rang',role:'rang',adressemail:'email',email:'email',mail:'email',telephone:'tel',tel:'tel',linkedin:'linkedin',sallesdereunion:'salles',salles:'salles'};
async function importTeam(file){
  let X;try{X=await loadXLSX()}catch(e){toast('Import impossible pour le moment');return}
  let rows;
  try{const wb=X.read(await file.arrayBuffer(),{type:'array'});const ws=wb.Sheets['Équipe']||wb.Sheets[wb.SheetNames[0]];rows=X.utils.sheet_to_json(ws,{defval:''})}
  catch(e){toast('Fichier illisible : utilisez le modèle Excel');return}
  const team=(A.team||[]).slice();let add=0,upd=0;
  rows.forEach(r=>{
    const o={};Object.keys(r).forEach(k=>{const m=KEYMAP[normK(k)];if(m)o[m]=String(r[k]).trim()});
    if(!o.prenom&&!o.nom)return;
    const salles=(o.salles||'').split(/[,;]/).map(s=>s.trim()).filter(Boolean).map(n=>{const ex=S.projects.find(p=>isEsp(p)&&p.nom.toLowerCase()===n.toLowerCase());return(ex||newProject(n,null,'prive'))}).filter(Boolean).map(p=>p.id);
    const li=okUrl(o.linkedin||'');
    const i=team.findIndex(t=>(o.email&&(t.email||'').toLowerCase()===o.email.toLowerCase())||(fullName(t).toLowerCase()===[o.prenom,o.nom].filter(Boolean).join(' ').toLowerCase()));
    if(i>-1){
      const t=team[i],lk=t.lock||{};
      team[i]=t.hub?{...t,email:lk.email?t.email:(o.email||t.email),tel:lk.tel?t.tel:(o.tel||t.tel),linkedin:lk.linkedin?t.linkedin:(li||t.linkedin),projets:[...new Set([...(t.projets||[]),...salles])]}
        :{...t,prenom:o.prenom||t.prenom,nom:o.nom||t.nom,entreprise:o.entreprise||t.entreprise,poste:o.poste||t.poste,rang:o.rang||t.rang,email:o.email||t.email,tel:o.tel||t.tel,linkedin:li||t.linkedin,projets:[...new Set([...(t.projets||[]),...salles])]};
      upd++;
    }else{team.push({id:uid(),prenom:o.prenom||'',nom:o.nom||'',entreprise:o.entreprise||'',poste:o.poste||'',rang:o.rang||'',email:o.email||'',tel:o.tel||'',linkedin:li,projets:salles});add++}
  });
  if(!add&&!upd){toast('Aucune ligne trouvée : remplissez au moins le prénom ou le nom');return}
  saveAcct({...A,team});renderTeam();
  toast(add+' ajoutée'+(add>1?'s':'')+', '+upd+' mise'+(upd>1?'s':'')+' à jour');
}
[['tExp',ICO.exp,exportTeam],['tTpl',ICO.tpl,dlTemplate]].forEach(([id,ic,fn])=>{const b=$(id);b.innerHTML=ic;b.addEventListener('click',fn)});
$('tImpBtn').innerHTML=ICO.imp;
$('tImpBtn').addEventListener('click',()=>$('tImpFile').click());
$('tImpFile').addEventListener('change',()=>{const f=$('tImpFile').files[0];$('tImpFile').value='';if(f)importTeam(f)});

/* ---------- recherche : les personnes aussi (nom, rang, poste, entreprise) ---------- */
$('search').addEventListener('input',()=>{
  const q=$('search').value.trim().toLowerCase(),box=$('searchRes');if(!q)return;
  const ppl=(A.team||[]).filter(t=>[fullName(t),t.rang,t.poste,t.entreprise,t.email].join(' ').toLowerCase().includes(q));
  if(!ppl.length)return;
  const none=box.querySelector('p.sub');if(none&&none.textContent==='Aucun résultat.')none.remove();
  box.append(h('h3',{text:'Personnes',style:'margin:10px 0 2px'}));
  ppl.forEach(t=>box.append(memCard(t,()=>{go('acct');setTimeout(()=>openMem(t),50)})));
});

/* ===================== Mes tâches : progression ===================== */
function progressOf(acts){const tot=acts.length,done=acts.filter(a=>a.t.done).length;return{tot,done,pct:tot?Math.round(100*done/tot):0}}
function tasksBlock(acts,onChange){
  const box=h('div',{class:'alist'});
  if(!acts.length){box.append(h('p',{class:'sub',text:'Aucune tâche pour l\'instant.'}));return box}
  acts.sort((x,y)=>(!!x.t.done)-(!!y.t.done)||new Date(y.m.date)-new Date(x.m.date)).forEach(a=>{
    const st=stOf(a.t),cb=h('input',{type:'checkbox','aria-label':a.t.tache});cb.checked=!!a.t.done;
    cb.addEventListener('change',()=>{const m=S.meetings.find(x=>x.id===a.m.id);if(!m)return;put('meetings',{...m,todo:m.todo.map((t,j)=>j===a.i?{...t,done:cb.checked}:t)});onChange()});
    const meta=[a.t.responsable&&'👤 '+a.t.responsable,a.t.echeance&&'📅 '+a.t.echeance].filter(Boolean);
    box.append(h('div',{class:'act'+(a.t.done?' done':'')},cb,h('div',{},
      h('div',{class:'t'},h('span',{class:'tag'+(st==='valider'?' v':st==='fait'?' d':''),text:st==='valider'?'Valider':st==='fait'?'Fait':'Faire'}),a.t.tache),
      meta.length?h('div',{class:'m'},meta.map(x=>h('span',{text:x}))):null,
      h('button',{type:'button',class:'src',text:'↳ '+(a.m.titre||'Réunion sans titre')+' · '+fr(a.m.date,{day:'numeric',month:'short'}),onclick:()=>openMeet(S.meetings.find(x=>x.id===a.m.id)||a.m)}))));
  });
  return box;
}
const _renderActs=renderActs;
renderActs=function(){
  _renderActs();
  $('actSum').textContent=$('actSum').textContent.replace(/actions?/g,m=>m==='actions'?'tâches':'tâche').replace(/affichée/g,'affichée');
  const all=allActs(),g=progressOf(all),r=$('actRing');r.textContent='';
  r.append(ring(g.pct,64),h('div',{class:'pinfo'},h('strong',{text:g.done+' sur '+g.tot+' tâche'+(g.tot>1?'s':'')+' faite'+(g.done>1?'s':'')}),h('small',{text:g.tot-g.done?((g.tot-g.done)+' encore à faire ou à valider'):'Tout est fait, bravo !'})));
  const bars=$('actBars');bars.textContent='';
  S.projects.filter(isEsp).sort((a,b)=>a.nom.localeCompare(b.nom)).forEach(e=>{
    const p=progressOf(all.filter(a=>inEsp(a.m,e.id)));if(!p.tot)return;
    bars.append(h('button',{type:'button',class:'pbar',onclick:()=>{actF={...actF,salle:actF.salle===e.id?'':e.id};renderActs()},'aria-pressed':String(actF.salle===e.id)},
      h('span',{class:'nm',text:e.nom}),h('span',{class:'tr'},h('span',{style:'width:'+p.pct+'%;background:'+deep(e.couleur)})),h('b',{text:p.pct+'%'})));
  });
};

/* ===================== Projet : ses tâches, avec progression ===================== */
const _renderProj=renderProj;
renderProj=function(){
  _renderProj();
  const p=proj(curProj),esp=p&&!p.parentId;
  const acts=allActs().filter(a=>!p?!proj(a.m.projetId):esp?inEsp(a.m,p.id):a.m.projetId===p.id);
  const g=progressOf(acts),head=$('pTaskHead');head.textContent='';
  head.append(h('h3',{text:'Tâches'}),acts.length?ring(g.pct,44):null);
  const b=$('pTasks');b.textContent='';b.append(tasksBlock(acts,()=>renderProj()));
};

/* ===================== Mon univers : les projets en planètes ===================== */
VIEWS.push('univ');
const _go=go;
go=function(v){_go(v);if(v==='univ')renderUniv()};
function renderUniv(){
  const sky=$('univSky');sky.textContent='';
  const all=allActs(),salles=S.projects.filter(isEsp).sort((a,b)=>(a.created||'').localeCompare(b.created||''));
  const core=h('button',{type:'button',class:'core','aria-label':'Mon desk',onclick:()=>go('desk')});
  if(A.logo)core.append(h('img',{src:A.logo,alt:''}));else core.append(h('span',{text:initials2(HUB.hub||A.entreprise||'Hub')}));
  sky.append(core);
  const n=salles.length;
  if(!n){sky.append(h('p',{class:'empty',text:'Créez une salle de réunion (Menu › Mon desk) : elle apparaîtra ici comme une planète.'}));}
  salles.forEach((e,i)=>{
    const r=n===1?30:19+i*(19/Math.max(1,n-1));
    const dur=40+i*14,start=-(i*137%360);
    const ms=S.meetings.filter(m=>inEsp(m,e.id)),pr=progressOf(all.filter(a=>inEsp(a.m,e.id)));
    const W=sky.clientWidth||360,size=Math.round(Math.min(W*.15,84,(W*.09)+ms.length*5));
    const orbit=h('div',{class:'orb',style:'--r:'+r+'%;--d:'+dur+'s;--s:'+start+'deg'});
    const pl=h('button',{type:'button',class:'planet',style:'--c:'+e.couleur+';--z:'+size+'px','aria-label':'Salle '+e.nom+', '+ms.length+' réunion'+(ms.length>1?'s':'')+', tâches faites '+pr.pct+' %',onclick:()=>openProj(e.id)});
    pl.append(h('span',{class:'ball'}),h('span',{class:'lbl'},h('b',{text:e.nom}),h('small',{text:ms.length+' réunion'+(ms.length>1?'s':'')+(pr.tot?' · '+pr.pct+' %':'')})));
    const ks=kids(e.id);
    ks.forEach((k,j)=>{const a=(j/ks.length)*6.283-1.2,R=size/2+16;
      pl.append(h('span',{class:'moon',role:'button',tabindex:'0','aria-label':'Projet '+k.nom,title:k.nom,style:'--c:'+k.couleur+';left:calc(50% + '+(Math.cos(a)*R).toFixed(1)+'px);top:calc('+(size/2)+'px + '+(Math.sin(a)*R).toFixed(1)+'px)',
        onclick:ev=>{ev.stopPropagation();openProj(k.id)},onkeydown:ev=>{if(ev.key==='Enter'){ev.stopPropagation();openProj(k.id)}}}))});
    orbit.append(h('div',{class:'arm'},pl));
    sky.append(orbit);
  });
  const leg=$('univLeg');leg.textContent='';
  salles.forEach(e=>{const ks=kids(e.id);leg.append(h('button',{type:'button',class:'lg',onclick:()=>openProj(e.id)},h('span',{class:'dot',style:'background:'+e.couleur}),h('span',{text:e.nom+(ks.length?' · '+ks.length+' projet'+(ks.length>1?'s':''):'')})))});
}
const initials2=s=>String(s).split(/\s+/).filter(Boolean).map(w=>w[0]).join('').slice(0,2).toUpperCase();
$('univPause').addEventListener('click',()=>{const on=$('v-univ').classList.toggle('paused');$('univPause').textContent=on?'▶ Animer':'❚❚ Pause'});

/* ===================== Appel / visio : démarrer, enregistrer, synthétiser en un geste ===================== */
const DEMO_CALL="Bonjour à tous, merci d'être là. On fait le point sur le match du 24 janvier. Paul, où en est la billetterie ? On est à 1 450 places vendues, il nous reste un mois. Il faudrait lancer le tarif famille cette semaine. D'accord, je m'en occupe d'ici vendredi. Emma, tu peux préparer l'affiche et la publier lundi ? Oui, je l'envoie pour validation à Erwan avant. Côté partenaires, Trichet Loué Energies veut un stand dans le hall : il faut réserver l'emplacement. On valide aussi l'animation de mi-temps avec l'école de basket. Parfait, on se revoit dans quinze jours.";
function callSheet(){
  const wrap=h('div',{class:'dlg',role:'dialog','aria-modal':'true','aria-label':'Enregistrer un appel ou une visio'});
  const box=h('div',{class:'card hx-pop callSheet'});const close=()=>wrap.remove();
  wrap.addEventListener('click',e=>{if(e.target===wrap)close()});
  const opt=(ico,t,d,fn,off)=>{const b=h('button',{type:'button',class:'copt'+(off?' off':'')},h('span',{class:'ci',text:ico}),h('span',{class:'ct2'},h('strong',{text:t}),h('small',{text:d})));b.addEventListener('click',()=>{close();fn()});return b};
  const demo=!!HUB.demo;
  box.append(
    h('div',{class:'row',style:'justify-content:space-between;flex-wrap:nowrap'},h('h3',{text:'Appel ou visio'}),h('button',{class:'x',type:'button','aria-label':'Fermer',text:'×',style:'width:44px;flex:none',onclick:close})),
    h('p',{class:'sub',text:'Un geste : la réunion est créée, l\'enregistrement démarre, et la synthèse avec la to-do list arrive à la fin.'}),
    opt('📞','Appel téléphonique','Mettez l\'appel en haut-parleur et posez votre téléphone à côté : l\'appli écoute les deux voix.',()=>{toast('Haut-parleur activé ? C\'est parti.');setTimeout(()=>$('hQuick').click(),400)}),
    opt('💻','Visio sur cet ordinateur','Zoom, Teams, Meet… L\'appli enregistre le son de l\'onglet de la visio et votre micro.',()=>demo?fakeRec('Visio'):soon('L\'enregistrement d\'une visio')),
    opt('📁','Importer un enregistrement','Un fichier audio : enregistrement d\'appel de votre téléphone, de Zoom ou de Teams.',()=>demo?fakeImport():soon('L\'import d\'un fichier audio')),
    opt('📋','Coller une transcription','La transcription fournie par Teams, Zoom ou Meet : la synthèse est immédiate.',pasteTx));
  wrap.append(box);document.body.append(wrap);
}
const soon=what=>toast(what+' arrive dans une prochaine version');
function fakeRec(kind){
  let t=0;const tm=h('div',{class:'crec',text:'00:00'});
  const wrap=h('div',{class:'dlg',role:'dialog','aria-modal':'true'}),box=h('div',{class:'card hx-pop',style:'text-align:center;justify-items:center'});
  const iv=setInterval(()=>{t++;tm.textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')},1000);
  box.append(h('span',{class:'cdot'}),h('h3',{text:kind+' en cours d\'enregistrement'}),tm,h('p',{class:'sub',text:'Maquette : l\'enregistrement est simulé. Dans l\'appli, le son de la visio et votre micro sont captés.'}),
    h('div',{class:'row',style:'justify-content:center'},
      h('button',{class:'btn solid',type:'button',text:'Terminer et synthétiser',onclick:()=>{clearInterval(iv);wrap.remove();summarize(DEMO_CALL,Math.max(t,1260))}}),
      h('button',{class:'btn',type:'button',text:'Annuler',onclick:()=>{clearInterval(iv);wrap.remove()}})));
  wrap.append(box);document.body.append(wrap);
}
function fakeImport(){
  const inp=h('input',{type:'file',accept:'audio/*,video/*,.m4a,.mp3,.wav,.mp4'});
  inp.addEventListener('change',()=>{const f=inp.files[0];if(!f)return;toast('Transcription de « '+f.name+' »…');setTimeout(()=>summarize(DEMO_CALL,1500),900)});
  inp.click();
}
function pasteTx(){
  const ta=h('textarea',{placeholder:'Collez ici la transcription de l\'appel ou de la visio',style:'min-height:180px'});
  popup('Coller une transcription',h('div',{style:'display:grid;gap:10px'},ta),()=>{const v=ta.value.trim();if(v.length<20){toast('Collez d\'abord la transcription');return false}summarize(v,0)},'Synthétiser');
}
{
  const b=h('button',{class:'btn',type:'button',id:'hCall',text:'📞 Appel / visio'});b.addEventListener('click',callSheet);
  $('homeBtns').insertBefore(b,$('hQuick'));
}

/* ===================== Après un appel : notification pour le classer ===================== */
function callNotif(c){
  const old=document.querySelector('.cnotif');if(old)old.remove();
  const sal=S.projects.filter(p=>!p.id.startsWith('ecoute')).sort((a,b)=>{const la=Math.max(0,...S.meetings.filter(m=>m.projetId===a.id).map(m=>+new Date(m.date))),lb=Math.max(0,...S.meetings.filter(m=>m.projetId===b.id).map(m=>+new Date(m.date)));return lb-la}).slice(0,6);
  const sug=c.suggest&&proj(c.suggest);
  const card=h('div',{class:'cnotif',role:'alertdialog','aria-label':'Appel terminé'});
  const close=()=>card.remove();
  const file=pid=>{
    const p=proj(pid),m={id:uid(),titre:'Appel avec '+c.nom,lieu:'Téléphone',date:new Date(Date.now()-c.min*6e4).toISOString(),projetId:pid,motsCles:['appel'],
      participants:[{prenom:'Erwan',nom:'Huguet',role:HUB.rang||''},{prenom:c.nom.split(' ')[0],nom:c.nom.split(' ').slice(1).join(' '),role:c.role||''}],status:'brouillon',dur:c.min*60};
    put('meetings',m);close();toast('Appel classé dans '+pName(pid));refresh();
  };
  card.append(
    h('div',{class:'cn-h'},h('span',{class:'cn-i',text:'📞'}),h('div',{},h('strong',{text:'Appel terminé · '+c.nom}),h('small',{text:c.min+' min · '+(c.role||'')+' · à l\'instant'})),
      h('button',{type:'button',class:'x','aria-label':'Ignorer',text:'×',onclick:close})),
    h('p',{class:'cn-q',text:'Classer ce coup de fil dans…'}),
    sug?h('button',{type:'button',class:'salle',style:'background:'+deep(sug.couleur)+';justify-self:start',text:'★ '+pName(sug.id)+' (suggéré)',onclick:()=>file(sug.id)}):null,
    h('div',{class:'row',style:'gap:6px'},sal.filter(p=>!sug||p.id!==sug.id).map(p=>h('button',{type:'button',class:'salle off',style:'border-color:'+deep(p.couleur)+';color:'+deep(p.couleur),text:p.nom,onclick:()=>file(p.id)}))),
    h('div',{class:'row',style:'gap:8px'},
      h('button',{type:'button',class:'btn sm solid',text:'Classer et synthétiser',onclick:()=>{const pid=(sug&&sug.id)||(sal[0]&&sal[0].id);close();summarize(DEMO_CALL,c.min*60);setTimeout(()=>toast('Synthèse rangée dans '+pName(pid)),300)}}),
      h('button',{type:'button',class:'btn sm',text:'Plus tard',onclick:close})));
  document.body.append(card);
}
if(HUB.demo){
  let shown=false;try{shown=sessionStorage.getItem('cnotif.'+HUB.org)==='1'}catch(e){}
  const tryShow=()=>{if(view!=='apps'&&view!=='rec'){setTimeout(tryShow,4000);return}try{sessionStorage.setItem('cnotif.'+HUB.org,'1')}catch(e){}
    const c=(HUB.key==='lsvb')?{nom:'Marc Trichet',role:'Trichet Loué Energies',min:12,suggest:'l-tle'}:{nom:'Marc Trichet',role:'Trichet Loué Energies',min:12,suggest:'p-tle'};
    callNotif(c)};
  if(!shown)setTimeout(tryShow,8000);
}

/* =====================================================================================
   ÉCRAN D'APPLIS DU HUB (façon iPhone) : applis gratuites, freemium et à débloquer
   ===================================================================================== */
const PLAN={free:{l:'Gratuit',c:'#1f9d63'},starter:{l:'Starter',c:'#2563eb'},premium:{l:'Premium',c:'#7c3aed'},soon:{l:'Bientôt',c:'#8a8f8c'}};
const G=(p)=>'<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
const APPS=[
  {id:'reu',l:'Réunions',plan:'free',bg:'#111',g:G('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),go:'rec',d:'Enregistrer une réunion, obtenir la synthèse et la to-do list.'},
  {id:'agenda',l:'Agenda',plan:'free',bg:'#e5484d',g:G('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),go:'agenda',d:'Toutes vos réunions et rendez-vous, par salle et par projet.'},
  {id:'msg',l:'Messages',plan:'free',bg:'#22c55e',g:G('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'),go:'chat',d:'Une discussion de groupe par salle et par projet. Gratuit jusqu\'à 20 groupes.'},
  {id:'taches',l:'Tâches',plan:'free',bg:'#f59e0b',g:G('<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),go:'acts',d:'Toutes les tâches de vos réunions, avec la progression.'},
  {id:'univ',l:'Univers',plan:'free',bg:'#0d1f18',g:G('<circle cx="12" cy="12" r="3.2"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-25 12 12)"/>'),go:'univ',d:'Vos salles et projets en planètes.'},
  {id:'desk',l:'Desk',plan:'free',bg:'#0ea5e9',g:G('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'),go:'desk',d:'Vos salles de réunion, projets et réunions.'},
  {id:'equipe',l:'Équipe',plan:'free',bg:'#64748b',g:G('<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>'),go:'acct',d:'Fiche entreprise, carnet d\'équipe, import Excel.'},
  {id:'ia',l:'Assistant IA',plan:'premium',bg:'linear-gradient(135deg,#7c3aed,#06b6d4)',g:G('<path d="M12 3l1.8 4.6L18 9.4l-4.2 1.8L12 16l-1.8-4.8L6 9.4l4.2-1.8z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'),d:'Votre assistant pro personnel : il prépare vos réunions, répond à vos questions sur vos projets, rédige vos mails et relance vos tâches. Une licence par personne.'},
  {id:'msgpro',l:'Messages Pro',plan:'starter',bg:'#15803d',g:G('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9 12h6M12 9v6"/>'),d:'Groupes illimités, fichiers et photos stockés dans le cloud, recherche dans tout l\'historique.'},
  {id:'visio',l:'Visio',plan:'starter',bg:'#2563eb',g:G('<rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10 5-3v10l-5-3"/>'),d:'Visio dans chaque salle, invités par lien, synthèse automatique à la fin.'},
  {id:'cloud',l:'Fichiers',plan:'starter',bg:'#0891b2',g:G('<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 8.5a4 4 0 0 1-.5 9.5z"/>'),d:'Stockage cloud des documents par salle et par projet.'},
  {id:'voix',l:'Qui parle ?',plan:'premium',bg:'#7c3aed',g:G('<circle cx="8" cy="9" r="3"/><path d="M3 19a5 5 0 0 1 10 0"/><path d="M16 8a4 4 0 0 1 0 8M19 5a8 8 0 0 1 0 14"/>'),d:'Séparation des voix : la synthèse sait qui a dit quoi.'},
  {id:'appels',l:'Appels pro',plan:'premium',bg:'#9333ea',g:G('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'),d:'Appels vers de vrais numéros depuis l\'appli, enregistrés et synthétisés.'},
  {id:'planning',l:'Planning',plan:'soon',bg:'#db2777',g:G('<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 13h3M13 13h3M8 17h3"/>'),d:'Planning des bénévoles et des équipes par pôle.'},
  {id:'rentab',l:'Rentabilité',plan:'soon',bg:'#ca8a04',g:G('<path d="M4 19V5M4 19h16"/><path d="m7 15 4-4 3 3 5-6"/>'),d:'Rentabilité des événements à partir de vos ventes SumUp.'},
  {id:'frais',l:'Notes de frais',plan:'soon',bg:'#475569',g:G('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),d:'Photographiez un ticket, il est classé et exporté.'},
];
const unl=()=>{try{return JSON.parse(localStorage.getItem('hub.unlocked.'+HUB.org)||'[]')}catch(e){return[]}};
const isOpen=a=>a.plan==='free'||unl().includes(a.id);
VIEWS.push('apps','agenda','chat');
function renderApps(){
  const g=$('appGrid');g.textContent='';
  const sec=(t,list)=>{if(!list.length)return;g.append(h('h3',{class:'apph',text:t}));const w=h('div',{class:'appw'});list.forEach(a=>w.append(appIcon(a)));g.append(w)};
  sec('Vos applications',APPS.filter(isOpen));
  sec('À débloquer',APPS.filter(a=>!isOpen(a)&&a.plan!=='soon'));
  sec('Bientôt dans votre hub',APPS.filter(a=>a.plan==='soon'));
  $('appsHub').textContent=HUB.hub||'Mon hub';
}
function appIcon(a){
  const open=isOpen(a),b=h('button',{type:'button',class:'appi'+(open?'':' locked'),'aria-label':a.l+(open?'':' · '+PLAN[a.plan].l)});
  const ic=h('span',{class:'ico',style:'background:'+a.bg});ic.innerHTML=a.g;
  if(!open)ic.append(h('span',{class:'lock',text:a.plan==='soon'?'…':'🔒'}));
  if(a.id==='msg'){const n=chatUnread();if(n)ic.append(h('span',{class:'bdg',text:String(n)}))}
  if(a.id==='taches'){const n=allActs().filter(x=>!x.t.done).length;if(n)ic.append(h('span',{class:'bdg',text:String(n)}))}
  b.append(ic,h('span',{class:'nm',text:a.l}));if(!open)b.append(h('span',{class:'pl',style:'color:'+PLAN[a.plan].c,text:PLAN[a.plan].l}));
  b.addEventListener('click',()=>open?(a.go?go(a.go):toast(a.l+' : bientôt')):paywall(a));
  return b;
}
function paywall(a){
  const p=PLAN[a.plan],body=h('div',{style:'display:grid;gap:12px'});
  const ic=h('span',{class:'ico',style:'background:'+a.bg+';width:64px;height:64px'});ic.innerHTML=a.g;
  body.append(h('div',{class:'row',style:'gap:14px;flex-wrap:nowrap'},ic,h('div',{style:'display:grid'},h('strong',{text:a.l,style:'font-size:18px'}),h('span',{text:p.l,style:'color:'+p.c+';font-weight:700'}))),
    h('p',{text:a.d,style:'margin:0'}));
  if(a.plan==='soon'){body.append(h('p',{class:'sub',text:'Cette application est en préparation. Vous serez prévenu dès son ouverture.'}));popup(a.l,body,()=>{toast('Vous serez prévenu')},'Me prévenir');return}
  body.append(h('div',{class:'price'},h('b',{text:'Offre '+p.l}),h('span',{text:'Prix par mois à définir (étude de marché en cours)'})),
    h('p',{class:'sub',text:(HUB.demo?'Maquette : « Essayer » débloque l\'appli pour cette démonstration. ':'')+'Le paiement arrivera en V2 (SumUp).'}));
  popup(a.l,body,()=>{if(!HUB.demo){toast('Les offres payantes arrivent en V2');return}const u=unl();if(!u.includes(a.id))u.push(a.id);try{localStorage.setItem('hub.unlocked.'+HUB.org,JSON.stringify(u))}catch(e){}renderApps();toast(a.l+' débloqué pour la démo')},'Essayer gratuitement');
}

/* bouton « applis » dans l'en-tête */
{
  const b=h('button',{type:'button',class:'appsBtn','aria-label':'Mes applications',title:'Mes applications'});
  b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="5" r="2.2"/><circle cx="12" cy="5" r="2.2"/><circle cx="19" cy="5" r="2.2"/><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/><circle cx="5" cy="19" r="2.2"/><circle cx="12" cy="19" r="2.2"/><circle cx="19" cy="19" r="2.2"/></svg>';
  b.addEventListener('click',()=>go('apps'));
  $('hName').parentNode.prepend(b);
}

/* =====================================================================================
   AGENDA (gratuit)
   ===================================================================================== */
let agM=new Date(),agSel=new Date();agM.setDate(1);
const sameDay=(a,b)=>a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
function evs(){return S.meetings.filter(m=>m.date&&m.status!=='cancelled').map(m=>({m,d:new Date(m.date),c:(espOf(m.projetId)||{}).couleur||'#9aa3ad'}))}
function renderAgenda(){
  const E=evs(),y=agM.getFullYear(),mo=agM.getMonth();
  $('agTitle').textContent=agM.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
  const grid=$('agGrid');grid.textContent='';
  ['lun.','mar.','mer.','jeu.','ven.','sam.','dim.'].forEach(d=>grid.append(h('span',{class:'agd',text:d})));
  const first=new Date(y,mo,1),off=(first.getDay()+6)%7,days=new Date(y,mo+1,0).getDate(),today=new Date();
  for(let i=0;i<off;i++)grid.append(h('span',{}));
  for(let d=1;d<=days;d++){
    const dt=new Date(y,mo,d),es=E.filter(e=>sameDay(e.d,dt));
    const c=h('button',{type:'button',class:'agc'+(sameDay(dt,today)?' today':'')+(sameDay(dt,agSel)?' sel':''),'aria-label':fr(dt,{weekday:'long',day:'numeric',month:'long'})+(es.length?', '+es.length+' événement'+(es.length>1?'s':''):''),onclick:()=>{agSel=dt;renderAgenda()}},
      h('b',{text:String(d)}),h('span',{class:'dots'},es.slice(0,4).map(e=>h('i',{style:'background:'+e.c}))));
    grid.append(c);
  }
  const list=$('agList');list.textContent='';
  list.append(h('h3',{text:fr(agSel,{weekday:'long',day:'numeric',month:'long'}),style:'text-transform:capitalize'}));
  const es=E.filter(e=>sameDay(e.d,agSel)).sort((a,b)=>a.d-b.d);
  if(!es.length)list.append(h('p',{class:'sub',text:'Rien de prévu ce jour-là.'}));
  es.forEach(e=>list.append(h('button',{type:'button',class:'agev',style:'border-left-color:'+e.c,onclick:()=>e.m.status==='synthese'?openMeet(e.m):(openCreate(e.m),go('create'))},
    h('b',{text:e.d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}),
    h('span',{class:'t'},h('strong',{text:e.m.titre||'Réunion'}),h('small',{text:[pName(e.m.projetId),e.m.lieu].filter(Boolean).join(' · ')})),
    h('span',{class:'st',text:e.m.status==='synthese'?'Synthèse':'À venir'}))));
  const up=E.filter(e=>e.d>Date.now()).sort((a,b)=>a.d-b.d).slice(0,5);
  const nx=$('agNext');nx.textContent='';
  if(up.length){nx.append(h('h3',{text:'Prochainement'}));up.forEach(e=>nx.append(h('button',{type:'button',class:'agev',style:'border-left-color:'+e.c,onclick:()=>{agSel=new Date(e.d);agM=new Date(e.d.getFullYear(),e.d.getMonth(),1);renderAgenda()}},
    h('b',{text:fr(e.d,{day:'numeric',month:'short'})}),h('span',{class:'t'},h('strong',{text:e.m.titre||'Réunion'}),h('small',{text:e.d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+' · '+pName(e.m.projetId)})))))}
}
$('agPrev').addEventListener('click',()=>{agM=new Date(agM.getFullYear(),agM.getMonth()-1,1);renderAgenda()});
$('agNextM').addEventListener('click',()=>{agM=new Date(agM.getFullYear(),agM.getMonth()+1,1);renderAgenda()});
$('agToday').addEventListener('click',()=>{const t=new Date();agSel=t;agM=new Date(t.getFullYear(),t.getMonth(),1);renderAgenda()});
$('agNew').addEventListener('click',()=>{editingId=null;go('create')});
$('agSync').addEventListener('click',()=>toast(HUB.demo?'Maquette : la synchronisation Google Agenda / Outlook sera branchée dans l\'appli':'Synchronisation Google Agenda / Outlook : bientôt'));

/* =====================================================================================
   MESSAGES (gratuit jusqu'à 20 groupes ; Messages Pro au-dessus)
   ===================================================================================== */
const CH_MAX=20;let chCur=null;
const chStore=(()=>{try{return JSON.parse(sessionStorage.getItem('hub.chat.'+HUB.org)||'null')}catch(e){return null}})()||{};
const chSave=()=>{try{sessionStorage.setItem('hub.chat.'+HUB.org,JSON.stringify(chStore))}catch(e){}};
const me=()=>((A.prenom||'')+' '+(A.nom||'')).trim()||'Moi';
function seedChat(p){
  if(chStore[p.id])return chStore[p.id];
  const ms=S.meetings.filter(m=>m.projetId===p.id||(isEsp(p)&&inEsp(m,p.id))).sort((a,b)=>new Date(a.date)-new Date(b.date));
  const ppl=[...new Set(ms.flatMap(m=>(m.participants||[]).map(x=>((x.prenom||'')+' '+(x.nom||'')).trim())).filter(n=>n&&n!==me()))];
  const who=i=>ppl.length?ppl[i%ppl.length]:'Emma Guibert';
  const L=[];
  ms.forEach((m,i)=>{
    if(!HUB.demo)return;
    const t=+new Date(m.date);
    if(m.status==='synthese'){
      L.push({id:'s'+m.id,sys:true,mid:m.id,t:t+(m.dur||1800)*1000,txt:'Synthèse de « '+(m.titre||'Réunion')+' »',sub:(m.todo||[]).length+' tâche'+((m.todo||[]).length>1?'s':'')+' · '+(m.synthese||'').slice(0,110)+'…'});
      const td=(m.todo||[]).find(x=>!x.done);
      if(td)L.push({id:'a'+m.id,a:td.responsable||who(i),t:t+(m.dur||1800)*1000+36e5*3,txt:'Je m\'occupe de « '+td.tache.charAt(0).toLowerCase()+td.tache.slice(1)+' » 👍'});
      L.push({id:'b'+m.id,a:me(),t:t+(m.dur||1800)*1000+36e5*4,txt:['Parfait, merci !','Top, on avance bien.','Merci à tous pour la réunion.','Je valide, on garde ce cap.'][i%4]});
    }else{
      L.push({id:'p'+m.id,a:me(),t:t-36e5*30,txt:'Petit rappel : « '+(m.titre||'réunion')+' » le '+fr(m.date,{weekday:'long',day:'numeric',month:'long'})+(m.lieu?' · '+m.lieu:'')+'.'});
      L.push({id:'q'+m.id,a:who(i+1),t:t-36e5*28,txt:'Bien noté, je serai là.'});
    }
  });
  chStore[p.id]=L.filter(x=>x.t<Date.now()).sort((a,b)=>a.t-b.t);return chStore[p.id];
}
function groups(){return S.projects.filter(p=>!/^ecoute/.test(p.id)).sort((a,b)=>{const la=(seedChat(a).slice(-1)[0]||{}).t||0,lb=(seedChat(b).slice(-1)[0]||{}).t||0;return lb-la})}
function chatUnread(){try{return groups().filter(p=>{const l=seedChat(p).slice(-1)[0];return l&&!l.sys&&l.a!==me()&&l.t>Date.now()-3*864e5}).length}catch(e){return 0}}
function renderChat(){
  const pro=unl().includes('msgpro');
  if(chCur&&proj(chCur))return renderThread();
  $('chThread').classList.add('hide');$('chList').classList.remove('hide');
  const gs=groups(),box=$('chGroups');box.textContent='';
  $('chQuota').textContent=pro?'Messages Pro : groupes illimités, fichiers dans le cloud':Math.min(gs.length,CH_MAX)+' / '+CH_MAX+' groupes (gratuit)';
  gs.forEach((p,i)=>{
    const lockd=!pro&&i>=CH_MAX,last=seedChat(p).slice(-1)[0];
    const b=h('button',{type:'button',class:'chg'+(lockd?' locked':''),onclick:()=>lockd?paywall(APPS.find(a=>a.id==='msgpro')):(chCur=p.id,renderChat())},
      h('span',{class:'cav',style:'background:'+deep(p.couleur),text:initials2(p.nom)}),
      h('span',{class:'t'},h('strong',{text:p.parentId?pName(p.id):p.nom}),h('small',{text:lockd?'🔒 Au-delà de 20 groupes : Messages Pro':last?((last.sys?'📝 ':last.a===me()?'Vous : ':last.a.split(' ')[0]+' : ')+last.txt):'Aucun message'})),
      last?h('span',{class:'tm',text:new Date(last.t)>Date.now()-864e5?new Date(last.t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):fr(last.t,{day:'numeric',month:'short'})}):null);
    box.append(b);
  });
}
function renderThread(){
  const p=proj(chCur),L=seedChat(p),pro=unl().includes('msgpro');
  $('chList').classList.add('hide');$('chThread').classList.remove('hide');
  $('chName').textContent=p.parentId?pName(p.id):p.nom;$('chAv').textContent=initials2(p.nom);$('chAv').style.background=deep(p.couleur);
  const f=$('chFeed');f.textContent='';let lastDay='';
  L.forEach(x=>{
    const day=fr(x.t,{weekday:'long',day:'numeric',month:'long'});
    if(day!==lastDay){f.append(h('div',{class:'chday',text:day}));lastDay=day}
    if(x.sys){f.append(h('button',{type:'button',class:'chsys',onclick:()=>{const m=S.meetings.find(y=>y.id===x.mid);if(m)openMeet(m)}},h('strong',{text:'📝 '+x.txt}),h('small',{text:x.sub}),h('span',{text:'Ouvrir la synthèse ›'})));return}
    const mine=x.a===me();
    f.append(h('div',{class:'chb'+(mine?' me':'')},mine?null:h('b',{text:x.a}),h('span',{text:x.txt}),h('i',{text:new Date(x.t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})})));
  });
  setTimeout(()=>{f.scrollTop=f.scrollHeight},0);
}
$('chBack').addEventListener('click',()=>{chCur=null;renderChat()});
$('chForm').addEventListener('submit',e=>{e.preventDefault();const v=$('chIn').value.trim();if(!v||!chCur)return;seedChat(proj(chCur)).push({id:uid(),a:me(),t:Date.now(),txt:v});chSave();$('chIn').value='';renderThread()});
const proGate=(id,what)=>()=>{const a=APPS.find(x=>x.id===id);if(unl().includes(id)){toast(HUB.demo?'Maquette : '+what+' simulé':what+' : bientôt');if(id==='visio'&&HUB.demo)fakeRec('Visio de groupe')}else paywall(a)};
$('chCall').addEventListener('click',proGate('appels','Appel'));
$('chVisio').addEventListener('click',proGate('visio','Visio'));
$('chFile').addEventListener('click',proGate('msgpro','Envoi de fichier'));

/* navigation : rendu des nouvelles applis, et le hub s'ouvre sur l'écran d'applis */
const _go2=go;
go=function(v){_go2(v);if(v==='apps')renderApps();if(v==='agenda')renderAgenda();if(v==='chat')renderChat();document.body.classList.toggle('onApps',v==='apps')};
if(!location.hash)go('apps');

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
  if(!shown)setTimeout(()=>{try{sessionStorage.setItem('cnotif.'+HUB.org,'1')}catch(e){}
    const c=(HUB.key==='lsvb')?{nom:'Marc Trichet',role:'Trichet Loué Energies',min:12,suggest:'l-tle'}:{nom:'Marc Trichet',role:'Trichet Loué Energies',min:12,suggest:'p-tle'};
    callNotif(c)},6000);
}

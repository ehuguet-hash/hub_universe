// Maquette : données de démonstration en mémoire (rien n'est envoyé ni enregistré en ligne)
(function(){
  var q=new URLSearchParams(location.search).get('hub')||'hs';
  var all=window.DEMO_HUBS||{},H=all[q]||all.hs;if(!H)return;
  for(var k in H.ctx)window.HUB[k]=H.ctx[k];
  window.HUB.team=H.data.hubTeam;window.HUB.key=q;
  var D=JSON.parse(JSON.stringify(H.data));
  // les dates de démonstration suivent le jour où l'on ouvre la maquette (décalage en jours entiers)
  var shift=D.gen?Math.round((Date.now()-new Date(D.gen).getTime())/864e5)*864e5:0;
  D.meetings.forEach(function(m){if(m.date)m.date=new Date(new Date(m.date).getTime()+shift).toISOString()});
  var store={projects:{},meetings:{},settings:{account:D.account}};
  D.projects.forEach(function(p){store.projects[p.id]=p});D.meetings.forEach(function(m){store.meetings[m.id]=m});
  // la maquette repart toujours de ses données complètes
  var LK='hub.'+window.HUB.org+'.'+window.HUB.uid;
  try{localStorage.setItem(LK,JSON.stringify({projects:D.projects,meetings:D.meetings}));localStorage.setItem(LK+'.acct',JSON.stringify(D.account))}catch(e){}
  function coll(path){var c=String(path).split('/').filter(Boolean).pop();return{
    get:function(){return Promise.resolve({metadata:{fromCache:false},docs:Object.keys(store[c]).map(function(k){return{id:k,data:function(){return JSON.parse(JSON.stringify(store[c][k]))}}})})},
    doc:function(id){return{get:function(){var v=store[c][id];return Promise.resolve({exists:!!v,metadata:{fromCache:false},data:function(){return v&&JSON.parse(JSON.stringify(v))}})},
      set:function(o){store[c][id]=JSON.parse(JSON.stringify(o));return Promise.resolve()},delete:function(){delete store[c][id];return Promise.resolve()}}}}}
  function sample(){var r={titre:'Réunion de démonstration',motsCles:['démo','organisation'],synthese:"Synthèse de démonstration : dans l'application réelle, Claude rédige ici le compte rendu de ce qui a été dit.",points:['Premier point clé'],decisions:['Une décision prise'],todo:[{tache:'Envoyer le compte rendu',responsable:'Erwan Huguet',echeance:'demain',type:'faire'}]};
    var s=function(){return new Promise(function(ok){setTimeout(function(){ok({text:JSON.stringify(r)})},1200)})};s.json=function(){return new Promise(function(ok){setTimeout(function(){ok(r)},1200)})};return s}
  window.claude={use:function(n){
    if(n==='db')return Promise.resolve({collection:coll});
    if(n==='user')return Promise.resolve({id:function(){return Promise.resolve(window.HUB.uid)}});
    if(n==='sample')return Promise.resolve(sample());
    return Promise.resolve(null);
  }};
})();

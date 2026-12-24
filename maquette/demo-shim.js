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
  var store={projects:{},meetings:{},settings:{account:D.account},contacts:{},calls:{}};
  (D.contacts||[]).forEach(function(c){store.contacts[c.id]=c});
  D.projects.forEach(function(p){store.projects[p.id]=p});D.meetings.forEach(function(m){store.meetings[m.id]=m});
  // la maquette repart toujours de ses données complètes
  var LK='hub.'+window.HUB.org+'.'+window.HUB.uid;
  try{localStorage.setItem(LK,JSON.stringify({projects:D.projects,meetings:D.meetings}));localStorage.setItem(LK+'.acct',JSON.stringify(D.account))}catch(e){}
  function coll(path){var c=String(path).split('/').filter(Boolean).pop();return{
    get:function(){return Promise.resolve({metadata:{fromCache:false},docs:Object.keys(store[c]).map(function(k){return{id:k,data:function(){return JSON.parse(JSON.stringify(store[c][k]))}}})})},
    doc:function(id){return{get:function(){var v=store[c][id];return Promise.resolve({exists:!!v,metadata:{fromCache:false},data:function(){return v&&JSON.parse(JSON.stringify(v))}})},
      set:function(o){store[c][id]=JSON.parse(JSON.stringify(o));return Promise.resolve()},delete:function(){delete store[c][id];return Promise.resolve()}}}}}
  function sample(){var r={titre:'Point match du 24 janvier',motsCles:['billetterie','affiche','partenaires'],synthese:"Point d'étape sur le match du 24 janvier : 1 450 places vendues à un mois. Le tarif famille est lancé cette semaine, l'affiche sera publiée lundi après validation, et Trichet Loué Energies aura un stand dans le hall. L'animation de mi-temps avec l'école de basket est validée.",points:['1 450 places vendues à J-30','Tarif famille cette semaine','Stand TLE dans le hall'],decisions:['Animation de mi-temps avec l\'école de basket'],todo:[{tache:'Lancer le tarif famille',responsable:'Paul Martin',echeance:'vendredi',type:'faire'},{tache:'Préparer et publier l\'affiche',responsable:'Emma Guibert',echeance:'lundi',type:'faire'},{tache:'Valider l\'affiche',responsable:'Erwan Huguet',echeance:'lundi',type:'valider'},{tache:'Réserver l\'emplacement du stand TLE',responsable:'Paul Martin',echeance:'',type:'faire'}]};
    var s=function(){return new Promise(function(ok){setTimeout(function(){ok({text:JSON.stringify(r)})},1200)})};s.json=function(){return new Promise(function(ok){setTimeout(function(){ok(r)},1200)})};return s}
  window.claude={use:function(n){
    if(n==='db')return Promise.resolve({collection:coll});
    if(n==='user')return Promise.resolve({id:function(){return Promise.resolve(window.HUB.uid)}});
    if(n==='sample')return Promise.resolve(sample());
    return Promise.resolve(null);
  }};
})();

# Génère lib/reunionTemplate.ts à partir de reunion/app-reunion.html (l'application de réunion d'origine)
# en la branchant sur Hub Universe : un espace de stockage par hub et par personne, nom du hub, liens de navigation,
# puis ajoute reunion/hub-ext.js (fiche entreprise, réseaux sociaux, rangs, équipes Excel) dans le script principal.
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / "reunion/app-reunion.html").read_text(encoding="utf-8")

def rep(a, b, count=1):
    global s
    assert s.count(a) >= 1, "introuvable : " + a[:70]
    s = s.replace(a, b, count)

# ---------- branchement sur le hub ----------
rep("<title>App Réunion</title>", "<title>Hub Universe</title><link rel=\"manifest\" href=\"/manifest.webmanifest\"><link rel=\"apple-touch-icon\" href=\"/apple-touch-icon.png\"><link rel=\"icon\" href=\"/favicon.ico?v=2\" sizes=\"16x16 32x32 48x48\"><link rel=\"icon\" type=\"image/svg+xml\" href=\"/icon-hub.svg?v=2\" sizes=\"any\"><meta name=\"apple-mobile-web-app-capable\" content=\"yes\"><script>addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__inst=e;try{localStorage.removeItem('hu.inst')}catch(x){}});addEventListener('appinstalled',function(){window.__inst=null;try{localStorage.setItem('hu.inst','1')}catch(x){}})</script><script>try{if(!location.hash){document.documentElement.style.background='#030806';document.documentElement.classList.add('boot-univ')}}catch(e){}</script>")
rep('<h1 id="hName">App Réunion</h1></div><span id="sync"></span></header>',
    '<h1 id="hName">Hub Universe</h1></div><span id="sync"></span><!--HUB_NAV--></header>')
rep("const LK='appreunion.v2';", "const LK='hub.'+HUB.org+'.'+HUB.uid;")
a = s.index("const DEF_ACCT=")
b = s.index("let A=(()=>", a)
s = s[:a] + "const DEF_ACCT={id:'account',prenom:HUB.prenom||'',nom:HUB.nom||'',poste:HUB.poste||'',entreprise:HUB.hub||'',emails:HUB.email?[HUB.email]:[],tels:HUB.tel?[HUB.tel]:[],team:HUB.team||[]};\n" + s[b:]
rep("$('hName').textContent=A.entreprise||'App Réunion';", "$('hName').textContent=HUB.hub||A.entreprise||'Hub Universe';")
rep("<script>", "<!--HUB_BOOT-->\n<script>")

# ---------- Mon compte : fiche entreprise, % de remplissage, réseaux sociaux ----------
PEN = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>'
a = s.index('<section id="v-acct" class="wrap hide">')
b = s.index('<div class="card">\n    <div class="sech"><h3>Mes équipes</h3>', a)
MOI = """<section id="v-acct" class="wrap hide">
  <h2>Mon compte</h2>
  <div class="card">
    <div class="acct-top">
      <div class="acct-id"><span id="aRang" class="rangT hide"></span><button class="logoBox" id="aLogoBox" type="button" aria-label="Modifier le logo et les couleurs" style="border:0;padding:0;cursor:pointer">Pas de logo</button></div>
      <button class="icbtn round big" type="button" id="aTheme" aria-label="Modifier le logo et les couleurs" title="Modifier le logo et les couleurs">PEN</button>
      <div class="pctBox"><div id="aPct"></div><small class="sub">Fiche remplie</small></div>
    </div>
    <h3 style="margin-top:4px">Fiche entreprise</h3>
    <label>Entreprise<input id="aEnt" placeholder="Nom de votre entreprise"></label>
    <div class="two"><label>Prénom<input id="aPre" autocomplete="given-name"></label><label>Nom<input id="aNom" autocomplete="family-name"></label></div>
    <label>Poste<input id="aPoste" placeholder="Ex. Responsable organisation des matchs"></label>
    <label>Adresse postale<input id="aAdr" autocomplete="street-address" placeholder="Ex. 12 rue de l'Arena, 85100 Les Sables-d'Olonne"></label>
    <div class="multi"><span style="font-weight:600">Adresses mail</span><div id="aMails" class="multi"></div><button class="btn sm" type="button" id="aAddMail" style="justify-self:start">+ Ajouter une adresse mail</button></div>
    <div class="multi"><span style="font-weight:600">Téléphones</span><div id="aTels" class="multi"></div><button class="btn sm" type="button" id="aAddTel" style="justify-self:start">+ Ajouter un numéro</button></div>
    <div class="multi"><span style="font-weight:600">Sites internet</span><div id="aSites" class="multi"></div><button class="btn sm" type="button" id="aAddSite" style="justify-self:start">+ Ajouter un site</button></div>
    <div class="multi"><span style="font-weight:600">Réseaux sociaux</span><div id="aSoc" class="row" style="gap:12px"></div><small class="sub" style="font-size:13px">Touchez un logo pour coller le lien de votre page : il passe en couleur une fois enregistré.</small></div>
    <button class="btn solid" type="button" id="aSave" style="justify-self:start">Enregistrer</button>
    <div style="border-top:1px solid var(--line);padding-top:14px;display:grid;gap:6px"><button class="btn" type="button" id="aExport" style="justify-self:start">⬇ Exporter mes données</button><small class="sub" style="font-size:13px">Un fichier de sauvegarde avec toutes vos salles, projets, réunions, actions et contacts.</small></div>
    <a class="btn" href="/deconnexion" style="justify-self:start;color:#b3261e;text-decoration:none">Se déconnecter</a>
  </div>
  """.replace("PEN", PEN)
s = s[:a] + MOI + s[b:]

# ---------- Mes équipes : export / import / modèle, fiche collaborateur ----------
rep('<div class="sech"><h3>Mes équipes</h3><button class="chev"',
    '<div class="sech"><h3>Mes équipes</h3><div class="row" style="gap:6px;flex-wrap:nowrap;margin-left:auto">'
    '<button id="tExp" class="icbtn round" type="button" title="Exporter l\'équipe (Excel)" aria-label="Exporter l\'équipe en fichier Excel"></button>'
    '<button id="tImpBtn" class="icbtn round" type="button" title="Importer un fichier Excel" aria-label="Importer un fichier Excel"></button>'
    '<input type="file" id="tImpFile" accept=".xlsx,.xls,.csv" class="hide">'
    '<button id="tTpl" class="icbtn round" type="button" title="Télécharger le modèle Excel" aria-label="Télécharger le modèle Excel à remplir"></button>'
    '<button class="chev"')
rep('</svg></button></div>\n    <div class="colbody" id="col-team"', '</svg></button></div></div>\n    <div class="colbody" id="col-team"')
rep("<p class=\"sub\" style=\"margin-top:-6px\">Votre carnet d'adresses. Chaque fiche indique les salles de réunion où la personne intervient.</p>",
    "<p class=\"sub\" style=\"margin-top:-6px\">Votre carnet d'adresses. Pour ajouter toute une équipe d'un coup : téléchargez le modèle Excel (dernier bouton), remplissez-le, puis importez-le (bouton du milieu).</p>")
rep('      <div class="two"><label>Prénom<input id="tPre"></label><label>Nom<input id="tNom"></label></div>',
    '      <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><strong>Fiche collaborateur</strong><span id="tFormPct"></span></div>\n'
    "      <p class=\"sub hide\" id=\"tLockNote\" style=\"font-size:13px\">Membre du hub : son nom, son poste et son rang sont gérés par lui-même et par le dirigeant. Vous pouvez compléter ce qu'il n'a pas renseigné.</p>\n"
    '      <div class="two"><label>Prénom<input id="tPre"></label><label>Nom<input id="tNom"></label></div>')
rep('<label>Téléphone <small>(facultatif)</small><input id="tTel" type="tel" inputmode="tel"></label></div>',
    '<label>Téléphone <small>(facultatif)</small><input id="tTel" type="tel" inputmode="tel"></label></div>\n'
    '      <div class="two"><label>Rang <small>(étiquette de recherche)</small><input id="tRang" placeholder="Ex. Manager"></label>'
    '<label>LinkedIn <small>(lien du profil)</small><input id="tLi" type="url" inputmode="url" placeholder="https://www.linkedin.com/in/…"></label></div>')

# ---------- Menu : Mes hubs, membres du hub, déconnexion ----------
rep('<strong>Mon compte</strong><span>Mes coordonnées et mes équipes</span></button>\n  </div>',
    '<strong>Mon compte</strong><span>Ma fiche entreprise et mes équipes</span></button>\n  </div>\n'
    '  <div class="row" style="margin-top:16px;gap:10px"><a class="btn" href="/app" style="text-decoration:none">Mes hubs</a>'
    '<a class="btn" id="mTeamLink" href="/app" style="text-decoration:none">Membres du hub</a>'
    '<a class="btn" href="/deconnexion" style="color:#b3261e;text-decoration:none">Se déconnecter</a></div>')

# ---------- styles ----------
rep("</style>", """header .hubnav{display:flex;gap:14px;font-size:14px;font-weight:600}header .hubnav a{color:inherit;opacity:.75;text-decoration:none}header .hubnav a:hover{opacity:1}#sync{display:none!important}
.acct-top{display:flex;align-items:flex-end;gap:16px}
.acct-id{display:grid;gap:6px;justify-items:center}
.rangT{font-family:"Space Grotesk",sans-serif;font-weight:700;font-size:12px;letter-spacing:.05em;text-transform:uppercase;padding:3px 12px;border-radius:999px;background:var(--c2);color:var(--on2)}
.icbtn.round{border-radius:50%;width:42px;height:42px;color:var(--ink);cursor:pointer}
.icbtn.round:hover{border-color:var(--ink)}
.icbtn.round.big{width:52px;height:52px;background:var(--btn);color:var(--onbtn);border-color:var(--btn);margin-bottom:22px}
.pctBox{display:grid;justify-items:center;gap:2px;margin-left:auto;margin-bottom:6px}.pctBox small{font-size:12px}
.ring2{position:relative;display:inline-grid;place-items:center;flex:none}.ring2 svg{position:absolute;inset:0}.ring2 b{position:relative;font-family:"Space Grotesk",sans-serif}
.soc{border:0;background:none;padding:4px;border-radius:12px;cursor:pointer;line-height:0;transition:transform .15s}.soc:hover{transform:scale(1.08)}
.hx-pop{width:min(440px,100%);display:grid;gap:14px;background:var(--bg)}
.mem .mtools{display:flex;align-items:center;gap:8px}
.rtag{display:inline-block;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--mute);margin-bottom:2px}
.salle{border:2px solid transparent;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:700;color:#fff;cursor:pointer;background:var(--soft)}
span.salle{cursor:default;font-size:12px;padding:3px 10px}
.salle.off{background:var(--bg)!important;text-shadow:none}
input:disabled{opacity:.6;cursor:not-allowed}
</style>""")


# ---------- Mes tâches, projet avec tâches, Mon univers ----------
rep('<section id="v-acts" class="wrap hide">\n  <h2>Mes actions</h2>\n  <p class="sub" id="actSum"></p>',
    '<section id="v-acts" class="wrap hide">\n  <h2>Mes tâches</h2>\n  <div class="prow" id="actRing"></div>\n  <div class="pbars" id="actBars"></div>\n  <p class="sub" id="actSum"></p>')
rep('<strong>Mes actions</strong>', '<strong>Mes tâches</strong>')
rep('  <div class="mlist" id="pList"></div>', '  <div class="mlist" id="pList"></div>\n  <div class="sech2" id="pTaskHead" style="margin-top:22px"></div>\n  <div id="pTasks"></div>')
UNIV = """<section id="v-univ" class="wrap hide">
  <div class="row uhead" style="justify-content:space-between;align-items:center"><h2>Mon univers</h2><button class="btn sm" type="button" id="univPause" aria-label="Mettre en pause l'animation">❚❚ Pause</button></div>
  <p class="sub uhead">Chaque planète est une salle de réunion, ses lunes sont ses projets. Touchez-en une pour ouvrir ses réunions et ses tâches.</p>
  <div class="univ" id="univSky"></div>
  <div class="row" id="univLeg" style="gap:8px"></div>
</section>
"""
rep('<section id="v-acts" class="wrap hide">', UNIV + '<section id="v-acts" class="wrap hide">')
UNIV_TILE = '<button class="tile u" type="button" data-go="univ"><svg class="ti" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-25 12 12)"/><circle cx="19.5" cy="7.5" r="1.4" fill="currentColor"/></svg><strong>Mon univers</strong><span>Vos salles et projets en planètes</span></button>\n    '
rep('<button class="tile b" type="button" data-go="desk">', UNIV_TILE + '<button class="tile b" type="button" data-go="desk">')
rep("</style>", """.prow{display:flex;align-items:center;gap:16px;margin:4px 0 6px}.prow .pinfo{display:grid}.prow strong{font-size:18px}.prow small{color:var(--mute)}
.pbars{display:grid;gap:8px;margin-bottom:10px}
.pbar{display:grid;grid-template-columns:minmax(0,9em) minmax(0,1fr) 3.2em;align-items:center;gap:10px;border:1px solid var(--line);background:var(--bg);border-radius:14px;padding:8px 12px;cursor:pointer;text-align:left}
.pbar[aria-pressed=true]{border-color:var(--ink)}.pbar .nm{font-weight:600;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pbar .tr{height:10px;border-radius:6px;background:var(--soft);overflow:hidden}.pbar .tr span{display:block;height:100%;border-radius:6px;transition:width .5s ease}.pbar b{font-size:13px;text-align:right}
#pTaskHead{display:flex;align-items:center;justify-content:space-between}
.tile.u{background:#0d1f18;color:#eafff3}.tile.u .ti{color:#b8f5d0}.tile.u span{color:#a9c9b9}
.univ{position:relative;width:100%;max-width:760px;margin:10px auto;aspect-ratio:1;border-radius:28px;overflow:hidden;background:radial-gradient(circle at 50% 50%,#14382a 0,#081610 46%,#030806 100%);box-shadow:var(--shadow)}
.univ::before{content:"";position:absolute;inset:0;background-image:radial-gradient(1.2px 1.2px at 12% 18%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 72% 12%,#fff 50%,transparent 51%),radial-gradient(1.4px 1.4px at 85% 64%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 30% 82%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 55% 40%,#fff8 50%,transparent 51%),radial-gradient(1.2px 1.2px at 8% 58%,#fffa 50%,transparent 51%),radial-gradient(1px 1px at 92% 30%,#fff9 50%,transparent 51%),radial-gradient(1px 1px at 44% 92%,#fffa 50%,transparent 51%);opacity:.8}
.univ .core{position:absolute;left:50%;top:50%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;border:0;background:#111;color:#b8f5d0;font:700 24px "Space Grotesk",sans-serif;display:grid;place-items:center;overflow:hidden;box-shadow:0 0 0 5px #b8f5d0,0 0 50px rgba(184,245,208,.5);cursor:pointer;z-index:3}
.univ .core img{width:100%;height:100%;object-fit:contain;background:#fff}
.univ .orb{position:absolute;left:50%;top:50%;width:calc(var(--r)*2);aspect-ratio:1;transform:translate(-50%,-50%) rotate(var(--s));border-radius:50%;border:1px dashed rgba(184,245,208,.18);animation:uorb var(--d) linear infinite}
.univ .arm{position:absolute;left:50%;top:0;width:0;height:0}
.univ .planet{position:absolute;left:0;top:0;transform:translate(-50%,-50%);border:0;background:none;padding:0;cursor:pointer;display:grid;justify-items:center;gap:6px;animation:uorbp var(--d) linear infinite;z-index:2;color:#fff}
.univ .ball{width:var(--z);height:var(--z);border-radius:50%;background:radial-gradient(circle at 32% 30%,#fff9,var(--c) 38%,color-mix(in srgb,var(--c) 55%,#000) 100%);box-shadow:0 0 24px color-mix(in srgb,var(--c) 60%,transparent);transition:transform .2s}
.univ .planet:hover .ball,.univ .planet:focus-visible .ball{transform:scale(1.12)}
.univ .lbl{display:grid;justify-items:center;background:rgba(0,0,0,.55);padding:3px 10px;border-radius:10px;white-space:nowrap}.univ .lbl b{font-size:13px}.univ .lbl small{font-size:11px;color:#cfe}
.univ .moon{position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fffb,var(--c) 45%,color-mix(in srgb,var(--c) 50%,#000));cursor:pointer;box-shadow:0 0 10px color-mix(in srgb,var(--c) 70%,transparent)}
.univ .empty{position:absolute;left:10%;right:10%;bottom:12%;text-align:center;color:#cfe;font-size:15px}
.paused .orb,.paused .planet{animation-play-state:paused}
#univLeg .lg{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);background:var(--bg);border-radius:999px;padding:6px 12px;font-size:13px;font-weight:600;cursor:pointer}#univLeg .dot{width:12px;height:12px;border-radius:50%}
#homeBtns{flex-wrap:wrap}
.cnotif{position:fixed;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(440px,calc(100% - 20px));z-index:60;background:var(--bg);border:1px solid var(--line);border-radius:22px;box-shadow:0 18px 50px rgba(0,0,0,.25);padding:14px 16px;display:grid;gap:10px;animation:cnin .35s ease}
@keyframes cnin{from{opacity:0;transform:translate(-50%,-20px)}}
.cnotif .cn-h{display:flex;gap:12px;align-items:center}.cnotif .cn-h>div{flex:1;display:grid}.cnotif .cn-h small{color:var(--mute);font-size:13px}.cnotif .cn-i{font-size:26px}.cnotif .x{width:40px;flex:none}
.cnotif .cn-q{margin:0;font-weight:600}
.callSheet{gap:10px}
.copt{display:flex;gap:14px;align-items:center;text-align:left;width:100%;padding:14px 16px;border-radius:16px;border:1.5px solid var(--line);background:var(--bg);cursor:pointer;color:var(--ink)}
.copt:hover{border-color:var(--ink)}.copt .ci{font-size:26px;flex:none;width:36px;text-align:center}.copt .ct2{display:grid;gap:2px}.copt strong{font-size:16px}.copt small{color:var(--mute);font-size:13px;line-height:1.35}
.crec{font:700 40px "Space Grotesk",sans-serif;letter-spacing:.02em}
.cdot{width:16px;height:16px;border-radius:50%;background:#e5484d;animation:cdp 1.2s infinite}@keyframes cdp{50%{opacity:.3}}
@keyframes uorb{to{transform:translate(-50%,-50%) rotate(calc(var(--s) + 360deg))}}
@keyframes uorbp{from{transform:translate(-50%,-50%) rotate(calc(-1 * var(--s)))}to{transform:translate(-50%,-50%) rotate(calc(-1 * var(--s) - 360deg))}}
@media (prefers-reduced-motion:reduce){.univ .orb,.univ .planet{animation:none}}
</style>""")


# ---------- Écran d'applis, Agenda, Messages ----------
APPS_HTML = """<section id="v-apps" class="wrap hide">
  <div class="appsTop"><h2>Mes applications</h2><p class="sub" id="appsHub">Toutes vos applications professionnelles, au même endroit.</p></div>
  <div id="appGrid"></div>
  <div class="plans"><span><i style="background:#1f9d63"></i>Gratuit</span><span><i style="background:#2563eb"></i>Starter</span><span><i style="background:#7c3aed"></i>Premium</span></div>
</section>
<section id="v-agenda" class="wrap hide">
  <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:nowrap"><h2>Agenda</h2><button class="btn sm solid" type="button" id="agNew">+ Nouveau</button></div>
  <div class="agbar"><button class="btn sm" type="button" id="agPrev" aria-label="Mois précédent">‹</button><strong id="agTitle" style="text-transform:capitalize;flex:1;text-align:center;font-size:18px"></strong><button class="btn sm" type="button" id="agNextM" aria-label="Mois suivant">›</button><button class="btn sm" type="button" id="agToday">Aujourd'hui</button></div>
  <div class="aglay"><div><div class="aggrid" id="agGrid"></div><button class="btn sm" type="button" id="agSync" style="margin-top:12px">＋ Connecter un agenda (Google, Outlook, iCloud…)</button></div><div><div id="agList" class="aglist"></div><div id="agNext" class="aglist" style="margin-top:18px"></div></div></div>
</section>
<section id="v-calls" class="wrap hide">
  <h2>Appels pro</h2><p class="sub">Le journal de vos appels pro. Classez chaque appel dans une salle ou un projet.</p>
  <div class="cttabs" id="clTabs"><button type="button" data-t="tri">À classer <span class="nb" id="clNb"></span></button><button type="button" data-t="ok">Classés</button><button type="button" data-t="tous">Tous</button></div>
  <div id="clBody"></div>
  <p class="clinfo">ℹ️ Android : l'appli lit votre journal d'appels. iPhone : Apple ne le permet à aucune appli, vos appels pro passent par votre numéro pro Hub.</p>
</section>
<section id="v-contacts" class="wrap hide">
  <div class="row" style="justify-content:space-between;align-items:center"><h2>Contacts</h2></div>
  <p class="sub" id="ctStats"></p>
  <div class="cttabs" id="ctTabs" role="group" aria-label="Vue"><button type="button" data-t="crm">Classés</button><button type="button" data-t="tri">À trier <b id="ctTriN" class="nb"></b></button><button type="button" data-t="tous">Tous</button></div>
  <div id="ctBody"></div>
</section>
<section id="v-chat" class="wrap hide">
  <div id="chList"><div class="row" style="justify-content:space-between;align-items:center"><h2>Messages</h2></div><p class="sub" id="chQuota"></p><div id="chGroups" class="chgs"></div></div>
  <div id="chThread" class="hide">
    <div class="chhead"><button class="x" type="button" id="chBack" aria-label="Retour aux discussions">‹</button><span class="cav" id="chAv"></span><strong id="chName" style="flex:1"></strong>
      <button class="icbtn round" type="button" id="chCall" aria-label="Appeler le groupe" title="Appel (Premium)">📞</button><button class="icbtn round" type="button" id="chVisio" aria-label="Lancer une visio" title="Visio (Starter)">🎥</button></div>
    <div class="chfeed" id="chFeed"></div>
    <form class="chform" id="chForm"><button class="icbtn round" type="button" id="chFile" aria-label="Joindre un fichier" title="Fichiers (Messages Pro)">📎</button><input id="chIn" placeholder="Votre message" autocomplete="off"><button class="btn solid" type="submit">Envoyer</button></form>
  </div>
</section>
"""
rep('<section id="v-univ" class="wrap hide">', APPS_HTML + '<section id="v-univ" class="wrap hide">')
rep('<div class="tiles">', '<div class="tiles"><button class="tile u" type="button" data-go="apps"><svg class="ti" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="5" r="2"/><circle cx="12" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="19" cy="19" r="2"/></svg><strong>Mes applications</strong><span>Toutes les applis du hub</span></button>')
rep("#homeBtns{flex-wrap:wrap}", """#homeBtns{flex-wrap:wrap}
.appsBtn{border:0;background:var(--soft);color:var(--ink);width:38px;height:38px;border-radius:12px;display:grid;place-items:center;cursor:pointer;flex:none}
#v-apps{max-width:980px}.appsTop{display:grid;gap:2px}
.apph{margin:22px 0 10px;font-size:15px;color:var(--mute);font-weight:600}
.appw{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:18px 10px}
@media(min-width:700px){.appw{grid-template-columns:repeat(auto-fill,minmax(104px,1fr))}}
.appi{border:0;background:none;padding:4px;display:grid;justify-items:center;gap:6px;cursor:pointer;color:var(--ink)}
.appi .ico{position:relative;width:64px;height:64px;border-radius:18px;display:grid;place-items:center;box-shadow:0 6px 16px rgba(0,0,0,.18);transition:transform .15s}
@media(min-width:700px){.appi .ico{width:76px;height:76px;border-radius:21px}}
.appi:hover .ico{transform:translateY(-3px)}.appi:active .ico{transform:scale(.94)}
.appi .nm{font-size:13px;font-weight:600;text-align:center;line-height:1.15}
.appi .pl{font-size:11px;font-weight:700;margin-top:-4px}
.appi.locked .ico{filter:saturate(.35) brightness(.92)}
.appi .lock{position:absolute;right:-6px;bottom:-6px;width:26px;height:26px;border-radius:50%;background:var(--bg);display:grid;place-items:center;font-size:13px;box-shadow:0 2px 6px rgba(0,0,0,.2)}
.appi .bdg{position:absolute;right:-6px;top:-6px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#e5484d;color:#fff;font-size:12px;font-weight:700;display:grid;place-items:center}
.ico{display:grid;place-items:center;border-radius:16px}
.price{display:grid;gap:2px;padding:12px 14px;border-radius:14px;background:var(--soft)}.price span{color:var(--mute);font-size:14px}
.plans{display:flex;gap:16px;flex-wrap:wrap;margin-top:24px;font-size:13px;color:var(--mute)}.plans i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}
.agbar{display:flex;gap:8px;align-items:center;margin:6px 0 12px}
.aglay{display:grid;gap:20px}@media(min-width:860px){.aglay{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)}#v-agenda{max-width:1100px}}
.aggrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.agd{font-size:12px;color:var(--mute);text-align:center;padding:4px 0;text-transform:capitalize}
.agc{border:1px solid var(--line);background:var(--bg);border-radius:12px;min-height:54px;padding:6px 4px;display:grid;align-content:space-between;justify-items:center;cursor:pointer;color:var(--ink)}
@media(min-width:700px){.agc{min-height:76px}}
.agc b{font-size:14px}.agc.today b{background:#e5484d;color:#fff;border-radius:999px;padding:1px 7px}
.agc.sel{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.agc .dots{display:flex;gap:3px;flex-wrap:wrap;justify-content:center}.agc .dots i{width:7px;height:7px;border-radius:50%}
.aglist{display:grid;gap:8px}.aglist h3{margin:0 0 4px}
.agev{display:flex;gap:12px;align-items:center;text-align:left;border:1px solid var(--line);border-left:5px solid;background:var(--bg);border-radius:12px;padding:10px 12px;cursor:pointer;color:var(--ink)}
.agev b{flex:none;font-size:14px;min-width:48px}.agev .t{flex:1;display:grid}.agev small{color:var(--mute);font-size:13px}.agev .st{font-size:12px;font-weight:700;color:var(--mute)}
.chgs{display:grid;gap:2px;margin-top:8px}
.chg{display:flex;gap:12px;align-items:center;text-align:left;border:0;border-bottom:1px solid var(--line);background:none;padding:12px 4px;cursor:pointer;color:var(--ink)}
.chg .t{flex:1;display:grid;min-width:0}.chg small{color:var(--mute);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chg .tm{font-size:12px;color:var(--mute);flex:none}
.chg.locked{opacity:.55}
.cav{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:700;font-family:"Space Grotesk",sans-serif}
.chhead{display:flex;gap:10px;align-items:center;padding-bottom:10px;border-bottom:1px solid var(--line)}.chhead .x{width:40px;flex:none}
.chfeed{height:min(62vh,640px);overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:14px 2px;background:var(--soft);border-radius:16px;margin:10px 0;padding:14px}
.chday{align-self:center;font-size:12px;color:var(--mute);background:var(--bg);padding:3px 12px;border-radius:999px;text-transform:capitalize}
.chb{max-width:78%;align-self:flex-start;background:var(--bg);border-radius:16px 16px 16px 4px;padding:8px 12px;display:grid;gap:2px;box-shadow:0 1px 2px rgba(0,0,0,.06)}
.chb.me{align-self:flex-end;background:#d9fdd3;color:#111;border-radius:16px 16px 4px 16px}
.chb b{font-size:12px;color:#0a7a4b}.chb i{font-size:11px;color:#6b726e;justify-self:end;font-style:normal}
.chsys{align-self:center;max-width:92%;border:1px dashed var(--line);background:var(--bg);border-radius:14px;padding:10px 14px;display:grid;gap:3px;text-align:left;cursor:pointer;color:var(--ink)}
.chsys small{color:var(--mute);font-size:13px}.chsys span{font-size:13px;font-weight:700;color:#0a7a4b}
.chform{display:flex;gap:8px;align-items:center}.chform input{flex:1}
.cttabs{display:flex;gap:6px;margin:6px 0 14px}.cttabs button{border:1px solid var(--line);background:var(--bg);border-radius:999px;padding:8px 16px;font-size:14px;font-weight:700;cursor:pointer;color:var(--ink)}
#ctTabs button[aria-pressed=true]{background:var(--btn);color:var(--onbtn);border-color:var(--btn)}
.ctfil{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:8px;scrollbar-width:thin}.ctfil .chipf{flex:none;white-space:nowrap}
.crmh .srcb{justify-self:start;margin-top:4px}
.ctfbox{gap:8px;padding:12px 16px}.ctfbox h3{margin:0;font-size:16px}.cttabs.sm{margin:0}.cttabs.sm button{padding:5px 12px;font-size:13px}.cttabs.sm button[aria-pressed=true]{background:var(--btn);color:var(--onbtn);border-color:var(--btn)}
.ctsoc{display:flex;gap:6px;margin-top:4px}.ctsoc a{line-height:0}.ctsoc svg{width:22px;height:22px}.ctweb{font-size:18px;line-height:1!important;text-decoration:none}
.hx-pop a.btn,a.btn{text-decoration:none}
.amenu{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.35);display:flex;align-items:flex-end;justify-content:center;animation:amf .18s ease}
@keyframes amf{from{opacity:0}}
.asheet{width:min(520px,100%);background:var(--bg);border-radius:26px 26px 0 0;padding:16px 16px calc(20px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px rgba(0,0,0,.25);animation:ams .22s ease}
@keyframes ams{from{transform:translateY(40px)}}
.ahead{display:flex;align-items:center;gap:12px;margin-bottom:14px}.ahead strong{flex:1;font:700 18px "Space Grotesk",sans-serif}.ahead .x{width:40px;flex:none}
.agrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.aq{aspect-ratio:1;max-height:112px;border:1px solid var(--line);background:var(--soft);border-radius:18px;display:grid;place-items:center;align-content:center;gap:6px;padding:8px;cursor:pointer;color:var(--ink);text-align:center}
.aq span{font-size:12.5px;font-weight:700;line-height:1.15}.aq:hover{border-color:var(--ink)}.aq:active{transform:scale(.96)}
.aq.acc{background:var(--btn);color:var(--onbtn);border-color:var(--btn)}
@media(min-width:700px){.agrid{grid-template-columns:repeat(4,minmax(0,1fr))}.asheet{border-radius:26px;margin-bottom:110px}}
.tuto{margin:0;padding-left:20px;display:grid;gap:8px}.tuto li{line-height:1.45}#ctTabs .nb{background:#e5484d;color:#fff;border-radius:9px;padding:0 6px;font-size:12px;margin-left:4px}#ctTabs .nb:empty{display:none}
.crm{gap:4px}.crmh{display:flex;gap:12px;align-items:center;padding-bottom:6px}.crmh .t{flex:1;display:grid}.crmh small{color:var(--mute);font-size:13px}
.srcb{font-size:11px;font-weight:700;color:#0a7a4b;background:#dcfce7;border-radius:999px;padding:3px 8px;white-space:nowrap}
.ctr{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 0;border-top:1px solid var(--line)}.ctr .t{display:grid;min-width:0}.ctr small{color:var(--mute);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.stb{justify-self:start;font-size:11px;font-weight:700;border-radius:6px;padding:1px 6px;margin-bottom:2px;background:var(--soft);color:var(--mute)}.stb.s-trouve,.stb.s-pro{background:#dcfce7;color:#0a7a4b}.stb.s-probable{background:#fef3c7;color:#92400e}.stb.s-introuvable{background:#fee2e2;color:#991b1b}
.chipf{border:1px solid var(--line);background:var(--bg);border-radius:999px;padding:6px 12px;font-size:13px;font-weight:600;cursor:pointer;color:var(--ink)}.chipf[aria-pressed=true]{background:var(--btn);color:var(--onbtn);border-color:var(--btn)}
.spin svg{animation:spn 1s linear infinite}@keyframes spn{to{transform:rotate(360deg)}}
.swipe{position:relative;max-width:380px;margin:0 auto;background:var(--bg);border:1px solid var(--line);border-radius:26px;box-shadow:0 18px 40px rgba(0,0,0,.14);padding:26px 20px;display:grid;justify-items:center;gap:6px;text-align:center;touch-action:pan-y;user-select:none;cursor:grab;transition:transform .2s,opacity .2s}
.swipe h3{margin:6px 0 0;font-size:22px}.swipe .why{margin:6px 0 0;font-weight:600}
.swipe .lab{position:absolute;top:18px;font:800 20px "Space Grotesk",sans-serif;padding:4px 10px;border:3px solid;border-radius:10px;opacity:0;transition:opacity .15s}.swipe .lab.l{left:16px;color:#e5484d;transform:rotate(-12deg)}.swipe .lab.r{right:16px;color:#1f9d63;transform:rotate(12deg)}
.swipe.r .lab.r,.swipe.l .lab.l{opacity:1}.swipe.goR{transform:translateX(140%) rotate(20deg)!important;opacity:0}.swipe.goL{transform:translateX(-140%) rotate(-20deg)!important;opacity:0}.swipe.goU{transform:translateY(-120%)!important;opacity:0}
.cav.big{width:84px;height:84px;font-size:28px}
.cands{display:grid;gap:8px;width:100%;margin-top:8px}.cand{display:grid;gap:2px;text-align:left;border:1.5px solid var(--line);background:var(--bg);border-radius:14px;padding:10px 12px;cursor:pointer;color:var(--ink)}.cand[aria-pressed=true]{border-color:#1f9d63;box-shadow:inset 0 0 0 1px #1f9d63}.cand small{color:var(--mute);font-size:12px}.cand em{font-size:12px;color:#92400e;font-style:normal}
.swbtns{display:flex;justify-content:center;gap:16px;margin-top:18px} .swbtns .sw{width:62px;height:62px;border-radius:50%;border:1px solid var(--line);background:var(--bg);font-size:24px;cursor:pointer;display:grid;place-items:center;box-shadow:0 6px 16px rgba(0,0,0,.1);color:var(--ink)} .swbtns .sw.no{color:#e5484d} .swbtns .sw.yes{color:#1f9d63} .swbtns .sw.later{color:#2563eb} .swbtns .sw.ref{width:50px;height:50px;align-self:center}""",1)

rep("</style>", """
/* ===== Passe UX/UI : rythme, lisibilité, cibles tactiles ===== */
body{line-height:1.5;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;padding-bottom:calc(128px + env(safe-area-inset-bottom))}
:focus-visible{outline:2.5px solid var(--c3);outline-offset:2px}
.wrap{padding:12px 20px 32px}
.wrap>h2:first-child,.wrap>.row:first-child h2,.appsTop h2{font-size:30px;line-height:1.15;margin:8px 0 4px}
.sub{font-size:15px;line-height:1.45}
h3.sec{font-size:19px;margin:30px 0 12px}
.btn{min-height:46px;font-size:15px}.btn.sm{min-height:40px;padding:8px 14px;font-size:14px}
.row{gap:10px}
.chip{font-size:13px;padding:4px 11px}
.srcb,.stb{font-size:12px}
.card{padding:18px}
.mlist{display:grid;gap:12px}
/* Mes applications */
.appsTop{margin-bottom:18px}
.appi span,.appi .nm{font-size:13px;font-weight:600;line-height:1.2}
/* Réunions : boutons d'action bien espacés */
#homeBtns{gap:12px!important}
/* Mon desk */
.tiles{gap:14px}
@media(max-width:560px){
  .wrap{padding:10px 16px 28px}
  .wrap>h2:first-child,.wrap>.row:first-child h2,.appsTop h2{font-size:27px}
  .tiles{gap:12px}
  .ptile{padding:18px 14px 14px;min-height:0}
  .ptile .top{font-size:15.5px;line-height:1.2;align-items:flex-start}
  .ptile .top>span:nth-child(2){display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:normal}
  .ptile .top>span:nth-child(3){position:absolute;top:9px;right:10px;font-size:13px!important;margin:0!important}
  .ptile .n{font-size:30px}
  .ptile .s{font-size:13px;line-height:1.35}
}
/* Mes tâches : anneau net + filtres alignés */
.prow{padding:16px;gap:16px}
.prow>.ring2{flex:none!important}
.prow .pinfo{flex:1}
.prow .ring2 b{font-size:13px!important;font-weight:700}
.fbar{gap:10px;margin:18px 0}
.fbar select{flex:1 1 160px;min-height:44px;border-radius:12px}
.fbar .seg button{min-height:38px;padding:6px 14px}
/* Onglets / filtres contacts */
.cttabs{gap:8px}.cttabs button{min-height:40px;padding:8px 16px}
.chipf{min-height:36px;padding:7px 14px;font-size:14px}
.ctr{padding:12px 0;gap:12px}
/* Agenda */
.agbar{gap:10px;margin:12px 0}
/* Popups : respiration et lecture */
.dlg>*{line-height:1.5}
.hx-pop .btn+.btn{margin-left:0}
/* Menu des applis : carrés lisibles */
.aq span{font-size:13px}
</style>""")

rep("</style>", """
/* Appels pro */
#clTabs .nb{background:#e5484d;color:#fff;border-radius:9px;padding:0 6px;font-size:12px;margin-left:4px}#clTabs .nb:empty{display:none}
#clTabs button[aria-pressed=true]{background:var(--btn);color:var(--onbtn);border-color:var(--btn)}
.cllist{padding:6px 16px}
.clrow{display:flex;align-items:center;gap:12px;width:100%;padding:13px 0;border:0;border-top:1px solid var(--line);background:none;color:var(--ink);text-align:left;cursor:pointer}
.clrow:first-child{border-top:0}.clrow .t{flex:1;display:grid;min-width:0}.clrow .t strong{font-size:16px}.clrow .t small{color:var(--mute);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cldir{width:38px;height:38px;flex:none;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:18px}.cldir.big{width:48px;height:48px;font-size:22px}
.cltags{display:flex;gap:4px;flex:none;max-width:42%;flex-wrap:wrap;justify-content:flex-end}.cltag{color:#fff;font-size:12px;font-weight:700;border-radius:999px;padding:3px 9px;white-space:nowrap;max-width:120px;overflow:hidden;text-overflow:ellipsis}.cltag.more{background:var(--soft);color:var(--mute)}
.clst{flex:none;font-size:12px;font-weight:700;border-radius:999px;padding:4px 10px;background:#fff4d6;color:#8a5a00}.clst.miss{background:#fde2e2;color:#b42318}
.clpick{display:grid;gap:8px}.clpl{font-size:12px;font-weight:700;color:var(--mute);text-transform:uppercase;letter-spacing:.04em;margin-top:2px}.clmeta a.btn{color:var(--ink)}
.clinfo{font-size:13px;color:var(--mute);margin:16px 2px 0;line-height:1.45}
.clpop{display:grid;gap:12px}.clmeta{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.clmeta .t{flex:1;display:grid;min-width:160px}.clmeta small{color:var(--mute);font-size:13px}
.clsyn{position:relative;border:1px solid var(--line);border-radius:16px;padding:14px;display:grid;gap:8px;overflow:hidden}
.clsh{display:flex;justify-content:space-between;align-items:center}.clsh .plan{font-size:12px;font-weight:800;color:#7c3aed;background:#f1e8ff;border-radius:999px;padding:3px 9px}
.clsyn .blur{filter:blur(5px);user-select:none;pointer-events:none;opacity:.8}.clsyn .blur p{margin:0 0 6px;font-size:14px}
.clsyn .veil{position:absolute;inset:44px 0 0;display:grid;place-items:center;align-content:center;gap:8px;text-align:center;padding:10px;background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--bg) 70%,transparent) 40%)}
.clsyn .veil span{font-size:22px}
.cn-f{display:block;color:var(--mute);font-size:12.5px;margin-top:8px}
/* Bouton menu mini : grossit à l'approche du pouce / de la souris */
#fab{width:48px!important;height:48px!important;bottom:calc(16px + env(safe-area-inset-bottom));transition:width .22s cubic-bezier(.3,1.4,.5,1),height .22s cubic-bezier(.3,1.4,.5,1),box-shadow .22s,opacity .2s;opacity:.92;box-shadow:0 0 0 3px var(--bg),0 0 0 4.5px var(--c1),0 6px 16px rgba(0,0,0,.25)}
#fab svg{width:20px;height:20px;transition:width .22s,height .22s}
body.fabnear #fab{width:68px!important;height:68px!important;opacity:1;box-shadow:0 0 0 5px var(--bg),0 0 0 7px var(--c1),0 12px 30px rgba(0,0,0,.3)}
body.fabnear #fab svg{width:27px;height:27px}
body{padding-bottom:calc(96px + env(safe-area-inset-bottom))}
#chThread{padding-bottom:20px}.chfeed{height:min(calc(100dvh - 330px),640px)}
</style>""")
rep("</style>", """
/* ===== Évolution : accueil Univers plein écran, en-tête épuré, menu demi-lune ===== */
header{justify-content:center!important}
header .hubnav,.appsBtn{display:none!important}
header>.row{justify-content:center}
#hName{text-align:center}
/* bouton menu : demi-lune qui dépasse du bas de l'écran */
#fab{width:80px!important;height:80px!important;bottom:calc(-40px + env(safe-area-inset-bottom))!important;opacity:1;transition:bottom .25s cubic-bezier(.3,1.35,.5,1),box-shadow .25s;box-shadow:0 0 0 4px var(--bg),0 0 0 6px var(--c1),0 -4px 18px rgba(0,0,0,.22)}
#fab svg{width:22px!important;height:22px!important;transform:translateY(-18px);transition:transform .25s}
body.fabnear #fab{bottom:calc(12px + env(safe-area-inset-bottom))!important}
body.fabnear #fab svg{transform:none;width:26px!important;height:26px!important}
body{padding-bottom:calc(64px + env(safe-area-inset-bottom))}
#toast{bottom:64px}
/* menu : applis + menu de l'appli + mes hubs */
.asheet{padding:14px 16px calc(14px + env(safe-area-inset-bottom))}
.mtop{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.mtop .x{width:40px;height:40px}
.mlab{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
.mapps{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px 4px;padding-bottom:14px;border-bottom:1px solid var(--line);margin-bottom:12px}
.mapp{border:0;background:none;padding:2px 0;display:grid;justify-items:center;gap:5px;cursor:pointer;color:var(--ink);min-width:0}
.mapp .ico{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;box-shadow:0 4px 10px rgba(0,0,0,.16);transition:transform .15s}
.mapp .ico svg{width:23px;height:23px}
.mapp.more .ico{background:var(--soft);color:var(--ink);box-shadow:none;border:1px solid var(--line)}
.mapp .nm{font-size:11.5px;font-weight:600;line-height:1.15;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mapp.cur .ico{box-shadow:0 0 0 2.5px var(--bg),0 0 0 4.5px var(--ink)}
.mapp:active .ico{transform:scale(.92)}
.ahead{margin-bottom:10px}.ahead .ico{color:#fff;width:32px;height:32px;border-radius:10px;display:grid;place-items:center;flex:none}.ahead .ico svg{width:18px;height:18px}.ahead strong{font-size:17px}
.agrid{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:8px}
.aq{aspect-ratio:auto;min-height:76px;max-height:none;border-radius:16px;padding:10px 4px;gap:5px}
.aq svg{width:22px;height:22px}.aq span{font-size:12px!important;line-height:1.15}
.mhubs{display:block;text-align:center;margin:14px auto 0;padding:8px 16px;font-size:14px;font-weight:600;color:var(--ink);opacity:.75;text-decoration:none}.mhubs:hover{opacity:1}
@media(max-width:360px){.mapps{grid-template-columns:repeat(5,minmax(0,1fr))}}
@media(min-width:700px){.asheet{width:min(560px,100%);margin-bottom:24px!important}}
/* Mon univers en plein écran */
body.onUniv{background:#030806}
body.onUniv header{background:linear-gradient(180deg,rgba(3,8,6,.85),rgba(3,8,6,0))!important;border-bottom:0!important;color:#fff;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
body.onUniv #v-univ{max-width:none;padding:0}
body.onUniv #v-univ .uhead,body.onUniv #univLeg{display:none!important}
body.onUniv .univ{position:fixed;inset:0;max-width:none;margin:0;aspect-ratio:auto;border-radius:0;box-shadow:none;--u:calc(min(100vw,100dvh - 120px)/100)}
body.onUniv #fab{box-shadow:0 0 0 4px #030806,0 0 0 6px var(--c1),0 0 30px rgba(184,245,208,.25)}
body.onUniv #toast{bottom:70px}
.univ{background:radial-gradient(ellipse 60% 45% at 22% 18%,rgba(124,58,237,.18),transparent 70%),radial-gradient(ellipse 55% 40% at 80% 85%,rgba(6,182,212,.14),transparent 70%),radial-gradient(circle at 50% 50%,#10281e 0,#06110c 42%,#020504 100%)}
.univ::after{content:"";position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(1px 1px at 20% 30%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 64% 22%,#fff 50%,transparent 51%),radial-gradient(1.3px 1.3px at 78% 46%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 36% 66%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 88% 88%,#fff 50%,transparent 51%),radial-gradient(1.2px 1.2px at 6% 90%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 50% 8%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 14% 6%,#fff 50%,transparent 51%);animation:twk 5s ease-in-out infinite alternate}
@keyframes twk{from{opacity:.25}to{opacity:.9}}
.univ .orb{animation:none!important;transform:translate(-50%,-50%)!important;aspect-ratio:auto!important;border:1px solid rgba(184,245,208,.08)!important;border-radius:50%}
.univ .planet{left:50%!important;top:50%!important;animation:none!important;will-change:transform}
.univ .moon{z-index:1}.univ .lbl{position:relative;z-index:3}.univ .ball{z-index:2}
.univ .core{background:radial-gradient(circle at 35% 30%,#2a2a2a,#050505 70%);box-shadow:0 0 0 3px #b8f5d0,0 0 0 9px rgba(184,245,208,.12),0 0 60px rgba(184,245,208,.35),inset -6px -8px 16px rgba(0,0,0,.7)}
.univ .ball{position:relative;background:
  radial-gradient(circle at 30% 26%,rgba(255,255,255,.75) 0,rgba(255,255,255,.18) 14%,transparent 30%),
  repeating-linear-gradient(-18deg,transparent 0 5px,rgba(0,0,0,.07) 5px 8px,transparent 8px 13px),
  radial-gradient(circle at 38% 34%,color-mix(in srgb,var(--c) 85%,#fff) 0,var(--c) 32%,color-mix(in srgb,var(--c) 55%,#000) 72%,color-mix(in srgb,var(--c) 18%,#000) 100%);
  box-shadow:inset -7px -9px 16px rgba(0,0,0,.55),inset 4px 4px 8px rgba(255,255,255,.18),0 0 0 1px rgba(255,255,255,.06),0 0 16px color-mix(in srgb,var(--c) 28%,transparent),6px 10px 22px rgba(0,0,0,.55)}
.univ .pring{position:absolute;left:50%;top:50%;width:185%;height:52%;transform:translate(-50%,-50%) rotate(-16deg);border-radius:50%;border:3px solid color-mix(in srgb,var(--c) 45%,#fff);opacity:.55;box-shadow:0 0 0 2px rgba(0,0,0,.25);pointer-events:none;-webkit-mask:linear-gradient(180deg,#000 47%,transparent 47%,transparent 62%,#000 62%);mask:linear-gradient(180deg,#000 47%,transparent 47%,transparent 62%,#000 62%)}
.univ .moon{width:13px;height:13px;margin:-6.5px 0 0 -6.5px;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.8),transparent 35%),radial-gradient(circle at 40% 38%,var(--c),color-mix(in srgb,var(--c) 30%,#000) 100%);box-shadow:inset -2px -3px 4px rgba(0,0,0,.5),0 0 6px color-mix(in srgb,var(--c) 40%,transparent)}
.univ .lbl{background:rgba(6,16,12,.6);border:1px solid rgba(255,255,255,.08);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);padding:3px 9px;border-radius:9px}
.univ .lbl b{font-size:12.5px;font-weight:700;letter-spacing:.01em}.univ .lbl small{font-size:11px;color:#b9d9cb}
</style>""")
rep("</style>", """
/* Notification d'appel : actions bien séparées des choix */
.cn-act{display:grid;grid-template-columns:1fr 1fr;gap:10px;border-top:1px solid var(--line);margin:4px -16px 0;padding:12px 16px 0}
.cn-act .btn{min-height:48px;font-size:15px;width:100%;padding:8px 10px}
.cn-act .btn.solid{background:var(--btn);color:var(--onbtn);border-color:var(--btn)}
.cnotif .row .salle{min-height:34px}
.hx-pop>.row:last-child{border-top:1px solid var(--line);padding-top:14px;margin-top:4px}
/* Mes tâches : bandeau compact, rectangles de salles, courbe */
#actRing.prow{display:grid;padding:0;background:none;gap:10px}#actRing span{flex:none;font-size:inherit;font-weight:inherit}#actRing .ptrack span{font-size:0}
.pbig{display:grid;gap:8px;padding:14px 16px;border-radius:18px;background:var(--soft)}
.pbh{display:flex;align-items:center;justify-content:space-between;gap:10px}.pbh strong{font-size:17px}
.pbh .pct{flex:none!important;color:#fff;font:700 14px "Space Grotesk",sans-serif;border-radius:999px;padding:3px 10px;text-shadow:0 1px 1px rgba(0,0,0,.2)}
.ptrack{height:12px;border-radius:8px;background:color-mix(in srgb,var(--ink) 8%,transparent);overflow:hidden}.ptrack span{display:block;height:100%;border-radius:8px;transition:width .5s ease}
.pbf{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.pbf small{color:var(--mute);font-size:13px}
.curveBtn{border:1px solid var(--line);background:var(--bg);border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;color:var(--ink);min-height:34px}
.pbars{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px!important;margin:12px 0 6px!important}
@media(min-width:560px){.pbars{grid-template-columns:repeat(auto-fill,minmax(118px,1fr))}}
.pbx{display:grid;gap:3px;align-content:space-between;min-height:74px;padding:8px 8px 7px;border-radius:14px;border:1.5px solid color-mix(in srgb,var(--sc) 55%,transparent);background:color-mix(in srgb,var(--sc) 22%,var(--bg));cursor:pointer;text-align:left;color:var(--ink)}
.pbx[aria-pressed=true]{border-color:var(--ink);box-shadow:0 0 0 2px var(--ink) inset}
.pbx .nm{font-size:11.5px;font-weight:700;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pbx b{font:700 18px "Space Grotesk",sans-serif;line-height:1}
.pbx .tr{height:4px;border-radius:3px;background:rgba(0,0,0,.1);overflow:hidden}.pbx .tr span{display:block;height:100%}
.curve{display:grid;gap:10px;padding:14px}
.curve .ch{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.curve .ch strong{font-size:15px}
.cseg{display:inline-flex;border:1px solid var(--line);border-radius:999px;padding:2px}.cseg button{border:0;background:none;border-radius:999px;padding:5px 10px;font-size:12.5px;font-weight:700;cursor:pointer;color:var(--ink);min-height:32px}.cseg button[aria-pressed=true]{background:var(--btn);color:var(--onbtn)}
.ckpi{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.ckpi div{display:grid;justify-items:center;padding:6px;border-radius:12px;background:var(--soft)}.ckpi b{font:700 18px "Space Grotesk",sans-serif}.ckpi small{font-size:12px;color:var(--mute)}
.csvg{width:100%;height:auto;color:var(--ink)}
/* Bouton menu : un vrai demi-rond posé sur le bas de l'écran */
#fab{width:104px!important;height:calc(52px + env(safe-area-inset-bottom))!important;bottom:0!important;border-radius:52px 52px 0 0!important;padding-bottom:env(safe-area-inset-bottom);place-items:center;transition:width .22s cubic-bezier(.3,1.4,.5,1),height .22s cubic-bezier(.3,1.4,.5,1),border-radius .22s!important;box-shadow:0 0 0 3px var(--bg),0 0 0 5px var(--c1),0 -6px 20px rgba(0,0,0,.18)!important}
#fab svg{transform:translateY(5px)!important;width:22px!important;height:22px!important}
body.fabnear #fab{width:124px!important;height:calc(62px + env(safe-area-inset-bottom))!important;border-radius:62px 62px 0 0!important;bottom:0!important}
body.fabnear #fab svg{transform:translateY(5px)!important;width:25px!important;height:25px!important}
body.onUniv #fab{box-shadow:0 0 0 3px #030806,0 0 0 5px var(--c1),0 0 30px rgba(184,245,208,.25)!important}
/* Appui long sur une appli */
.appi,.mapp{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.appi.pressing .ico,.mapp.pressing .ico{transform:scale(.9);transition:transform .5s}
.mapp.pin .ico::after,.apph+.appw .appi .pinb{content:""}
.mapp.pin .ico{position:relative}.mapp.pin .ico::after{content:"📌";position:absolute;top:-6px;right:-6px;font-size:12px}
.appact{position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.4);display:grid;place-items:end center;padding:12px;animation:amf .15s ease}
.aabox{width:min(420px,100%);background:var(--bg);border-radius:24px;padding:16px;display:grid;gap:8px;box-shadow:0 20px 50px rgba(0,0,0,.3);margin-bottom:env(safe-area-inset-bottom)}
@media(min-width:640px){.appact{place-items:center}}
.aah{display:flex;gap:12px;align-items:center;padding-bottom:10px;border-bottom:1px solid var(--line)}.aah .ico{width:52px;height:52px;border-radius:15px;display:grid;place-items:center;flex:none}.aah div{display:grid;min-width:0}.aah strong{font-size:17px}.aah small{color:var(--mute);font-size:13px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.aa{min-height:48px;border-radius:14px;border:0;background:var(--soft);font-size:15px;font-weight:700;text-align:left;padding:10px 16px;cursor:pointer;color:var(--ink)}.aa:hover{background:color-mix(in srgb,var(--ink) 8%,var(--soft))}.aa.ghost{background:none;text-align:center;color:var(--mute)}
</style>""")
rep("  groups.sort((a,b)=>{const la=a.ms.length?Math.max(...a.ms.map(m=>+new Date(m.date))):+new Date(a.p.created);const lb=b.ms.length?Math.max(...b.ms.map(m=>+new Date(m.date))):+new Date(b.p.created);return lb-la});",
    "  groups.sort(deskSorter());")
rep("      h('div',{class:'s',text:'réunion'+(ms.length>1?'s':'')+(id&&kids(id).length?' · '+kids(id).length+' projet'+(kids(id).length>1?'s':''):'')+(ot?' · '+ot+' tâche'+(ot>1?'s':''):'')}))};",
    "      h('div',{class:'s',text:'réunion'+(ms.length>1?'s':'')+(id&&kids(id).length?' · '+kids(id).length+' projet'+(kids(id).length>1?'s':''):'')}),deskBar(id,ms))};")
rep("</style>", """
/* Nom du hub : sélecteur subtil */
.hubsw{cursor:pointer;border-radius:12px;padding:4px 8px 4px 10px;margin:-4px 0;transition:background .15s}.hubsw:hover{background:color-mix(in srgb,currentColor 8%,transparent)}
.hsch{display:grid;place-items:center;opacity:.55;margin-left:-2px}
.hswp{position:fixed;inset:0;z-index:9400;background:rgba(0,0,0,.25);display:flex;justify-content:center;align-items:flex-start;padding-top:calc(58px + env(safe-area-inset-top));animation:amf .15s ease}
.hswb{width:min(340px,calc(100% - 24px));background:var(--bg);color:var(--ink);border-radius:20px;padding:12px;box-shadow:0 20px 50px rgba(0,0,0,.3);display:grid;gap:4px;animation:hsin .2s ease}
@keyframes hsin{from{transform:translateY(-8px);opacity:0}}
.hswb .mlab{padding:4px 8px}
.hsi{display:flex;align-items:center;gap:12px;padding:10px;border-radius:14px;text-decoration:none;color:var(--ink);font-weight:600}.hsi:hover{background:var(--soft)}.hsi.on{background:var(--soft)}
.hsi .av{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font:700 14px "Space Grotesk",sans-serif;color:#0b0b0b;flex:none}.hsi .t{flex:1}.hsi .ok{font-weight:800;color:#16833f}
.hsall{display:block;text-align:center;padding:10px;font-size:14px;font-weight:600;color:var(--ink);opacity:.7;text-decoration:none;border-top:1px solid var(--line);margin-top:4px}
/* Pictos Privé / Public */
.vi{display:inline-grid;place-items:center;width:1.55em;height:1.55em;border-radius:50%;vertical-align:-.42em;flex:none}
.vi svg{width:66%;height:66%}
.vi-lock{color:#7c3aed;background:#f1e8ff}.vi-pub{color:#0284c7;background:#e0f2fe}
@media(prefers-color-scheme:dark){.vi-lock{background:#2e1f4d;color:#c4b5fd}.vi-pub{background:#0c3048;color:#7dd3fc}}
#pVisI .vi{width:34px;height:34px}
/* Fiches contact : actions modernes */
.cta{display:flex!important;flex-wrap:wrap;gap:6px!important}
.cact{display:inline-flex;align-items:center;gap:7px;max-width:100%;padding:6px 12px 6px 7px;border-radius:999px;background:var(--soft);color:var(--ink);text-decoration:none;font-size:13px;font-weight:600;border:1px solid var(--line)}
.cact svg{width:22px;height:22px;flex:none;padding:3px;border-radius:50%;background:var(--bg)}
.cact span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cact.li svg{padding:0;background:none}
.cact:hover{border-color:var(--ink)}
/* Équipe de la salle : liste aérée, sans boîtes grises */
#pTeam{display:grid;gap:0!important}
#pTeam .mem{background:none!important;border:0!important;border-bottom:1px solid var(--line)!important;border-radius:0!important;padding:12px 2px!important;box-shadow:none!important;display:grid;gap:8px}
#pTeam .mem:last-child{border-bottom:0!important}
#pTeam .mem .av{color:#fff}
#pTeam .mem .row:has(.salle){display:none}
#pTeam .mem .x{border-radius:50%;background:var(--soft);font-size:18px;color:var(--mute)}
#teamDlg .thm-card{max-height:min(86dvh,760px);overflow:auto}
/* Bouton équipe : nombre de personnes dessous */
#pTeamBtn{display:grid;place-items:center;height:auto!important;min-height:44px;padding:4px 6px!important;gap:0}#pTeamN{display:none!important}
#pTeamCnt{font-size:10.5px;font-weight:700;color:var(--mute);line-height:1;margin-top:1px;white-space:nowrap}
/* Barre d'avancement de la salle */
.sbar{display:grid;gap:6px;margin:12px 0 4px;padding:12px 14px;border-radius:16px;background:var(--soft)}
.sbt{display:flex;justify-content:space-between;align-items:baseline}.sbt span{font-weight:700;font-size:14px}.sbt b{font:700 18px "Space Grotesk",sans-serif}
.sbar small{color:var(--mute);font-size:12.5px}
.tpill{color:#fff;font:700 13px "Space Grotesk",sans-serif;border-radius:999px;padding:3px 10px}
/* Desk : tri + barre en bas */
.dsort{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:14px 0 10px}.dsort small{color:var(--mute);font-size:13px;font-weight:600;margin-right:2px}
.dsort button{border:1px solid var(--line);background:var(--bg);border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;color:var(--ink);min-height:34px}.dsort button[aria-pressed=true]{background:var(--btn);color:var(--onbtn);border-color:var(--btn)}
.ptile{padding-bottom:12px!important}
.dbar{display:grid;gap:4px;margin-top:8px}.dbt{display:flex;justify-content:space-between;align-items:baseline}.dbt small{font-size:11.5px;color:var(--mute)}.dbt b{font:700 13px "Space Grotesk",sans-serif}
.dtrack{height:7px;border-radius:5px;background:color-mix(in srgb,var(--ink) 8%,transparent);overflow:hidden}.dtrack span{display:block;height:100%;border-radius:5px}
.dbar.empty small{font-size:11.5px;color:var(--mute)}
/* Cases à cocher des tâches : rondes, modernes */
.act input[type=checkbox],.alist input[type=checkbox]{appearance:none;-webkit-appearance:none;width:26px!important;height:26px!important;border-radius:50%;border:2px solid color-mix(in srgb,var(--ink) 28%,transparent);background:var(--bg);display:grid;place-items:center;cursor:pointer;transition:background .2s,border-color .2s,transform .15s;margin:0!important}
.act input[type=checkbox]::after{content:"";width:11px;height:6px;border:solid #fff;border-width:0 0 2.6px 2.6px;transform:translateY(-1px) rotate(-45deg) scale(0);transition:transform .2s cubic-bezier(.3,1.6,.5,1)}
.act input[type=checkbox]:hover{border-color:#1f9d63}
.act input[type=checkbox]:checked{background:#1f9d63;border-color:#1f9d63}
.act input[type=checkbox]:checked::after{transform:translateY(-1px) rotate(-45deg) scale(1)}
.act input[type=checkbox]:active{transform:scale(.88)}
.act.done .t{text-decoration:line-through;opacity:.6}
/* Bouton menu : plus bas, points plus gros */
#fab{bottom:-18px!important}
#fab svg{width:27px!important;height:27px!important;transform:translateY(-8px)!important}
body.fabnear #fab{bottom:-10px!important}
body.fabnear #fab svg{width:29px!important;height:29px!important;transform:translateY(-8px)!important}
body{padding-bottom:calc(48px + env(safe-area-inset-bottom))}
/* Univers : monde zoomable + fiche de planète */
body.onUniv .univ{touch-action:none;cursor:grab}
.univ .uworld{position:absolute;inset:0;transform-origin:50% 50%}
.univ .uworld.anim{transition:transform .65s cubic-bezier(.2,.8,.2,1)}
.univ .mlbl{display:none;position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:2px;font:600 6px Inter,sans-serif;font-style:normal;color:#e6fff4;background:rgba(6,16,12,.7);padding:1px 4px;border-radius:4px;white-space:nowrap}
.univ .planet.focus .mlbl{display:block}
.univ .planet.focus .moon{width:10px;height:10px;margin:-5px 0 0 -5px}
.univ .planet.focus .lbl{opacity:0}
.uinfo{position:fixed;left:50%;bottom:calc(44px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(420px,calc(100% - 20px));z-index:30;background:rgba(10,22,17,.78);backdrop-filter:blur(16px) saturate(1.3);-webkit-backdrop-filter:blur(16px) saturate(1.3);color:#eafff5;border:1px solid rgba(184,245,208,.18);border-radius:24px;padding:14px 16px;display:grid;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,.5);animation:uin .35s cubic-bezier(.2,.8,.2,1)}
@keyframes uin{from{transform:translate(-50%,20px);opacity:0}}
.uih{display:flex;align-items:center;gap:10px}.uih .dot{width:14px;height:14px;border-radius:50%;box-shadow:0 0 10px currentColor}.uih strong{flex:1;font:700 20px "Space Grotesk",sans-serif}
.uih .x{width:36px;height:36px;min-height:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;border:0;font-size:20px}
.uik{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.uik div{display:grid;justify-items:center;padding:8px 4px;border-radius:14px;background:rgba(255,255,255,.07)}.uik b{font:700 22px "Space Grotesk",sans-serif}.uik small{font-size:11.5px;color:#b9d9cb}
.uip{display:grid;gap:6px}.uipt{display:flex;justify-content:space-between;font-size:13px;color:#cfe}.uipt b{font:700 15px "Space Grotesk",sans-serif}
.uinfo .ptrack{background:rgba(255,255,255,.12)}
.uin{font-size:13px;color:#cfe}
.faces{display:flex;align-items:center}.face{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font:700 12px Inter,sans-serif;color:#fff;border:2px solid rgba(10,22,17,.9);margin-left:-8px;position:relative}.face:first-child{margin-left:0}.face.more{background:rgba(255,255,255,.2)}
.faces small{margin-left:10px;font-size:13px;color:#cfe}
.uinfo .btn.solid{background:#b8f5d0;color:#06110c;border-color:#b8f5d0}
</style>""")
rep("m.projetId=pid;m.titre=$('fTitre').value.trim();m.lieu=$('fLieu').value.trim();","m.projetId=pid;m.titre=$('fTitre').value.trim();m.lieu=$('fLieu').value.trim();m.lien=fLien&&fLien.type&&fLien.val?{...fLien}:null;")
rep("</style>", """
/* Planète zoomée : lunes qui tournent, étiquettes lisibles, planète floutée */
.univ .moons{position:absolute;left:50%;width:0;height:0;z-index:1}
.univ .planet.focus .moons{z-index:6;animation:mrot 40s linear infinite}
.univ .planet.focus .mlbl{display:block;animation:mrotr 40s linear infinite;font-size:6.5px;font-weight:700;background:rgba(6,16,12,.82);border:.5px solid rgba(184,245,208,.3);padding:1.5px 5px;border-radius:5px}
@keyframes mrot{to{transform:rotate(360deg)}}
@keyframes mrotr{from{transform:translateX(-50%) rotate(0)}to{transform:translateX(-50%) rotate(-360deg)}}
.univ .planet.focus .ball{filter:blur(1.6px) brightness(.78) saturate(.9);transition:filter .5s}
.univ .planet .ball{transition:filter .5s}
@media(prefers-reduced-motion:reduce){.univ .planet.focus .moons,.univ .planet.focus .mlbl{animation:none}}
/* Bouton menu : un demi-rond net, collé en bas, sans contour */
#fab{width:92px!important;height:calc(46px + env(safe-area-inset-bottom))!important;bottom:0!important;border-radius:46px 46px 0 0!important;padding:0 0 env(safe-area-inset-bottom)!important;
  background:linear-gradient(180deg,#2a2a2a,#0b0b0b)!important;color:#fff!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 -6px 22px rgba(0,0,0,.22)!important;border:0!important;
  display:grid!important;place-items:center!important;transition:width .2s cubic-bezier(.3,1.4,.5,1),height .2s cubic-bezier(.3,1.4,.5,1),border-radius .2s!important}
#fab svg{width:21px!important;height:21px!important;transform:translateY(4px)!important;color:#b8f5d0}
#fab::before{content:"";position:absolute;top:7px;left:50%;width:22px;height:3px;margin-left:-11px;border-radius:2px;background:rgba(255,255,255,.18)}
body.fabnear #fab{width:108px!important;height:calc(54px + env(safe-area-inset-bottom))!important;border-radius:54px 54px 0 0!important;bottom:0!important}
body.fabnear #fab svg{width:23px!important;height:23px!important;transform:translateY(4px)!important}
body.onUniv #fab{background:linear-gradient(180deg,rgba(184,245,208,.22),rgba(184,245,208,.08))!important;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:inset 0 1px 0 rgba(184,245,208,.45),0 -8px 30px rgba(184,245,208,.12)!important}
body{padding-bottom:calc(60px + env(safe-area-inset-bottom))}
/* Boutons « + » */
.icbtn.plus{width:34px!important;height:34px!important;min-height:0!important;padding:0!important;display:grid!important;place-items:center!important;font-size:0!important}
.icbtn.plus svg{width:20px;height:20px}
/* Notification d'appel : bouton plus discret */
.cn-act .btn{min-height:42px!important;font-size:14px!important}
/* Lien de la réunion */
.lienbox{display:grid;gap:8px}.llab{font-weight:600;font-size:15px}
.lseg{display:inline-flex;flex-wrap:wrap;gap:6px}.lseg button{border:1px solid var(--line);background:var(--bg);border-radius:999px;padding:7px 14px;font-size:14px;font-weight:700;cursor:pointer;color:var(--ink);min-height:38px}.lseg button[aria-checked=true]{background:var(--btn);color:var(--onbtn);border-color:var(--btn)}
.lrow{display:flex;gap:8px}.lrow input{flex:1;min-width:0}.lrow .btn{flex:none}
.lienbox small.sub{font-size:12.5px}
a.btn.lien{background:#ecfdf3;border-color:#1f9d63;color:#0a7a4b}
/* Participants : fenêtre de choix */
.teamAdd{justify-self:start;border-style:dashed}
.tpick{display:grid;gap:10px;max-height:min(86dvh,720px);grid-template-rows:auto auto minmax(0,1fr) auto}
.tpl{overflow:auto;display:grid;gap:4px;align-content:start;margin:0 -6px;padding:0 6px}
.tph{display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--mute);margin:8px 2px 2px}
.tph .lnk{text-transform:none;letter-spacing:0;font-size:13px}
.lnk{border:0;background:none;color:var(--ink);font-weight:700;text-decoration:underline;cursor:pointer;padding:4px}
.tpr{display:flex;align-items:center;gap:12px;width:100%;padding:9px 10px;border:1px solid transparent;border-radius:14px;background:none;cursor:pointer;text-align:left;color:var(--ink)}
.tpr:hover{background:var(--soft)}.tpr.on{background:color-mix(in srgb,#1f9d63 10%,var(--bg));border-color:color-mix(in srgb,#1f9d63 45%,transparent)}
.tpr .av{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:#fff;font:700 14px Inter,sans-serif;flex:none}
.tpr .t{flex:1;display:grid;min-width:0}.tpr .t small{color:var(--mute);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tpr .ck{width:24px!important;height:24px!important;flex:0 0 24px!important;border-radius:50%;border:2px solid color-mix(in srgb,var(--ink) 25%,transparent);flex:none;display:grid;place-items:center}
.tpr.on .ck{background:#1f9d63;border-color:#1f9d63}.tpr.on .ck::after{content:"";width:10px;height:5px;border:solid #fff;border-width:0 0 2.4px 2.4px;transform:translateY(-1px) rotate(-45deg)}
/* Enregistrer : un bouton, un chrono */
body.nr #manual *,body.nr #manualText,body.nr #kbOpen,body.nr #status,body.nr #v-rec .stage>.ring,body.nr #hint,body.nr #sub,body.nr #live,body.nr #recActions,body.nr #manual,body.nr #notice,body.nr #upcoming .upHead{display:none!important}
.rp{display:grid;justify-items:center;gap:10px;text-align:center;padding:8px 0}
.rpring{position:relative;display:grid;place-items:center;width:168px;height:168px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--c1) 55%,transparent) 0,transparent 70%)}
.rpring::before{content:"";position:absolute;inset:10px;border-radius:50%;border:2px solid color-mix(in srgb,var(--c1) 80%,transparent);animation:rpp 2.4s ease-out infinite;pointer-events:none}.rpgo{position:relative;z-index:1}
@keyframes rpp{from{transform:scale(.85);opacity:1}to{transform:scale(1.12);opacity:0}}
.rpgo{width:128px;height:128px;border-radius:50%;border:0;background:linear-gradient(160deg,#2b2b2b,#050505);color:#fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 14px 34px rgba(0,0,0,.3),inset 0 1px 0 rgba(255,255,255,.15);transition:transform .15s}
.rpgo:active{transform:scale(.94)}.rpgo svg{width:46px;height:46px;color:#e5484d}
.rplab{font:700 19px "Space Grotesk",sans-serif}.rpsub{color:var(--mute);font-size:13.5px}
.rpst{display:inline-flex;align-items:center;gap:8px;font-weight:700;color:#c0262d;background:#fde8e8;border-radius:999px;padding:6px 14px;font-size:14px}
.rpst .dot{width:10px;height:10px;border-radius:50%;background:#e5484d;animation:blink 1s ease-in-out infinite}
.rpst.p{color:var(--mute);background:var(--soft)}.rpst.p .dot{background:var(--mute);animation:none}
.rptime{font:700 clamp(54px,16vw,84px) "Space Grotesk",sans-serif;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
.rpbtns{display:flex;gap:12px;align-items:center;margin-top:8px}
.rpctl{width:56px;height:56px;border-radius:50%;border:1px solid var(--line);background:var(--bg);display:grid;place-items:center;cursor:pointer;color:var(--ink);box-shadow:var(--shadow)}.rpctl svg{width:24px;height:24px}
.rpend{min-height:56px;padding:10px 22px;font-size:16px}
.rpcancel{color:var(--mute);font-size:13.5px}
body.rec #homeBtns,body.rec #upcoming{display:none!important}
/* Prochain rendez-vous */
.nrdv{display:grid;gap:4px;padding:14px 16px;border-radius:20px;background:var(--bg);border:1px solid var(--line);box-shadow:var(--shadow);margin:6px 0 14px;text-align:left}
.nrdv.soon{border-color:color-mix(in srgb,#1f9d63 55%,transparent);background:color-mix(in srgb,#1f9d63 6%,var(--bg))}
.nrh{display:flex;justify-content:space-between;align-items:center;gap:8px}.nrh small{font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--mute)}
.nrw{font-size:13px;font-weight:700;color:#0a7a4b;background:#dcfce7;border-radius:999px;padding:3px 10px;white-space:nowrap}
.nrdv strong{font-size:18px;line-height:1.25}.nrs{color:var(--mute);font-size:13.5px}
.nra{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
</style>""")
rep("</style>", """
/* Message toast : sobre, en bandeau */
#toast{border-radius:14px!important;padding:11px 16px 11px 14px!important;font-size:14px!important;font-weight:600;line-height:1.35;max-width:min(420px,calc(100% - 28px))!important;width:max-content;text-align:left!important;background:#111!important;color:#fff!important;box-shadow:0 10px 30px rgba(0,0,0,.25);bottom:calc(86px + env(safe-area-inset-bottom))!important}
/* Bouton menu : quart de rond dans l'angle en bas à droite */
#fab{left:auto!important;right:0!important;transform:none!important;width:74px!important;height:74px!important;bottom:0!important;border-radius:74px 0 0 0!important;padding:0!important;place-items:end!important}
#fab::before{display:none}
#fab svg{transform:translate(-22px,-22px)!important;width:23px!important;height:23px!important}
body.fabnear #fab{width:86px!important;height:86px!important;border-radius:86px 0 0 0!important}
body.fabnear #fab svg{transform:translate(-26px,-26px)!important;width:25px!important;height:25px!important}
@supports(padding:env(safe-area-inset-bottom)){#fab{height:calc(74px + env(safe-area-inset-bottom))!important}}
body{padding-bottom:calc(84px + env(safe-area-inset-bottom))}
/* Menu : rangement des applis */
.jiggle .mapp:not(.more),.jiggle .appi{animation:jig .28s ease-in-out infinite alternate;touch-action:none;cursor:grab}
.jiggle .mapp:nth-child(even),.jiggle .appi:nth-child(even){animation-delay:-.14s}
@keyframes jig{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
.jiggle .dragging{opacity:.6;transform:scale(1.12)!important;animation:none!important;z-index:2}
.jdone{display:block;margin:0 auto 12px;border:0;background:var(--btn);color:var(--onbtn);font-weight:700;border-radius:999px;padding:8px 20px;cursor:pointer}
/* Univers : mode manuel + designs */
.univ.manuel{cursor:ew-resize}
.univ .mline{display:none;position:absolute;left:0;top:0;height:1px;transform-origin:0 50%;background:linear-gradient(90deg,rgba(255,255,255,.55),rgba(255,255,255,.1));pointer-events:none}
.uthp{position:fixed;left:0;right:0;top:calc(52px + env(safe-area-inset-top));z-index:40;padding:10px 0 12px;background:linear-gradient(180deg,rgba(3,8,6,.9),rgba(3,8,6,.6));backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);animation:hsin .25s ease;color:#fff}
.uthh{display:flex;justify-content:space-between;align-items:center;padding:0 14px 8px}.uthh strong{font-size:15px}.uthh .x{width:34px;height:34px;min-height:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;border:0;font-size:18px}
.uthr{display:flex;gap:10px;overflow-x:auto;padding:0 14px 4px;scrollbar-width:none}
.uth{flex:none;width:104px;display:grid;gap:3px;justify-items:start;text-align:left;border:1.5px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);border-radius:16px;padding:7px;cursor:pointer;color:#fff}
.uth.on{border-color:#b8f5d0;box-shadow:0 0 0 2px rgba(184,245,208,.35)}
.uth strong{font-size:13px}.uth small{font-size:10.5px;color:#b9d9cb;line-height:1.2}
.pv{position:relative;width:100%;aspect-ratio:1.3;border-radius:11px;overflow:hidden;display:block}
.pv i{position:absolute;border-radius:50%}
.pv-hs{background:radial-gradient(circle at 50% 50%,#10281e,#020504)}.pv-hs i:nth-child(1){left:42%;top:38%;width:16%;aspect-ratio:1;background:#111;box-shadow:0 0 0 2px #b8f5d0}.pv-hs i:nth-child(2){left:14%;top:20%;width:14%;aspect-ratio:1;background:radial-gradient(circle at 30% 30%,#fff9,#f59e0b 40%,#7a4a00)}.pv-hs i:nth-child(3){left:70%;top:58%;width:16%;aspect-ratio:1;background:radial-gradient(circle at 30% 30%,#fff9,#06d6a0 40%,#03543f)}
.pv-reel{background:#000}.pv-reel i:nth-child(1){left:38%;top:33%;width:24%;aspect-ratio:1;background:radial-gradient(circle,#fff6c2,#ffb300 45%,#ff6a00);box-shadow:0 0 18px #ffb300}.pv-reel i:nth-child(2){left:12%;top:58%;width:12%;aspect-ratio:1;background:radial-gradient(circle at 30% 30%,#d9b38c,#7a4d2a)}.pv-reel i:nth-child(3){left:72%;top:16%;width:15%;aspect-ratio:1;background:radial-gradient(circle at 30% 30%,#9ec9ff,#1d4e89)}
.pv-couleur{background:linear-gradient(135deg,#fdf2ff,#e0f2fe)}.pv-couleur i:nth-child(1){left:42%;top:38%;width:16%;aspect-ratio:1;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.15)}.pv-couleur i:nth-child(2){left:14%;top:20%;width:15%;aspect-ratio:1;background:#ff7ab6}.pv-couleur i:nth-child(3){left:70%;top:56%;width:17%;aspect-ratio:1;background:#7c83ff}
.pv-const{background:radial-gradient(circle at 50% 40%,#101a3a,#02030a)}.pv-const i{width:5px;height:5px;background:#fff;box-shadow:0 0 6px #9ec9ff}.pv-const i:nth-child(1){left:48%;top:45%}.pv-const i:nth-child(2){left:20%;top:25%}.pv-const i:nth-child(3){left:75%;top:65%}
.pv-nuit{background:linear-gradient(180deg,#041b1a,#0a0f2c 60%,#1a0b2e)}.pv-nuit::before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 70% 30% at 40% 30%,rgba(52,211,153,.5),transparent 70%),radial-gradient(ellipse 60% 25% at 70% 40%,rgba(167,139,250,.45),transparent 70%)}.pv-nuit i{width:5px;height:5px;background:#e9fff6;box-shadow:0 0 6px #6ee7b7}.pv-nuit i:nth-child(1){left:46%;top:52%}.pv-nuit i:nth-child(2){left:18%;top:70%}.pv-nuit i:nth-child(3){left:76%;top:22%}
/* — Réel : un soleil au centre */
.univ.th-reel{background:#000!important}
.univ.th-reel .core{background:radial-gradient(circle at 45% 40%,#fff8d6,#ffc533 35%,#ff7a00 75%,#c43d00)!important;color:#5a2500!important;box-shadow:0 0 30px 8px rgba(255,170,0,.55),0 0 90px 30px rgba(255,120,0,.25)!important;animation:sunp 4s ease-in-out infinite alternate}
@keyframes sunp{to{box-shadow:0 0 38px 12px rgba(255,170,0,.6),0 0 110px 40px rgba(255,120,0,.3)}}
.univ.th-reel .ball{background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.45),transparent 26%),repeating-linear-gradient(-12deg,transparent 0 4px,rgba(0,0,0,.12) 4px 6px,transparent 6px 11px),radial-gradient(circle at 35% 35%,color-mix(in srgb,var(--c) 45%,#c8a27a),color-mix(in srgb,var(--c) 30%,#3a2a1a) 80%)!important}
.univ.th-reel .orb{border-color:rgba(255,200,120,.1)!important}
.univ.th-reel::after{opacity:1}
/* — Couleur : clair et pastel */
body.onUniv:has(.univ.th-couleur){background:#f5f0ff}
body.onUniv:has(.univ.th-couleur) header{background:linear-gradient(180deg,rgba(255,255,255,.85),rgba(255,255,255,0))!important;color:#111}
.univ.th-couleur{background:radial-gradient(ellipse 70% 50% at 20% 20%,#ffd6ec,transparent 70%),radial-gradient(ellipse 70% 60% at 85% 80%,#cfe6ff,transparent 70%),linear-gradient(135deg,#fdf2ff,#eef6ff)!important}
.univ.th-couleur::after,.univ.th-couleur::before{display:none}
.univ.th-couleur .core{background:#fff!important;color:#111!important;box-shadow:0 8px 24px rgba(0,0,0,.12),0 0 0 6px rgba(255,255,255,.6)!important}
.univ.th-couleur .ball{background:var(--c)!important;box-shadow:inset -5px -6px 0 rgba(0,0,0,.08),0 8px 18px color-mix(in srgb,var(--c) 45%,transparent)!important;filter:saturate(1.3)}
.univ.th-couleur .orb{border:1.5px dashed rgba(124,131,255,.25)!important}
.univ.th-couleur .lbl{background:rgba(255,255,255,.85)!important;color:#111;border-color:rgba(0,0,0,.06)!important}.univ.th-couleur .lbl small{color:#555}
.univ.th-couleur .moon{background:var(--c)!important;box-shadow:0 2px 5px rgba(0,0,0,.15)!important}
.univ.th-couleur .pring{border-color:rgba(255,255,255,.9)!important}
/* — Constellation : des étoiles reliées */
.univ.th-const,.univ.th-nuit{--glow:#9ec9ff}
.univ.th-const{background:radial-gradient(circle at 50% 40%,#101a3a,#02030a 75%)!important}
.univ.th-nuit{--glow:#6ee7b7;background:radial-gradient(ellipse 80% 30% at 30% 25%,rgba(52,211,153,.22),transparent 70%),radial-gradient(ellipse 70% 30% at 75% 35%,rgba(167,139,250,.2),transparent 70%),linear-gradient(180deg,#041b1a,#0a0f2c 60%,#1a0b2e)!important}
.univ.th-const .orb,.univ.th-nuit .orb{border:1px dotted rgba(255,255,255,.08)!important}
.univ.th-const .ball,.univ.th-nuit .ball{width:calc(var(--z)*.32)!important;height:calc(var(--z)*.32)!important;margin:calc(var(--z)*.34) auto;background:radial-gradient(circle,#fff 0,#fff 35%,var(--c) 70%)!important;box-shadow:0 0 12px 3px color-mix(in srgb,var(--c) 70%,#fff),0 0 30px 8px color-mix(in srgb,var(--glow) 35%,transparent)!important;animation:twk2 2.6s ease-in-out infinite alternate}
@keyframes twk2{to{box-shadow:0 0 18px 5px color-mix(in srgb,var(--c) 80%,#fff),0 0 40px 12px color-mix(in srgb,var(--glow) 40%,transparent)}}
.univ.th-const .pring,.univ.th-nuit .pring{display:none}
.univ.th-const .moon,.univ.th-nuit .moon{width:6px!important;height:6px!important;margin:-3px 0 0 -3px!important;background:#fff!important;box-shadow:0 0 8px 2px var(--glow)!important}
.univ.th-const .mline,.univ.th-nuit .mline{display:block}
.univ.th-const .core,.univ.th-nuit .core{background:radial-gradient(circle,#fff,#cfe3ff 30%,#0b1230 70%)!important;color:#0b1230!important;box-shadow:0 0 30px 6px var(--glow)!important}
/* Salle : bouton message */
#pMsg svg{width:21px;height:21px}
#mGroup{margin-left:8px}
/* Messages : rectangles par salle */
.chfil{display:flex;gap:8px;overflow-x:auto;padding:4px 0 10px;margin:6px 0 4px;scrollbar-width:none}
.chft{flex:none;min-width:92px;display:grid;gap:2px;justify-items:start;text-align:left;padding:10px 12px;border-radius:16px;border:1.5px solid color-mix(in srgb,var(--sc) 50%,transparent);background:color-mix(in srgb,var(--sc) 16%,var(--bg));cursor:pointer;color:var(--ink)}
.chft b{font:700 20px "Space Grotesk",sans-serif;line-height:1}.chft span{font-size:12.5px;font-weight:700;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.chft.on{border-color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--ink)}
#chNotif{display:inline-flex;align-items:center;gap:4px;margin:6px 0 2px}#chNotif svg{width:17px;height:17px}#chNotif.on{background:#ecfdf3;border-color:#1f9d63;color:#0a7a4b}
</style>""")
rep("</style>", """
/* Bouton menu : demi-cercle au milieu du bord droit */
#fab{left:auto!important;right:0!important;top:50%!important;bottom:auto!important;transform:translateY(-50%)!important;width:40px!important;height:84px!important;border-radius:84px 0 0 84px!important;padding:0!important;place-items:center!important;
  background:linear-gradient(270deg,#0b0b0b,#262626)!important;box-shadow:inset 1px 0 0 rgba(255,255,255,.12),-6px 0 24px rgba(0,0,0,.22)!important;transition:width .22s cubic-bezier(.3,1.4,.5,1),height .22s cubic-bezier(.3,1.4,.5,1),border-radius .22s!important;z-index:25}
#fab svg{transform:translateX(3px)!important;width:19px!important;height:19px!important;color:#b8f5d0}
body.fabnear #fab,#fab:hover{width:50px!important;height:100px!important;border-radius:100px 0 0 100px!important}
body.fabnear #fab svg,#fab:hover svg{width:21px!important;height:21px!important;transform:translateX(3px)!important}
@supports(padding:env(safe-area-inset-bottom)){#fab{height:84px!important}}
body.onUniv #fab{background:linear-gradient(270deg,rgba(184,245,208,.24),rgba(184,245,208,.1))!important;box-shadow:inset 1px 0 0 rgba(184,245,208,.45),-8px 0 30px rgba(184,245,208,.12)!important}
body{padding-bottom:calc(40px + env(safe-area-inset-bottom))}
#toast{bottom:calc(26px + env(safe-area-inset-bottom))!important}
.uinfo{bottom:calc(16px + env(safe-area-inset-bottom))!important}
/* Menu : rangée Épinglées */
.mpl{display:block;margin:-2px 0 8px}
.mapps.pinned{grid-template-columns:repeat(6,minmax(0,1fr))}
.mapp .ico{position:relative}.mapp .bdg{position:absolute;top:-5px;right:-5px;min-width:18px;height:18px;border-radius:9px;background:#e5484d;color:#fff;font:700 11px Inter,sans-serif;display:grid;place-items:center;padding:0 4px}
.jdone{margin:0 auto 10px!important}
/* Univers : autres hubs en constellations + liens électriques */
.univ .ulinks{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:1}
.univ .zap{fill:none;stroke:#8fd3ff;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;opacity:.75;stroke-dasharray:6 5;animation:zapd 1.1s linear infinite,zapf 2.3s ease-in-out infinite}
@keyframes zapd{to{stroke-dashoffset:-22}}@keyframes zapf{0%,100%{opacity:.25}45%{opacity:.9}50%{opacity:.35}55%{opacity:.85}}
.univ.th-couleur .zap{stroke:#7c83ff}.univ.th-reel .zap{stroke:#ffd27a}
.univ .ohub{position:absolute;width:0;height:0;z-index:3;text-decoration:none;color:#dff3ff;opacity:.72;filter:blur(.3px);transition:opacity .2s}
.univ .ohub:hover,.univ .ohub:focus-visible{opacity:1;filter:none}
.univ .ohub .ost{position:absolute;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;border-radius:50%;background:#fff;box-shadow:0 0 8px 2px color-mix(in srgb,var(--hc) 70%,#fff);animation:twk2b 2.2s ease-in-out infinite alternate;animation-delay:var(--d)}
@keyframes twk2b{from{opacity:.45}to{opacity:1}}
.univ .ohub .ocore{position:absolute;left:0;top:0;transform:translate(-50%,-50%);width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font:700 10px "Space Grotesk",sans-serif;color:#081018;background:radial-gradient(circle at 35% 30%,#fff,var(--hc) 60%);box-shadow:0 0 18px color-mix(in srgb,var(--hc) 60%,transparent)}
.univ .ohub .olbl{position:absolute;left:0;top:44px;transform:translateX(-50%);white-space:nowrap;font-size:11px;font-weight:700;background:rgba(6,16,30,.6);padding:2px 8px;border-radius:8px;border:1px solid rgba(160,196,255,.25)}
.univ .ohub .olbl::after{content:" ›"}
.univ.th-couleur .ohub{color:#223}.univ.th-couleur .ohub .olbl{background:rgba(255,255,255,.8);border-color:rgba(0,0,0,.08)}
.uik{grid-template-columns:repeat(4,minmax(0,1fr))!important}.uik button{display:grid;justify-items:center;padding:8px 4px;border-radius:14px;background:rgba(147,197,253,.16);border:0;color:inherit;cursor:pointer}.uik button b{font:700 22px "Space Grotesk",sans-serif}.uik button small{font-size:11.5px;color:#b9d9cb}
/* Mails */
.mlst{padding:4px 14px}
.mrow{display:flex;gap:12px;width:100%;padding:12px 0;border:0;border-top:1px solid var(--line);background:none;text-align:left;cursor:pointer;color:var(--ink);align-items:flex-start}
.mlst .mrow:first-child{border-top:0}
.mrow .av,.clmeta .av{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:#fff;font:700 14px Inter,sans-serif;flex:none}.clmeta .av.big{width:48px;height:48px}
.mrow .t{flex:1;display:grid;gap:2px;min-width:0}
.mrow .l1{display:flex;justify-content:space-between;gap:8px}.mrow .l1 strong{font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mrow .l1 small{color:var(--mute);font-size:12px;white-space:nowrap}
.mrow .sj{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mrow .ex{color:var(--mute);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mrow.unread .l1 strong,.mrow.unread .sj{font-weight:800}
.mrow.unread .l1 strong::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:#2563eb;margin-right:6px;vertical-align:1px}
.mtag{justify-self:start;color:#fff;font-size:11.5px;font-weight:700;border-radius:999px;padding:2px 9px;margin-top:3px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mtag.nc{background:#fff4d6;color:#8a5a00}
.chft em{font-style:normal;font-size:11px;font-weight:800;color:#fff;background:#2563eb;border-radius:8px;padding:1px 6px;vertical-align:3px;margin-left:4px}
.mbody{margin:0;line-height:1.5;font-size:15px;background:var(--soft);border-radius:14px;padding:12px 14px}
.mpj{font-size:13.5px;font-weight:600;border:1px dashed var(--line);border-radius:12px;padding:8px 12px}
.mlinked{display:grid;gap:4px;margin-bottom:14px}.mlinked .sec{margin-top:6px}
.mrow.sm{padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--bg)}
#pMail{position:relative}#pMail svg{width:21px;height:21px}#pMail .mb{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;border-radius:9px;background:#2563eb;color:#fff;font:700 11px Inter,sans-serif;display:grid;place-items:center;padding:0 4px}
/* Desk : nombre de salles + plus */
@media(max-width:480px){#v-proj .icbtn:not(.plus){width:38px!important;min-width:38px;height:38px!important;min-height:38px!important;padding:0!important}#v-proj .icbtn svg{width:19px;height:19px}#pVisI .vi{width:30px;height:30px}}
.dcount{display:flex;align-items:center;justify-content:space-between;margin:16px 0 2px}.dcount strong{font:700 19px "Space Grotesk",sans-serif}
#projTiles .ptile.add{display:none}
</style>""")
rep("</style>", """
/* Bouton menu : un tiers moins haut, sans grossir */
#fab{height:56px!important;width:36px!important;border-radius:56px 0 0 56px!important}
body.fabnear #fab,#fab:hover{height:56px!important;width:36px!important;border-radius:56px 0 0 56px!important}
#fab svg,body.fabnear #fab svg,#fab:hover svg{width:17px!important;height:17px!important;transform:translateX(3px)!important}
@supports(padding:env(safe-area-inset-bottom)){#fab{height:56px!important}}
/* Mails : en-tête discret, connexion, règles */
.mhead{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.mhead h2{margin-bottom:0}
.macct{border:0;background:none;padding:2px 0;color:var(--mute);font-size:13px;cursor:pointer;text-align:left}
.mcomp{flex:none;margin-top:8px}
.mconn{display:flex;align-items:center;gap:14px;width:100%;margin:14px 0;padding:18px;border-radius:20px;border:1.5px dashed #2563eb;background:color-mix(in srgb,#2563eb 7%,var(--bg));cursor:pointer;text-align:left;color:var(--ink)}
.mconn .ic{font-size:30px}.mconn span{flex:1;display:grid;gap:2px}.mconn strong{font-size:17px}.mconn small{color:var(--mute);font-size:13.5px}.mconn b{font-size:24px;color:#2563eb}
.mrules{display:flex;align-items:center;gap:10px;width:100%;margin:10px 0 4px;padding:10px 14px;border-radius:14px;border:1px solid var(--line);background:var(--bg);cursor:pointer;text-align:left;color:var(--ink)}
.mrules span{font-weight:700;font-size:14px;white-space:nowrap}.mrules small{flex:1;color:var(--mute);font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mrules b{color:var(--mute)}
.mrow .tags{display:flex;gap:4px;flex-wrap:wrap}.mtag.drv{background:#e0f2fe;color:#075985}
.mform{display:grid;gap:10px}.mform label{display:grid;gap:4px;font-weight:600;font-size:14px}
.rlist{display:grid;gap:8px}.rule{display:flex;gap:10px;align-items:center;padding:10px 12px;border:1px solid var(--line);border-radius:14px}.rule .ri{font-size:20px}.rule .t{flex:1;display:grid;min-width:0}.rule small{color:var(--mute);font-size:12.5px}.rule .x{width:34px;height:34px;min-height:0;border-radius:50%}
</style>""")
rep("</style>", """
.univ .ohub{left:50%!important;top:50%!important;will-change:transform}.univ .ohub.sr .olbl{transform:translateX(-82%)}.univ .ohub.sl .olbl{transform:translateX(-18%)}
.univ .zap.far{stroke:#c4b5fd;opacity:.35;stroke-dasharray:3 6;animation:zapd 2.4s linear infinite}
/* Fluidité : pas de flou d'arrière-plan sur les étiquettes qui bougent */
.univ .lbl{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:rgba(6,16,12,.72)!important}
.univ .zap{stroke-width:1.6}
.univ .planet{will-change:auto!important}
/* Transition entre hubs */
.univ.leaving .zap{opacity:0;transition:opacity .4s}
.univ .ohub.target{opacity:1;filter:none;z-index:9}
.univ .ohub.target .ocore{animation:ojump 1s ease-in forwards}
@keyframes ojump{to{transform:translate(-50%,-50%) scale(1.6);box-shadow:0 0 50px 18px color-mix(in srgb,var(--hc) 60%,transparent)}}
body.hubEntering header{animation:hfade 1.3s ease}@keyframes hfade{from{opacity:0}}
/* Le bouton menu reste au-dessus des listes déroulantes */
#fab{z-index:45!important}
</style>""")
rep("</style>", """
/* Pictos modernes : double ton, plus grands dans les carrés */
svg .duo{fill:currentColor;opacity:.16;stroke:none}
.aq{gap:7px!important;min-height:84px!important}
.aq svg{width:30px!important;height:30px!important;padding:6px;border-radius:12px;background:color-mix(in srgb,currentColor 8%,transparent);box-sizing:content-box}
.aq span{font-size:12.5px!important;font-weight:700}
.appi .ico,.mapp .ico{position:relative;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 6px 14px rgba(0,0,0,.18)!important}.appi .ico::before,.mapp .ico::before{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(160deg,rgba(255,255,255,.24),rgba(255,255,255,0) 55%);pointer-events:none}.mapp.more .ico::before{display:none}
.appi .ico svg{width:36px;height:36px;stroke-width:1.7}
.mapp .ico svg{width:25px!important;height:25px!important;stroke-width:1.7}
</style>""")
rep("</style>", """
/* Tâches : titre d'abord, couleur selon l'état */
.act{box-shadow:inset 4px 0 0 var(--stc,#2563eb),var(--shadow)!important;padding:11px 12px!important;gap:10px!important;align-items:start}
.act.st-faire{--stc:#2563eb}.act.st-valider{--stc:#f59e0b}.act.st-fait{--stc:#1f9d63}
.act .t{font-size:15px;font-weight:600;line-height:1.35}
.act .tag{display:none}
.act .m{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:3px;font-size:12.5px;color:var(--mute)}
.stp{font-size:11.5px;font-weight:800;color:var(--stc);background:color-mix(in srgb,var(--stc) 12%,transparent);border-radius:999px;padding:1px 8px;border:0;cursor:pointer}
.act .src{font-size:12px!important;margin-top:3px}
.tleg{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.tleg .lg{font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px;color:var(--stc);background:color-mix(in srgb,var(--stc) 12%,transparent)}
.tleg .st-faire{--stc:#2563eb}.tleg .st-valider{--stc:#c27803}.tleg .st-fait{--stc:#1f9d63}
.tlist{display:grid;gap:6px}.tlist .act{background:var(--bg);border:1px solid var(--line);border-radius:12px;display:grid;grid-template-columns:28px minmax(0,1fr)}
.tadd{display:grid;gap:8px;margin-top:12px;padding-top:12px;border-top:1px dashed var(--line)}.tadd .row{gap:6px}.tadd select,.tadd input[type=date]{width:auto;flex:1;min-width:110px;min-height:40px;font-size:14px}
/* Notification d'appel : ajouter à l'agenda */
.cn-ag{border:0;background:none;color:#2563eb;font-weight:700;font-size:13.5px;cursor:pointer;justify-self:center;padding:4px}.cn-ag:disabled{color:#1f9d63;cursor:default}
/* Univers : focus */
.univ.focusing .planet:not(.focus){opacity:.28;transition:opacity .4s}.univ.focusing .ohub,.univ.focusing .zap{opacity:.15}
/* KPI */
.kgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;margin:14px 0}
.kc{display:grid;gap:2px;padding:14px;border-radius:18px;background:var(--soft)}.kc b{font:700 26px "Space Grotesk",sans-serif;line-height:1.1}.kc small{color:var(--mute);font-size:13px}
.kadv{display:grid;gap:10px;margin-bottom:14px;background:linear-gradient(135deg,color-mix(in srgb,#0f766e 9%,var(--bg)),var(--bg))}.kadv h3{margin:0}
.ka{display:flex;gap:10px;align-items:flex-start}.ka span{font-size:18px;flex:none;width:24px;line-height:1.3}.ka p{margin:0;line-height:1.45;font-size:14.5px}
.kteam,.kproj,.ktodo{display:grid;gap:4px;margin-bottom:14px}.kteam h3,.kproj h3,.ktodo h3{margin:0 0 6px}
.kp{display:flex;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--line)}.kp .av{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;color:#fff;font:700 13px Inter,sans-serif;flex:none}
.kp .t,.kpr .t{flex:1;display:grid;gap:4px;min-width:0}.kp .l1,.kpr .l1{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.kp .l1 small{color:var(--mute);font-size:12px}
.kp .kd{color:var(--mute);font-size:12.5px}.kpct{font:700 17px "Space Grotesk",sans-serif;min-width:44px;text-align:right}
.kpr{display:flex;gap:10px;align-items:flex-start;width:100%;padding:10px 0;border:0;border-top:1px solid var(--line);background:none;text-align:left;cursor:pointer;color:var(--ink)}.kpr .sq{width:12px;height:12px;border-radius:4px;margin-top:4px;flex:none}
.kpr.sub{padding-left:16px}.kpr .l1 b{font:700 14px "Space Grotesk",sans-serif}.kpr small{color:var(--mute);font-size:12.5px}
.ktodo .act{display:grid;grid-template-columns:28px minmax(0,1fr) 34px;background:var(--bg);border:1px solid var(--line);border-radius:12px}.ktodo .x{width:30px;height:30px;min-height:0;border-radius:50%}
.ktodo .tadd input{flex:1;min-width:0}
.mhead .cseg{flex:none;margin-top:8px}
/* Connecter mon IA */
.aiBtn{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:5;display:none;align-items:center;gap:8px;border:1px solid rgba(184,245,208,.35);background:rgba(10,22,17,.6);color:#eafff5;border-radius:999px;padding:10px 18px;font-weight:700;font-size:14px;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 8px 24px rgba(0,0,0,.35)}
body.onUniv .aiBtn{display:inline-flex}body.onUniv:has(.uinfo) .aiBtn{display:none}
.univ.th-couleur~.aiBtn{background:rgba(255,255,255,.8);color:#111;border-color:rgba(0,0,0,.1)}
.aisheet{display:grid;gap:12px}.aitabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.aitabs button{display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:14px;border:1.5px solid var(--line);background:var(--bg);font-weight:700;font-size:14px;cursor:pointer;color:var(--ink);text-align:left}
.aitabs button i{width:12px;height:12px;border-radius:50%;background:var(--ac);flex:none}.aitabs button[aria-pressed=true]{border-color:var(--ac);background:color-mix(in srgb,var(--ac) 9%,var(--bg))}
.aisteps{display:grid;gap:10px}
</style>""")
rep("""    cb.addEventListener('change',()=>{const m=mtg(a.m.id);if(!m)return;const n={...m,todo:m.todo.map((t,j)=>j===a.i?{...t,done:cb.checked}:t)};put('meetings',n);renderActs()});""","""    cb.addEventListener('change',()=>{const m=mtg(a.m.id);if(!m)return;const n={...m,todo:m.todo.map((t,j)=>j===a.i?{...t,done:cb.checked,doneAt:cb.checked?new Date().toISOString():null}:t)};put('meetings',n);renderActs()});""")
rep("""    box.append(h('div',{class:'act'+(a.t.done?' done':'')},cb,h('div',{},
      h('div',{class:'t'},h('span',{class:'tag'+(st==='valider'?' v':st==='fait'?' d':''),text:st==='valider'?'Valider':st==='fait'?'Fait':'Faire'}),a.t.tache),
      meta.length?h('div',{class:'m'},meta.map(x=>h('span',{text:x}))):null,""","""    box.append(h('div',{class:'act st-'+st+(a.t.done?' done':'')},cb,h('div',{},
      h('div',{class:'t'},a.t.tache),
      h('div',{class:'m'},h('span',{class:'stp',text:st==='valider'?'À valider':st==='fait'?'Fait':'À faire'}),...meta.map(x=>h('span',{text:x}))),""")
rep("</style>", """
/* Univers plus 3D et plus épuré */
.univ .zap{stroke:#9fd8ff!important;stroke-width:.9!important;opacity:.22;stroke-dasharray:2 5!important;animation:zapd 2.2s linear infinite,zapf2 4s ease-in-out infinite!important}
@keyframes zapf2{0%,100%{opacity:.12}50%{opacity:.32}}
.univ .zap.far{opacity:.12!important;stroke-width:.7!important}
.univ .orb{border-color:rgba(184,245,208,.05)!important}
.univ .core{z-index:9!important}
.univ .lbl{opacity:calc(var(--d,1)*1.8 - .35);transition:none}
.univ .lbl small{display:none}
.univ .planet.focus .lbl small,.univ .planet:hover .lbl small{display:block}
.univ .ohub{opacity:.55!important;transform-origin:center}.univ .ohub .ost{width:4px;height:4px}
.univ .ohub .olbl{font-size:10px!important;opacity:.85}
.univ .ball{box-shadow:inset -10px -12px 22px rgba(0,0,0,.6),inset 6px 6px 12px rgba(255,255,255,.2),0 0 0 1px rgba(255,255,255,.06),8px 14px 30px rgba(0,0,0,.55)!important}
.univ .moon{width:16px!important;height:16px!important;margin:-8px 0 0 -8px!important}
</style>""")
rep("</style>", """
/* Badges : direction artistique positive (menthe), plus de rouge */
.bdg,.appi .bdg,.mapp .bdg,#ctTabs .nb,#clTabs .nb{background:#b8f5d0!important;color:#06311f!important;box-shadow:0 0 0 2px var(--bg)!important;font-weight:800!important}
#pMail .mb{background:#b8f5d0!important;color:#06311f!important}
/* Épingle moderne */
.mapp.pin .ico::after{content:""!important;position:absolute;top:-5px;right:-5px;width:18px;height:18px;border-radius:50%;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23111'%3E%3Cpath d='M15.2 2.8a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4l-1.5 1.5a1 1 0 0 1-1.1.2l-1.8 1.8 .4 3.3a1 1 0 0 1-.3.8l-.9.9a1 1 0 0 1-1.4 0L10.9 13.6 6 18.5a1 1 0 1 1-1.4-1.4l4.9-4.9-3.7-3.7a1 1 0 0 1 0-1.4l.9-.9a1 1 0 0 1 .8-.3l3.3.4 1.8-1.8a1 1 0 0 1 .2-1.1z'/%3E%3C/svg%3E") center/11px no-repeat;box-shadow:0 2px 6px rgba(0,0,0,.25),0 0 0 2px var(--bg);font-size:0}
.mpl{color:var(--mute)!important}
html.boot-univ body:not(.onUniv){background:#030806!important}html.boot-univ body:not(.onUniv) #v-rec,html.boot-univ body:not(.onUniv) header{visibility:hidden}
@media(max-width:560px){.ptile .top>span:nth-child(2){font-size:clamp(13px,3.8vw,15.5px)}}
/* Bouton retour dans l'en-tête */
header{position:sticky}#hBack{position:absolute;left:max(10px,calc((100% - 1000px)/2 + 10px));top:50%;transform:translateY(-50%);width:40px;height:40px;border-radius:50%;border:0;background:color-mix(in srgb,currentColor 8%,transparent);color:inherit;display:none;place-items:center;cursor:pointer}
#hBack.on{display:grid}
</style>""")
rep("</style>", """
/* Fenêtres : on peut toujours faire défiler */
.dlg .hx-pop{max-height:calc(100dvh - 24px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.dlg{overflow-y:auto}
/* Contacts : filtres espacés */
.ctfbox{gap:12px!important}.ctfbox .cttabs.sm{gap:8px!important;margin-bottom:2px!important}.ctfil{gap:8px!important;padding-top:4px!important}
/* Fiche contact : IA */
.aiFill{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:16px;border:1.5px solid color-mix(in srgb,#7c3aed 35%,transparent);background:linear-gradient(135deg,color-mix(in srgb,#7c3aed 9%,var(--bg)),color-mix(in srgb,#06b6d4 7%,var(--bg)));cursor:pointer;text-align:left;color:var(--ink);width:100%}
.aiFill b{font-size:15px}.aiFill small{display:block;color:var(--mute);font-size:12.5px}.aiFill .s{font-size:22px}
.fbad{display:inline-block;margin-left:6px;font-size:11px;font-weight:800;border-radius:999px;padding:1px 7px;vertical-align:1px}
.fbad.ok{background:#dcfce7;color:#0a7a4b}.fbad.dbt{background:#fff4d6;color:#8a5a00}
.teamTog{display:grid;gap:8px;padding:12px 14px;border-radius:16px;background:var(--soft)}
.teamTog label.sw{display:flex;align-items:center;justify-content:space-between;gap:10px;font-weight:700}
.mfoot{display:flex;justify-content:center;gap:6px;margin-top:10px}.mfoot .mhubs{margin:0;border:0;background:none;cursor:pointer;font:inherit;font-size:14px;font-weight:600}
/* Paramètres */
.pset{display:grid;gap:12px}
.pgrp{background:var(--bg);border:1px solid var(--line);border-radius:20px;overflow:hidden}
.pgrp h3{margin:0;padding:12px 16px 4px;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
.prw{display:flex;align-items:center;gap:12px;width:100%;padding:13px 16px;border:0;border-top:1px solid var(--line);background:none;text-align:left;color:var(--ink);cursor:pointer;font-size:15px}
.pgrp h3+.prw{border-top:0}
.prw .pi{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;flex:none;font-size:17px;background:var(--soft)}
.prw .t{flex:1;display:grid;min-width:0}.prw .t small{color:var(--mute);font-size:12.5px}
.prw .v{color:var(--mute);font-size:13px;white-space:nowrap}.prw .ch{color:var(--mute);font-size:18px}
.tg{appearance:none;-webkit-appearance:none;width:46px;height:28px;border-radius:14px;background:color-mix(in srgb,var(--ink) 18%,transparent);position:relative;cursor:pointer;transition:background .2s;flex:none;margin:0}
.tg::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .2s}
.tg:checked{background:#1f9d63}.tg:checked::after{transform:translateX(18px)}
.cst{font-size:12px;font-weight:800;border-radius:999px;padding:3px 10px;white-space:nowrap}.cst.on{background:#dcfce7;color:#0a7a4b}.cst.off{background:var(--soft);color:var(--mute)}
.stbar{height:8px;border-radius:5px;background:var(--soft);overflow:hidden;margin-top:6px}.stbar span{display:block;height:100%;background:linear-gradient(90deg,#1f9d63,#b8f5d0)}
.legal{display:grid;gap:12px}.legal h4{margin:6px 0 2px;font-size:15px}.legal p{margin:0;line-height:1.55;font-size:14px}.legal .maj{color:var(--mute);font-size:12.5px}
.draftnote{background:#fff4d6;color:#7a4b00;border-radius:12px;padding:8px 12px;font-size:12.5px}
/* Connexions au démarrage */
.onb{position:fixed;inset:0;z-index:9600;background:rgba(3,8,6,.7);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:grid;place-items:center;padding:14px;animation:amf .25s ease}
.onbx{width:min(460px,100%);max-height:calc(100dvh - 28px);overflow:auto;background:var(--bg);border-radius:26px;padding:20px;display:grid;gap:12px;box-shadow:0 30px 80px rgba(0,0,0,.45)}
.onbx h2{margin:0;font-size:24px}.onbx .stp2{font-size:12px;font-weight:800;color:var(--mute);letter-spacing:.05em;text-transform:uppercase}
.onc{display:flex;align-items:center;gap:12px;padding:12px;border-radius:16px;border:1px solid var(--line)}
.onc .ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;font-size:20px;flex:none;background:var(--soft)}
.onc .t{flex:1;display:grid;min-width:0}.onc small{color:var(--mute);font-size:12.5px}
.onc .btn{flex:none;min-height:38px;padding:6px 14px;font-size:13.5px}.onc.done{border-color:#1f9d63;background:color-mix(in srgb,#1f9d63 6%,var(--bg))}
/* Management : fiche d'une personne */
.kp{cursor:pointer}.kp:hover{background:color-mix(in srgb,var(--ink) 3%,transparent)}
.mgp{display:grid;gap:10px}.mgproj{border:1px solid var(--line);border-radius:16px;padding:10px 12px;display:grid;gap:6px}
.mgproj .hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.mgproj .hd strong{flex:1;min-width:60%}.mgproj .hd select{flex:1 1 100%;width:100%}.mgproj .hd .sq{width:12px;height:12px;border-radius:4px}
.mgt{display:flex;align-items:center;gap:8px;font-size:14px;padding:6px 0;border-top:1px dashed var(--line)}.mgt .tt{flex:1;min-width:0}.mgt select{width:auto;min-height:34px;font-size:13px;padding:4px 8px;max-width:46%}
.mgt.late .tt::after{content:" · en retard";color:#c27803;font-weight:700;font-size:12px}
</style>""")
rep("</style>", """
/* Univers : le nom du hub plus bas */
body.onUniv header .hubsw{transform:translateY(62px)}
/* Messages : glisser pour agir */
.swr{position:relative;overflow:hidden;border-bottom:1px solid var(--line)}
.swr .chg{position:relative;z-index:1;width:100%;background:var(--bg);border-bottom:0!important;transition:transform .25s cubic-bezier(.2,.8,.2,1);touch-action:pan-y}
.swr .chg.arch{opacity:.6}
.swa{position:absolute;left:0;top:0;bottom:0;width:210px;display:grid;grid-template-columns:repeat(3,1fr)}
.sa{border:0;display:grid;place-items:center;align-content:center;gap:2px;color:#fff;cursor:pointer;font-size:20px}
.sa small{font-size:11.5px;font-weight:700}
.sa.proj{background:#2563eb}.sa.arc{background:#0f766e}.sa.del{background:#64748b}
.chtags{display:flex;gap:4px;flex-wrap:wrap;margin-top:3px}
</style>""")
rep("</style>", """
/* Pictos de Paramètres : tuiles en dégradé */
.prw .pi.pz,.onc .ic.pz{color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 3px 8px rgba(0,0,0,.12)}
.prw .pi.pz svg{width:19px;height:19px}.onc .ic.pz svg{width:22px;height:22px}
/* Interrupteurs : vraie forme allongée */
input.tg{width:50px!important;height:30px!important;min-width:50px;min-height:0!important;max-height:30px;padding:0!important;border:0!important;border-radius:15px!important;flex:0 0 50px!important;display:inline-block;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}
input.tg::after{width:24px!important;height:24px!important;top:3px!important;left:3px!important}
input.tg:checked::after{transform:translateX(20px)!important}
/* Fusion de comptes */
.mrg{display:grid;gap:10px}.mrgw{font-size:28px}
.mrgbar{height:8px;border-radius:5px;background:var(--soft);overflow:hidden}.mrgbar span{display:block;height:100%;width:40%;border-radius:5px;background:linear-gradient(90deg,#1f9d63,#b8f5d0);animation:mrgb 1s ease-in-out infinite}
@keyframes mrgb{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
.mrgl{display:grid;grid-template-columns:1fr auto;gap:0 10px;padding:8px 0;border-top:1px solid var(--line)}.mrgl small{grid-column:1/-1;color:var(--mute);font-size:12.5px}.mrgl small.dup{color:#b45309;font-weight:700}
/* Recherche dans le menu */
.msearch{display:flex;align-items:center;gap:8px;padding:0 12px;border-radius:14px;background:var(--soft);margin:0 0 12px}
.msearch .mi{color:var(--mute);display:grid}.msearch input{border:0;background:none;min-height:44px;padding:0;font-size:15px;flex:1;outline:none}
.asheet.searching>.mapps,.asheet.searching>.mpl,.asheet.searching>.ahead,.asheet.searching>.agrid,.asheet.searching>.mtop .mlab{display:none!important}
.msres{display:grid;gap:2px;max-height:min(62dvh,520px);overflow:auto;margin-bottom:6px}
.msk{font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--mute);margin:10px 4px 2px}
.msr{display:flex;gap:12px;align-items:center;padding:9px 8px;border:0;border-radius:12px;background:none;text-align:left;cursor:pointer;color:var(--ink)}.msr:hover{background:var(--soft)}
.msr .ic{width:34px;height:34px;border-radius:10px;background:var(--soft);display:grid;place-items:center;flex:none;font-size:15px}.msr .t{display:grid;min-width:0}.msr small{color:var(--mute);font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msai{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:14px;border:1.5px solid color-mix(in srgb,#7c3aed 35%,transparent);background:linear-gradient(135deg,color-mix(in srgb,#7c3aed 8%,var(--bg)),color-mix(in srgb,#06b6d4 6%,var(--bg)));cursor:pointer;text-align:left;color:var(--ink)}
.msai span:first-child{font-size:20px}.msai b{font-size:14px}.msai small{display:block;color:var(--mute);font-size:12.5px;margin-top:2px}.msai.done small{color:var(--ink);font-size:13.5px;line-height:1.45}
</style>""")
rep("</style>", """
/* Connexions */
.cnsheet{display:grid;gap:10px}
.cnhub{font-size:12.5px;font-weight:700;color:#0a7a4b;background:#ecfdf3;border-radius:10px;padding:7px 10px}
.cnnote{margin:0;padding:0 16px 8px;font-size:12.5px;color:var(--mute)}
.disc{display:grid;gap:8px}
.dsc{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;border:1.5px solid var(--line);background:var(--bg);cursor:pointer;text-align:left;color:var(--ink)}
.dsc.on{border-color:#1f9d63;background:color-mix(in srgb,#1f9d63 6%,var(--bg))}
.dsc .t{flex:1;display:grid;min-width:0}.dsc small{color:var(--mute);font-size:12.5px}
.dsc .k{flex:none;font-size:11px;font-weight:800;border-radius:999px;padding:3px 8px;background:var(--soft)}.dsc .k-salle{background:#e0f2fe;color:#075985}.dsc .k-projet{background:#f1e8ff;color:#6d28d9}.dsc .k-reunion{background:#fff4d6;color:#8a5a00}.dsc .k-hub{background:#dcfce7;color:#0a7a4b}
.dsc .ck{width:22px;height:22px;border-radius:50%;border:2px solid color-mix(in srgb,var(--ink) 25%,transparent);flex:none;display:grid;place-items:center}
.dsc.on .ck{background:#1f9d63;border-color:#1f9d63}.dsc.on .ck::after{content:"";width:9px;height:5px;border:solid #fff;border-width:0 0 2.4px 2.4px;transform:translateY(-1px) rotate(-45deg)}
</style>""")
rep("</style>", """/* V1.03 : agenda Jour/Semaine/Mois, présences, invitations, visio, boîtes mail */
.agmode{position:relative;display:grid;grid-template-columns:repeat(3,1fr);margin:12px auto 0;max-width:340px;background:var(--soft);border-radius:999px;padding:4px;isolation:isolate}
.agmode::before{content:"";position:absolute;z-index:-1;top:4px;bottom:4px;left:4px;width:calc((100% - 8px)/3);border-radius:999px;background:var(--bg);box-shadow:0 2px 8px rgba(0,0,0,.12);transform:translateX(calc(var(--i,1)*100%));transition:transform .32s cubic-bezier(.3,1.3,.5,1)}
.agmode button{border:0;background:none;padding:9px 0;font-weight:700;font-size:14px;color:var(--mute);cursor:pointer;border-radius:999px}.agmode button[aria-selected=true]{color:var(--ink)}
#agGrid[data-mode=semaine] .agc{min-height:64px}#agGrid{transition:opacity .2s}
.agev .t .rsvp{display:flex;gap:5px;margin-top:4px}.rsvp i{font-style:normal;font-size:11.5px;font-weight:800;border-radius:999px;padding:2px 7px}
.rsvp .ok{background:#dcfce7;color:#166534}.rsvp .no{background:#eef0f3;color:#475569}.rsvp .wt{background:#fef3c7;color:#92400e}
.agth{margin-top:18px!important}
.agtk{display:flex;gap:12px;align-items:center;border:1px solid var(--line);border-left:5px solid #1f9d63;border-radius:12px;padding:10px 12px;background:var(--bg);cursor:pointer}
.agtk.late{border-left-color:#f59e0b}.agtk input{width:22px;height:22px;accent-color:#1f9d63;flex:none}.agtk .t{display:grid}.agtk small{color:var(--mute)}
.prs{display:grid;gap:8px}.prh{font-weight:800;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--mute);margin-top:6px}
.prp{display:flex;gap:10px;align-items:center;padding:6px 0}.prp .av,.inv .av{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:800;font-size:13px;flex:none}
.prp .t{display:grid;flex:1;min-width:0}.prp small{color:var(--mute)}.prp b{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:13px}
.prp.st-oui b{background:#dcfce7;color:#166534}.prp.st-non b{background:#eef0f3;color:#475569}.prp.st-att b{background:#fef3c7;color:#92400e}
.inv{display:grid;gap:8px}.inv .dsc{display:flex;gap:10px;align-items:center}.inv .dsc[disabled]{opacity:.55}
.stepper{list-style:none;margin:0;padding:0;display:grid;gap:10px;counter-reset:s}.stepper>li{position:relative;padding-left:38px;display:grid;gap:2px}
.stepper>li::before{counter-increment:s;content:counter(s);position:absolute;left:0;top:0;width:26px;height:26px;border-radius:50%;background:#e7f8ef;color:#0a7a4b;font-weight:800;display:grid;place-items:center;font-size:13px}
.stepper>li small{color:var(--mute)}
.stepper.big>li{padding-left:0;display:flex;gap:12px;align-items:flex-start;border:1.5px solid var(--line);border-radius:16px;padding:12px;transition:border-color .2s,background .2s}.stepper.big>li::before{display:none}
.stepper.big .n{width:28px;height:28px;border-radius:50%;background:#e7f8ef;color:#0a7a4b;font-weight:800;display:grid;place-items:center;flex:none;transition:background .2s}
.stepper.big .c{display:grid;gap:8px;flex:1;min-width:0}.stepper.big .c .btn{justify-self:start}
.stepper.big li.done{border-color:#1f9d63;background:color-mix(in srgb,#1f9d63 16%,var(--bg))}.stepper.big li.done .n{background:#1f9d63;color:transparent;position:relative}.stepper.big li.done .n::after{content:"✓";color:#fff;position:absolute}
.agtuto{display:grid;gap:12px}.agstat{font-weight:700;font-size:13px;color:#0a7a4b}.agstat:empty{display:none}
.vopts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.vopts button{display:grid;gap:3px;justify-items:start;text-align:left;border:1.5px solid var(--line);background:var(--bg);border-radius:14px;padding:10px;cursor:pointer;color:var(--ink)}
.vopts button[aria-pressed=true]{border-color:#1f9d63;background:color-mix(in srgb,#1f9d63 16%,var(--bg));box-shadow:0 0 0 3px #1f9d6322}.vopts button[disabled]{opacity:.5;cursor:default}
.vopts strong{font-size:13.5px}.vopts small{font-size:11.5px;color:var(--mute);line-height:1.3}
.vico{width:28px;height:28px;border-radius:9px;display:block;background-size:18px;background-position:center;background-repeat:no-repeat}
.vico-meet{background-color:#e8f0fe;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect x='2' y='6' width='13' height='12' rx='2.5' fill='%2300832d'/%3E%3Cpath d='M15 10l6-4v12l-6-4z' fill='%23fbbc04'/%3E%3C/svg%3E")}
.vico-app{background:linear-gradient(135deg,#b8f5d0,#1f9d63)}.vico-autre{background-color:#eef0f3;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23475569' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'/%3E%3C/svg%3E")}
@media(max-width:480px){.vopts{grid-template-columns:1fr}.vopts button{grid-template-columns:auto 1fr;align-items:center;column-gap:10px}.vopts .vico{grid-row:span 2}}
#invBox{margin:6px 0 2px}
.vroom{position:fixed;inset:0;z-index:300;background:radial-gradient(120% 90% at 50% 0%,#0f2a1e,#030806 70%);color:#fff;display:grid;grid-template-rows:auto 1fr auto;padding:max(14px,env(safe-area-inset-top)) 14px max(16px,env(safe-area-inset-bottom));animation:vin .3s ease}
@keyframes vin{from{opacity:0;transform:scale(1.03)}}
.vtop{display:flex;align-items:center;gap:10px;font-size:15px}.vtop strong{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vclk{font-variant-numeric:tabular-nums;opacity:.8}
.vrec{display:none;font-size:11px;font-weight:800;background:#ffffff1f;border-radius:999px;padding:3px 8px;color:#ffb4b4}.vroom.recording .vrec{display:inline-block;animation:blink 1.4s infinite}@keyframes blink{50%{opacity:.35}}
.vgrid{display:grid;gap:10px;margin:14px 0;align-content:center;grid-template-columns:1fr 1fr}.vgrid.n1{grid-template-columns:1fr}.vgrid.n2{grid-template-columns:1fr}
@media(min-width:800px){.vgrid{grid-template-columns:repeat(3,1fr)}.vgrid.n2{grid-template-columns:1fr 1fr}}
.vt{position:relative;aspect-ratio:4/3;border-radius:18px;background:#ffffff10;overflow:hidden;display:grid;place-items:center;border:2px solid transparent;animation:spk 4.2s var(--d,0s) infinite}
@keyframes spk{0%,70%,100%{border-color:transparent}78%,92%{border-color:#4ade80}}.vt.me{animation:none}
.vt video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scaleX(-1)}.vt.nocam video{display:none}
.vav{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:22px;color:#fff}
.vn{position:absolute;left:10px;bottom:8px;font-size:12.5px;font-weight:700;background:#0008;border-radius:8px;padding:2px 8px}
.vbar{display:flex;justify-content:center;gap:12px}
.vb{width:54px;height:54px;border-radius:50%;border:0;background:#ffffff1f;color:#fff;font-size:21px;cursor:pointer;display:grid;place-items:center;backdrop-filter:blur(8px)}
.vb.off{background:#ffffffe6;filter:grayscale(1)}.vb.on{background:#ffffff38;box-shadow:0 0 0 2px #fca5a5 inset}.vb.hang{background:#fff;color:#030806;font-weight:900}
.mhero{display:grid;justify-items:center;text-align:center;gap:10px;padding:34px 18px;border-radius:24px;background:color-mix(in srgb,#1f9d63 10%,var(--bg));border:1px solid var(--line);margin-top:8px}
.mhero .mic{font-size:38px;width:76px;height:76px;border-radius:24px;display:grid;place-items:center;background:var(--bg);box-shadow:0 8px 24px rgba(16,80,50,.14)}
.mhero h3{margin:4px 0 0;font-size:22px}.mhero .sub{max-width:420px;margin:0}.mhero .mgo{font-size:16px;padding:14px 22px;margin-top:6px}
.mprov{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.mprov span{font-size:12px;font-weight:700;border-radius:999px;padding:4px 10px;background:var(--bg);border:1px solid var(--line);color:var(--c)}
.mbsw{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 10px;margin:4px 0 6px;scrollbar-width:none;scroll-snap-type:x proximity}.mbsw::-webkit-scrollbar{display:none}
.mbsw .mb{flex:none;display:flex;align-items:center;gap:7px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:999px;padding:8px 13px;font-weight:700;font-size:13.5px;cursor:pointer;scroll-snap-align:center;transition:background .2s,border-color .2s,transform .15s}
.mbsw .mb:active{transform:scale(.96)}.mbsw .mb i{width:10px;height:10px;border-radius:50%;flex:none}
.mbsw .mb[aria-selected=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.mbsw .mb em{font-style:normal;font-size:11px;background:#1f9d63;color:#fff;border-radius:999px;padding:1px 7px}
.mbsw .mb.add{width:40px;justify-content:center;padding:8px 0;font-size:18px;border-style:dashed}
.mswap{animation:mswap .28s ease}
.psum{display:grid;gap:12px}.psum .pss h4{margin:0 0 4px;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--mute)}.psum .pss p{margin:3px 0;line-height:1.4}.psbar{height:8px}
.mailpt{display:flex;gap:12px;align-items:center;width:100%;text-align:left;border:1.5px solid color-mix(in srgb,#1f9d63 45%,var(--line));background:color-mix(in srgb,#1f9d63 12%,var(--bg));border-radius:16px;padding:12px 14px;margin:0 0 14px;cursor:pointer;color:var(--ink)}
.stepper.big .c>strong{font-size:15px;font-weight:700;line-height:1.3}.stepper.big .c>small{font-weight:400;font-size:13px;color:var(--mute)}.stepper.big .c .tuto{font-size:13.5px;margin:0;padding-left:18px}
.mailpt .mpi{font-size:24px}
.kfig{margin-bottom:20px}.kgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-top:10px}
.kf{display:grid;gap:2px;padding:12px 14px;border-radius:14px;background:color-mix(in srgb,var(--c1) 35%,var(--bg));border:1px solid var(--line)}.kf b{font:800 24px/1.1 'Space Grotesk',sans-serif}.kf span{font-size:13px;color:var(--mute);line-height:1.3}
.mfile{margin-bottom:20px;border:1.5px solid #1f9d63;background:color-mix(in srgb,#1f9d63 10%,var(--bg))}.mfbtns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.tagl{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.tagc{background:#e0e7ff;color:#3730a3;border-radius:999px;padding:4px 10px;font-weight:700;font-size:13px}
.mnote{border-left:3px solid #1f9d63;padding:4px 0 4px 12px;margin:10px 0}.mnote p{margin:0;white-space:pre-wrap}.mnote small{color:var(--mute)}
#mNotes{margin-bottom:20px}
header .hbell{width:46px!important;height:46px!important;transition:transform .35s ease}header .hbell svg{width:26px!important;height:26px!important}header .hbell b{top:4px!important;right:2px!important}
body.onUniv header .hbell{transform:translateY(calc(-50% + 62px))!important}
.htodo{display:none;position:absolute;left:50%;top:calc(50% + 62px + 26px);transform:translateX(-50%);border:0;border-radius:999px;padding:5px 12px;background:color-mix(in srgb,#ffffff 14%,transparent);color:inherit;font:600 13.5px/1.2 Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap;backdrop-filter:blur(6px)}
.htodo b{display:inline-grid;place-items:center;min-width:20px;height:20px;border-radius:10px;background:#d92d3a;color:#fff;font-size:12px;margin-right:4px;padding:0 6px}
body.onUniv .htodo:not(.hide){display:inline-flex;align-items:center}
.chip.mrng{display:inline-flex!important;align-items:center;gap:10px;padding:6px 12px 6px 12px!important}.chip.mrng .mchev{font-size:18px;line-height:1;opacity:.75;margin-right:2px}
.msyn{margin-bottom:20px}.msyn p{margin:6px 0 0;line-height:1.5}.msyn ul{margin-top:10px}
.mvalf{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0 18px}
.mpj{margin-bottom:20px}.pjempty{margin:0 0 16px}.pjhead{display:flex;align-items:center;justify-content:space-between;gap:10px}
.pjwrap{display:grid;grid-template-columns:minmax(0,1fr) 190px;gap:12px;margin-top:12px}
.pjview{position:relative;border-radius:14px;overflow:hidden;background:var(--soft);border:1px solid var(--line);height:min(62vh,460px);display:grid;place-items:center}
.pjview img{max-width:100%;max-height:calc(100% - 40px);object-fit:contain}.pjview iframe{position:absolute;inset:0 0 40px 0;width:100%;height:calc(100% - 40px);border:0;background:#fff}
.pjother{display:grid;justify-items:center;gap:6px;color:var(--mute)}.pjother b{font:800 28px 'Space Grotesk',sans-serif;color:var(--ink)}
.pjbar{position:absolute;left:0;right:0;bottom:0;height:40px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 12px;background:var(--bg);border-top:1px solid var(--line);font-size:13px}.pjbar span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pjbar a{font-weight:700;color:var(--ink)}
.pjlist{display:grid;gap:8px;align-content:start;max-height:min(62vh,460px);overflow:auto}
.pjit{display:flex;gap:10px;align-items:center;text-align:left;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:12px;padding:6px;cursor:pointer}
.pjit[aria-selected=true]{border-color:#1f9d63;box-shadow:0 0 0 3px #1f9d6322}.pjit img{width:40px;height:52px;object-fit:cover;border-radius:6px;flex:none}
.pjic{width:40px;height:52px;border-radius:6px;display:grid;place-items:center;flex:none;background:#b91c1c;color:#fff;font:800 11px Inter,sans-serif}.pjn{font-size:12.5px;line-height:1.3;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
@media(max-width:640px){.pjwrap{grid-template-columns:1fr}.pjview{height:52vh}.pjlist{display:flex;overflow-x:auto;max-height:none}.pjit{flex:0 0 170px}}
.aiBtn{left:max(16px,env(safe-area-inset-left))!important;transform:none!important}
#fab svg,body.fabnear #fab svg,#fab:hover svg{width:23px!important;height:23px!important;transform:translateX(2px)!important}
@media(min-width:768px){#fab svg,body.fabnear #fab svg,#fab:hover svg{width:42px!important;height:42px!important;transform:translateY(3px)!important}}
.pav{width:28px;height:28px;border-radius:50%;display:inline-grid;place-items:center;color:#fff;font-weight:800;font-size:11px;overflow:hidden;flex:none;vertical-align:middle}.pav.sm{width:22px;height:22px;font-size:9.5px}.pav img{width:100%;height:100%;object-fit:cover}
.tresp{display:inline-flex!important;align-items:center;gap:6px}.tech{color:var(--mute)}
.act{position:relative}.tedit2{margin-left:auto;align-self:center;flex:none;width:34px;height:34px;border-radius:50%;border:1px solid var(--line);background:var(--bg);color:var(--ink);display:grid;place-items:center;cursor:pointer}
.tlist .act{display:flex!important;align-items:flex-start;gap:10px}.tlist .act>div{flex:1;min-width:0}
.hsro .tadd.tadd2{display:flex!important;gap:8px;margin-top:10px}.tadd2 input{flex:1}
.chip.fromc{display:inline-flex;align-items:center;gap:7px;padding:3px 10px 3px 3px}
.chip.vist{display:inline-flex;align-items:baseline;gap:6px;border:0;cursor:pointer;font:inherit;font-size:13px;font-weight:700;background:color-mix(in srgb,var(--on1) 16%,transparent);color:var(--on1)}.chip.vist small{font-weight:500;opacity:.75;font-size:11.5px}
.mlk .ic.dot{width:10px;height:10px;border-radius:50%;background:#1f9d63;margin:0 6px}
.prw .pi.phi{padding:0;overflow:hidden}.prw .pi.phi img{width:100%;height:100%;object-fit:cover;border-radius:inherit}
#v-meet>#mLinks{margin-top:22px}
@media(min-width:768px){#fab,body.fabnear #fab,#fab:hover{left:50%!important;right:auto!important;top:auto!important;bottom:0!important;transform:translateX(-50%)!important;width:132px!important;height:60px!important;border-radius:66px 66px 0 0!important}
}
#mMeta{display:flex;flex-wrap:wrap;gap:4px 14px}#mMeta .mm{display:inline-flex;gap:5px;align-items:center}#mMeta .mm i{font-style:normal}
.chip.mrng{border:0;cursor:pointer;font:inherit;font-size:13px;font-weight:700;background:color-mix(in srgb,var(--on1) 12%,transparent);color:var(--on1)}
#mVis.avst{display:inline-flex;align-items:center;padding:3px 10px 3px 4px;gap:0}#mVis .avs{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:10.5px;font-weight:800;border:2px solid var(--c1);margin-left:-8px;position:relative}#mVis .avs:first-child{margin-left:0}#mVis b{margin-left:6px;font-size:13px}
.mlinks{margin-bottom:20px}.mlk{display:flex;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--line)}.mlk:first-of-type{border-top:0}.mlk .ic{font-size:20px}.mlk .t{display:grid;flex:1;min-width:0}.mlk small{color:var(--mute)}.mailpt .t{display:grid;flex:1}.mailpt small{color:var(--mute)}.mailpt .ch{font-size:22px;color:var(--mute)}
#v-proj{position:relative}#pSq{position:absolute;left:50%;top:8px;transform:translateX(-50%);width:26px!important;height:26px!important;border-radius:8px!important;box-shadow:0 2px 8px rgba(0,0,0,.15)}
#v-proj .row:has(#pName){flex-wrap:wrap!important;justify-content:center!important;row-gap:12px;margin-top:14px!important}
#v-proj .row:has(#pName)>div:has(#pName){flex:1 1 100%!important;text-align:center}#pKind{display:block}#pName{margin:2px 0 0}
#v-proj .row:has(#pName)>#pVisI{margin:0}
#v-proj .row:has(#pName){column-gap:6px!important}#v-proj .row:has(#pName)>.icbtn{width:40px;height:40px;min-width:40px;min-height:40px}#v-proj .row:has(#pName)>.icbtn svg{width:19px;height:19px}
.icbtn.ric b{font:800 17px/1 'Space Grotesk',system-ui,sans-serif}.icbtn.ric.on{background:#1f9d63;color:#fff;border-color:#1f9d63}
.icbtn .mvi{font-size:19px;line-height:1;font-weight:700}
.presp{text-align:center;margin:-6px 0 8px!important}#pStats{text-align:center}#pShr{display:block;text-align:center;margin:0 auto 10px;width:max-content;max-width:100%}
.on-hero .icbtn{background:color-mix(in srgb,var(--on1) 12%,transparent);color:var(--on1);border-color:transparent}.on-hero .icbtn.ric.on{background:#1f9d63;color:#fff}
.mresp{display:inline-flex;align-items:center;font-weight:700;font-size:13.5px;opacity:.85}
#edt{overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}#edt>.thm-card{max-height:calc(100dvh - 24px);overflow-y:auto;overscroll-behavior:contain}
.edtst{display:grid;grid-template-columns:1fr 1fr;gap:8px}.edtst button{display:grid;gap:2px;justify-items:start;text-align:left;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:14px;padding:10px 12px;cursor:pointer}
.edtst button[aria-checked=true]{border-color:#1f9d63;background:color-mix(in srgb,#1f9d63 16%,var(--bg));box-shadow:0 0 0 3px #1f9d6322}.edtst small{color:var(--mute);font-size:12px}
.arch{display:grid;gap:10px}.arg{border:1.5px solid var(--line);border-radius:16px;padding:10px 12px}.arg summary{display:flex;gap:10px;align-items:center;cursor:pointer;list-style:none}.arg summary small{margin-left:auto;color:var(--mute)}
.arr{display:flex;align-items:center;gap:10px;justify-content:space-between;margin-top:8px}.arr .t{display:grid}.arr small{color:var(--mute)}
.arp{margin:8px 0 0 12px;padding-left:10px;border-left:2px solid var(--line)}.arm{display:flex;gap:10px;align-items:center;padding:6px 0 0 4px}.arm .t{display:grid}.arm small{color:var(--mute);font-size:12px}
.act .tedit{cursor:pointer}.act .tpen{opacity:.35;font-size:.9em}.act .tnote{font-size:13px;color:var(--mute);margin-top:2px;white-space:pre-wrap}
.tked{display:grid;gap:12px}.tked label{display:grid;gap:6px;font-weight:600}
.ptools{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 12px}.ptools.on-hero{margin:12px 0 0}
.ptool{display:inline-flex;align-items:center;gap:7px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:999px;padding:8px 14px;font-weight:700;font-size:14px;cursor:pointer;max-width:100%}
.ptool span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ptool:active{transform:scale(.97)}
.on-hero .ptool{background:color-mix(in srgb,var(--on1) 12%,transparent);color:var(--on1);border-color:transparent}
.pshr{display:inline-flex;align-items:center;border-radius:999px;padding:8px 14px;font-weight:700;font-size:13px;background:#e0e7ff;color:#1e1b4b}
.rsp{display:grid;gap:8px}.rsp .av{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:800;font-size:13px;flex:none}.rsp .dsc{display:flex;gap:10px;align-items:center}
.copt.sub{margin-left:22px}.copt.on{border-color:#1f9d63;background:color-mix(in srgb,#1f9d63 16%,var(--bg))}
.shs{display:grid;gap:10px}.shwhat{display:flex;gap:12px;align-items:center;padding:12px;border-radius:16px;background:var(--soft)}.shwhat>span{font-size:28px}.shwhat div{display:grid}.shwhat small{color:var(--mute)}
.shopt{display:flex;gap:12px;align-items:center;text-align:left;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:16px;padding:12px;cursor:pointer}
.shopt.on{border-color:#1f9d63;background:color-mix(in srgb,#1f9d63 16%,var(--bg))}.shopt .shic{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--soft);font-size:17px;flex:none}.shopt .ct2{flex:1;display:grid}.shopt small{color:var(--mute)}
.shopt .ck{width:22px;height:22px;border-radius:50%;border:2px solid var(--line);flex:none}.shopt.on .ck{border-color:#1f9d63;background:#1f9d63 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m5 12 5 5 9-10'/%3E%3C/svg%3E") center/14px no-repeat}
.shrole{display:grid;grid-template-columns:1fr 1fr;gap:8px}.shrole button{display:grid;gap:2px;justify-items:start;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:14px;padding:10px 12px;cursor:pointer}
.shrole button[aria-checked=true]{border-color:#1f9d63;background:color-mix(in srgb,#1f9d63 16%,var(--bg));box-shadow:0 0 0 3px #1f9d6322}.shrole small{color:var(--mute);font-size:12px}
.aiBtn.on{border-color:#4ade80!important}.aiBtn .aidot{width:9px;height:9px;border-radius:50%;background:#4ade80;box-shadow:0 0 0 4px #4ade8033;flex:none}
.shr{display:grid;gap:12px;justify-items:center}.shrn{display:grid;justify-items:center;padding:18px 26px;border-radius:22px;background:color-mix(in srgb,#1f9d63 10%,var(--bg));border:1px solid var(--line)}.shrn b{font:800 46px/1 'Space Grotesk',sans-serif;color:#0a7a4b}.shrn span{color:var(--mute);font-weight:600}
#v-proj .row:has(#pName){flex-wrap:wrap!important;row-gap:10px}#v-proj .row:has(#pName)>div:has(#pName){flex:1 1 calc(100% - 40px)!important;min-width:0}#pName{overflow-wrap:anywhere}
.univ .core.haslogo{background:#0b1230!important;padding:0}.univ .core.haslogo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;border-radius:50%;background:transparent;transform:scale(1.08)}@keyframes mswap{from{opacity:0;transform:translateX(14px)}}
</style>""")
# ---------- extension, dans la portée du script principal ----------
ext = "const LEGAL=" + (root / "lib/legal.json").read_text(encoding="utf-8").replace("</","<\\/") + ";\n" + (root / "reunion/hub-ext.js").read_text(encoding="utf-8")
ext += "\n$('mTeamLink').href='/app/hub/'+HUB.org+'/equipe';\n"
tail = "\n}\n</script>\n</body>"
assert s.count(tail) == 1, "fin de script introuvable"
s = s.replace(tail, "\n" + ext + tail)

# version complète (un seul fichier) pour la maquette
(root / "lib/reunionTemplate.full.html").write_text(s, encoding="utf-8")
# ---------- performance : styles et script dans des fichiers mis en cache par le navigateur ----------
import hashlib, re as _re
styles = _re.findall(r"<style>(.*?)</style>", s, _re.S)
css = "\n".join(styles)
first = s.index("<style>")
s2 = _re.sub(r"<style>.*?</style>", "", s, flags=_re.S)
s2 = s2[:first] + "<!--HUB_CSS-->" + s2[first:]
js_start = s2.rindex("<script>")
js_end = s2.rindex("</script>")
js = s2[js_start + len("<script>"):js_end]
s2 = s2[:js_start] + "<!--HUB_JS-->" + s2[js_end + len("</script>"):]
hc = hashlib.sha1(css.encode()).hexdigest()[:10]
hj = hashlib.sha1(js.encode()).hexdigest()[:10]
outdir = root / "public/hub-app"
outdir.mkdir(parents=True, exist_ok=True)
for old_f in outdir.glob("app.*"):
    old_f.unlink()
(outdir / f"app.{hc}.css").write_text(css, encoding="utf-8")
(outdir / f"app.{hj}.js").write_text(js, encoding="utf-8")
s2 = s2.replace("<!--HUB_CSS-->", f'<link rel="preload" as="script" href="/hub-app/app.{hj}.js"><link rel="stylesheet" href="/hub-app/app.{hc}.css">', 1)
s2 = s2.replace("<!--HUB_JS-->", f'<script src="/hub-app/app.{hj}.js"></script>', 1)
(root / "lib/hubAssets.json").write_text(json.dumps({"css": f"/hub-app/app.{hc}.css", "js": f"/hub-app/app.{hj}.js"}), encoding="utf-8")
s = s2
(root / "lib/reunionTemplate.ts").write_text(
    "// Fichier généré par scripts/build-reunion.py — ne pas modifier à la main\nconst html: string = " + json.dumps(s, ensure_ascii=False) + ";\nexport default html;\n",
    encoding="utf-8")
print("ok", len(s))

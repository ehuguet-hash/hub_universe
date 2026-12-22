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
rep("<title>App Réunion</title>", "<title>Hub Universe</title>")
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

# ---------- extension, dans la portée du script principal ----------
ext = (root / "reunion/hub-ext.js").read_text(encoding="utf-8")
ext += "\n$('mTeamLink').href='/app/hub/'+HUB.org+'/equipe';\n"
tail = "\n}\n</script>\n</body>"
assert s.count(tail) == 1, "fin de script introuvable"
s = s.replace(tail, "\n" + ext + tail)

(root / "lib/reunionTemplate.ts").write_text(
    "// Fichier généré par scripts/build-reunion.py — ne pas modifier à la main\nconst html: string = " + json.dumps(s, ensure_ascii=False) + ";\nexport default html;\n",
    encoding="utf-8")
print("ok", len(s))

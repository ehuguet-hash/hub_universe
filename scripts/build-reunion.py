# Génère lib/reunionTemplate.ts à partir de reunion/app-reunion.html (l'application de réunion d'origine)
# en la branchant sur Hub Universe : un espace de stockage par hub et par personne, nom du hub, liens de navigation.
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / "reunion/app-reunion.html").read_text(encoding="utf-8")

def rep(a, b, count=1):
    global s
    assert s.count(a) >= 1, "introuvable : " + a[:70]
    s = s.replace(a, b, count)

rep("<title>App Réunion</title>", "<title>Hub Universe</title>")
rep('<h1 id="hName">App Réunion</h1></div><span id="sync"></span></header>',
    '<h1 id="hName">Hub Universe</h1></div><span id="sync"></span><!--HUB_NAV--></header>')
rep("const LK='appreunion.v2';", "const LK='hub.'+HUB.org+'.'+HUB.uid;")
a = s.index("const DEF_ACCT=")
b = s.index("let A=(()=>", a)
s = s[:a] + "const DEF_ACCT={id:'account',prenom:HUB.prenom||'',nom:HUB.nom||'',poste:HUB.poste||'',entreprise:HUB.hub||'',emails:HUB.email?[HUB.email]:[],tels:[],team:HUB.team||[]};\n" + s[b:]
rep("$('hName').textContent=A.entreprise||'App Réunion';", "$('hName').textContent=HUB.hub||A.entreprise||'Hub Universe';")
rep("<script>", "<!--HUB_BOOT-->\n<script>")
rep("</style>", "header .hubnav{display:flex;gap:14px;font-size:14px;font-weight:600}header .hubnav a{color:inherit;opacity:.75;text-decoration:none}header .hubnav a:hover{opacity:1}#sync{display:none}\n</style>")
(root / "lib/reunionTemplate.ts").write_text(
    "// Fichier généré par scripts/build-reunion.py — ne pas modifier à la main\nconst html: string = " + json.dumps(s, ensure_ascii=False) + ";\nexport default html;\n",
    encoding="utf-8")
print("ok", len(s))

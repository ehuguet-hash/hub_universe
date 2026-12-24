# Régénère la maquette (app.html) depuis le gabarit de l'appli Hub Universe
import json,re
src=open('/home/claude/hub_universe/lib/reunionTemplate.ts',encoding='utf-8').read()
tpl=json.loads(src[src.index('= ')+2:src.rindex(';\nexport')])
ctx={"demo":True,"hubs":[{"id":"hs","nom":"Holy Shape","couleur":"#b8f5d0","href":"app.html?hub=hs"},{"id":"lsvb","nom":"Les Sables Vendée Basket","couleur":"#a0c4ff","href":"app.html?hub=lsvb"},{"id":"miam","nom":"Comptoir du Miam","couleur":"#ffadad","href":"app.html?hub=miam"},{"id":"asf","nom":"All Star Festival","couleur":"#e0aaff","href":"app.html?hub=asf"}],"org":"demo","hub":"Holy Shape","uid":"demo","prenom":"Erwan","nom":"Huguet","poste":"Gérant","rang":"Dirigeant","admin":True,"rangs":["Dirigeant","Administrateur","Manager","Salarié"],"email":"erwan@holyshape.fr","tel":"06 12 34 56 78","linkedin":"",
 "team":[{"id":"u-emma","hub":True,"prenom":"Emma","nom":"Guibert","poste":"Responsable communication","rang":"Manager","entreprise":"Holy Shape","email":"communication@lsvb.fr","tel":"","linkedin":""},
         {"id":"u-paul","hub":True,"prenom":"Paul","nom":"Martin","poste":"Chargé billetterie","rang":"Salarié","entreprise":"Holy Shape","email":"","tel":"06 98 76 54 32","linkedin":""}]}
data=open('/home/claude/maquette/demo-data.js',encoding='utf-8').read().replace('</','<\\/')

_D=json.JSONDecoder().raw_decode(open('/home/claude/maquette/demo-data.js',encoding='utf-8').read().split('=',1)[1].strip())[0]
for _h in ctx['hubs']:
    _ps=_D[_h['id']]['data']['projects'];_nm={x['id']:x['nom'] for x in _ps}
    _h['projets']=[{'nom':x['nom'],'parent':_nm.get(x.get('parentId')) if x.get('parentId') else None} for x in _ps]
shim=open('/home/claude/maquette/demo-shim.js',encoding='utf-8').read()
boot='<script>'+data+'</script><script>window.HUB='+json.dumps(ctx,ensure_ascii=False)+';</script><script>'+shim+'</script>'
nav='<nav class="hubnav"><a href="hubs.html">Mes hubs</a><a href="equipe.html" id="navTeam">Équipe</a></nav>'
html=tpl.replace('<!--HUB_BOOT-->',boot).replace('<!--HUB_NAV-->',nav)
html=html.replace('href="/deconnexion"','href="connexion.html"').replace('href="/app"','href="hubs.html"')
html=html.replace("$('mTeamLink').href='/app/hub/'+HUB.org+'/equipe';","$('mTeamLink').href='equipe.html?hub='+(HUB.key||'hs');document.getElementById('navTeam').href='equipe.html?hub='+(HUB.key||'hs');document.title=HUB.hub+' — maquette';")
html=html.replace("'/vendor/xlsx-0.18.5.min.js'","'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'")
html=html.replace("'/vendor/jspdf-2.5.1.umd.min.js'","'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'")
html=re.sub(r'<meta name="claude:search"[^>]*>','',html)
html=html.replace('<title>Hub Universe</title>','<title>Hub Universe — réunions (maquette)</title>\n<meta name="claude:search" content="Maquette de l\'application de réunion Hub Universe avec des données de démonstration : gros bouton micro, univers de planètes pour les salles et projets, tâches avec progression, fiche entreprise et équipes.">',1)
open('/home/claude/maquette/app.html','w',encoding='utf-8').write(html)
print('maquette ok',len(html))

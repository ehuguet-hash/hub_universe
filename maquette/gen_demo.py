# Génère demo-data.js : des données fictives mais crédibles pour simuler Hub Universe
import json, random, datetime as dt
random.seed(7)
NOW = datetime_now = dt.datetime(2026, 12, 24, 9, 0)

def iso(d): return d.strftime("%Y-%m-%dT%H:%M:00.000Z")

SALLES = [
    ("s-lsvb", "LSVB", "#06d6a0", "public"),
    ("s-miam", "Comptoir du Miam", "#ef476f", "prive"),
    ("s-gv", "Agence Good Vibes", "#118ab2", "prive"),
    ("s-fest", "All Star festival", "#ffb703", "prive"),
    ("s-hs", "Holy Shape (interne)", "#8338ec", "prive"),
    ("s-part", "Partenaires", "#fb8500", "public"),
]
PROJETS = [
    ("p-match10", "Match du 10 janvier", "#a0c4ff", "s-lsvb"),
    ("p-match24", "Match du 24 janvier", "#bdb2ff", "s-lsvb"),
    ("p-vip", "Espace VIP", "#ffd166", "s-lsvb"),
    ("p-benev", "Bénévoles et pôles", "#caffbf", "s-lsvb"),
    ("p-live", "Diffusion LSVB TV", "#9bf6ff", "s-lsvb"),
    ("p-carte", "Carte d'hiver", "#ffadad", "s-miam"),
    ("p-recrut", "Recrutement salle", "#ffc6ff", "s-miam"),
    ("p-event", "Soirée privatisée", "#fdffb6", "s-miam"),
    ("p-site", "Site internet client", "#9bf6ff", "s-gv"),
    ("p-reseaux", "Réseaux sociaux clients", "#ffadad", "s-gv"),
    ("p-devis", "Devis et prospection", "#caffbf", "s-gv"),
    ("p-prog", "Programmation", "#f78c6b", "s-fest"),
    ("p-billet", "Billetterie festival", "#cdb4db", "s-fest"),
    ("p-secu", "Sécurité et logistique", "#a8dadc", "s-fest"),
    ("p-compta", "Compta et administratif", "#e9c46a", "s-hs"),
    ("p-hub", "Hub Universe", "#b8f5d0", "s-hs"),
    ("p-tle", "Trichet Loué Energies", "#ffb4a2", "s-part"),
    ("p-rca", "Radio RCA", "#e5989b", "s-part"),
]

TEAM = [
    ("u-emma", "Emma", "Guibert", "Holy Shape", "Responsable communication", "Manager", "communication@lsvb.fr", "06 11 22 33 44", True, ["s-lsvb", "s-fest"]),
    ("u-paul", "Paul", "Martin", "Holy Shape", "Chargé billetterie", "Salarié", "paul.martin@holyshape.fr", "06 98 76 54 32", True, ["s-lsvb", "s-fest"]),
    ("t-julie", "Julie", "Moreau", "LSVB", "Présidente", "Partenaire", "presidence@lsvb.fr", "06 20 30 40 50", False, ["s-lsvb"]),
    ("t-karim", "Karim", "Benali", "LSVB", "Pilote pôle accueil", "Bénévole", "karim.benali@gmail.com", "06 45 12 78 90", False, ["s-lsvb"]),
    ("t-lea", "Léa", "Rousseau", "LSVB", "Pilote service VIP", "Bénévole", "lea.rousseau@gmail.com", "06 33 21 87 65", False, ["s-lsvb"]),
    ("t-thomas", "Thomas", "Girard", "LSVB", "Responsable LSVB TV", "Bénévole", "lsvbtv@lsvb.fr", "", False, ["s-lsvb"]),
    ("t-sophie", "Sophie", "Lefèvre", "Comptoir du Miam", "Cheffe de cuisine", "Manager", "sophie@lecomptoirdumiam.fr", "06 71 82 93 04", False, ["s-miam"]),
    ("t-nico", "Nicolas", "Petit", "Comptoir du Miam", "Responsable de salle", "Salarié", "nicolas@lecomptoirdumiam.fr", "", False, ["s-miam"]),
    ("t-claire", "Claire", "Dubois", "Agence Good Vibes", "Directrice artistique", "Manager", "claire@agencegoodvibes.fr", "06 55 66 77 88", False, ["s-gv"]),
    ("t-hugo", "Hugo", "Lambert", "Agence Good Vibes", "Développeur web", "Salarié", "hugo@agencegoodvibes.fr", "", False, ["s-gv", "s-hs"]),
    ("t-marc", "Marc", "Trichet", "Trichet Loué Energies", "Directeur", "Partenaire", "m.trichet@tle.fr", "02 51 00 11 22", False, ["s-part", "s-lsvb"]),
    ("t-anne", "Anne", "Roy", "Radio RCA", "Chargée des partenariats", "Partenaire", "anne.roy@rca.fr", "02 40 00 22 33", False, ["s-part"]),
    ("t-yann", "Yann", "Chevalier", "Prod Ouest", "Régisseur général", "Prestataire", "yann@prodouest.fr", "06 12 98 34 76", False, ["s-fest"]),
    ("t-ines", "Inès", "Fabre", "Cabinet Fabre", "Expert-comptable", "Prestataire", "ines@cabinet-fabre.fr", "02 51 33 44 55", False, ["s-hs"]),
]
ME = ("Erwan", "Huguet", "Dirigeant", "erwan@holyshape.fr")
TID = {t[0]: t for t in TEAM}
def P(tid):
    if tid == "me": return {"prenom": ME[0], "nom": ME[1], "role": ME[2], "email": ME[3]}
    t = TID[tid]; return {"prenom": t[1], "nom": t[2], "role": t[4], "email": t[6], "tel": t[7]}
def name(tid): return "Erwan Huguet" if tid == "me" else TID[tid][1] + " " + TID[tid][2]

# (jours depuis aujourd'hui, heure, projet, titre, lieu, participants, mots-clés, synthèse, points, décisions, tâches[(tâche, resp, échéance, type, fait)])
M = [
 (-58,10,"p-benev","Lancement de la saison des bénévoles","Arena, salle de réunion",["me","t-karim","t-lea","u-emma"],["bénévoles","pôles","saison"],
  "Lancement de la saison : organisation des bénévoles en cinq pôles avec un pilote chacun. Chaque pilote gère le planning de son pôle dans l'application de planning.",
  ["Cinq pôles : accueil, VIP, buvette, boutique, logistique","Un pilote par pôle"],["Formation des pilotes avant le premier match"],
  [("Envoyer le guide des pilotes","me","","faire",True),("Créer les plannings des pôles","t-karim","","faire",True),("Commander les tenues bénévoles","u-paul","","faire",True)]),
 (-55,14,"p-carte","Point carte d'hiver","Comptoir du Miam",["me","t-sophie","t-nico"],["carte","hiver","prix"],
  "Présentation des plats de la carte d'hiver. Deux plats sont jugés trop chers en coût matière, la cheffe propose des alternatives.",
  ["8 nouveaux plats","Coût matière cible : 28 %"],["Retirer le plat au homard"],
  [("Retravailler les fiches techniques","t-sophie","","faire",True),("Faire valider les prix","me","","valider",True),("Commander l'impression des cartes","t-nico","","faire",True)]),
 (-52,9,"p-compta","Bilan trimestriel avec le cabinet","Visio",["me","t-ines"],["compta","TVA","trésorerie"],
  "Bilan du trimestre : trésorerie saine, déclaration de TVA à préparer. Relance de deux factures clients en retard.",
  ["Trésorerie à 3 mois de charges","Deux factures en retard"],[],
  [("Relancer les factures en retard","me","","faire",True),("Transmettre les justificatifs de frais","me","fin du mois","faire",True)]),
 (-49,11,"p-site","Kick-off site client","Agence Good Vibes",["me","t-claire","t-hugo"],["web","cahier des charges"],
  "Lancement du site d'un client restaurateur : arborescence validée, maquettes à livrer en trois semaines.",
  ["Site vitrine de 6 pages","Réservation en ligne"],["Hébergement chez Vercel"],
  [("Rédiger le cahier des charges","t-claire","","faire",True),("Installer l'environnement de développement","t-hugo","","faire",True),("Envoyer le devis signé","me","","valider",True)]),
 (-45,18,"p-tle","Renouvellement partenariat TLE","Bureaux TLE",["me","t-marc"],["partenariat","sponsoring"],
  "Trichet Loué Energies renouvelle son partenariat pour la saison, avec une visibilité renforcée et quatre places VIP par match.",
  ["Renouvellement pour la saison","4 places VIP par match"],["Logo TLE sur le maillot d'échauffement"],
  [("Préparer la convention de partenariat","me","","faire",True),("Faire le visuel du maillot d'échauffement","u-emma","","faire",True)]),
 (-42,15,"p-live","Mise en place de LSVB TV","Arena, régie",["me","t-thomas"],["live","YouTube","OBS"],
  "Installation de la caméra Hudl et réglages OBS pour diffuser les matchs en direct sur YouTube.",
  ["Caméra Hudl Focus fixée en tribune","Son à améliorer"],["Acheter deux micros d'ambiance"],
  [("Commander les micros d'ambiance","t-thomas","","faire",True),("Créer les habillages du direct","u-emma","","faire",True),("Faire un test de diffusion complet","t-thomas","","faire",True)]),
 (-38,10,"p-prog","Première réunion programmation","Arena",["me","t-yann","u-emma"],["festival","artistes"],
  "Premières pistes d'artistes pour le festival du 26 juin, autour d'une tête d'affiche vendéenne et de groupes locaux.",
  ["Jauge 3 000 places","Une tête d'affiche, trois groupes"],["Plateau extérieur en option"],
  [("Lister les artistes pressentis","u-emma","","faire",True),("Demander un devis son et lumière","t-yann","","faire",True)]),
 (-35,14,"p-recrut","Recrutement serveurs","Comptoir du Miam",["me","t-nico"],["recrutement"],
  "Besoin de deux serveurs en extra pour les fêtes. Annonce à publier et entretiens la semaine suivante.",
  ["2 extras pour décembre"],[],
  [("Publier l'annonce","t-nico","","faire",True),("Faire passer les entretiens","t-nico","","faire",True),("Valider les contrats","me","","valider",True)]),
 (-31,9,"p-reseaux","Planning réseaux sociaux","Visio",["me","t-claire"],["réseaux sociaux","contenus"],
  "Calendrier éditorial de décembre pour trois clients : rythme de trois publications par semaine.",
  ["3 clients suivis","3 publications par semaine"],[],
  [("Produire les visuels de décembre","t-claire","","faire",True),("Programmer les publications","t-claire","","faire",False)]),
 (-28,17,"p-vip","Réorganisation de l'espace VIP","Arena, salon VIP",["me","t-lea","u-paul"],["VIP","traiteur","partenaires"],
  "Nouveau plan du salon VIP : bar déplacé, accueil partenaires à l'entrée, traiteur local pour les mi-temps.",
  ["Capacité 120 personnes","Traiteur local"],["Badges nominatifs pour les partenaires"],
  [("Faire imprimer les badges","u-paul","","faire",True),("Choisir le traiteur","me","","valider",True),("Former l'équipe VIP au nouvel accueil","t-lea","","faire",True)]),
 (-25,10,"p-hub","Atelier Hub Universe","Holy Shape",["me","t-hugo"],["application","réunions"],
  "Atelier sur l'application Hub Universe : inscription, hubs, réunions, synthèse automatique et tâches.",
  ["V1 : inscription et réunions","Paiements en V2 avec SumUp"],["Stack Supabase et Vercel"],
  [("Mettre en ligne la page d'inscription","t-hugo","","faire",True),("Tester avec l'équipe LSVB","me","","faire",False),("Rédiger les offres Freemium, Starter et Premium","me","janvier","faire",False)]),
 (-21,14,"p-billet","Billetterie du festival","Visio",["me","u-paul","t-yann"],["billetterie","tarifs"],
  "Choix de la plateforme de billetterie et grille tarifaire. Ouverture des préventes prévue en février.",
  ["Prévente à 25 €, sur place 32 €","Pass deux jours"],["Ouverture des préventes en février"],
  [("Comparer trois plateformes de billetterie","u-paul","","faire",True),("Valider la grille tarifaire","me","","valider",False),("Préparer la page de vente","u-emma","janvier","faire",False)]),
 (-18,19,"p-match10","Préparation du match du 10 janvier","Arena, salle VIP",["me","u-emma","u-paul","t-karim"],["billetterie","bénévoles","VIP"],
  "Organisation du match du 10 janvier : 1 800 billets vendus, 12 bénévoles manquants à l'accueil, trois nouveaux partenaires au VIP.",
  ["1 800 billets vendus","12 bénévoles manquants à l'accueil","3 nouveaux partenaires au VIP"],["Ouvrir une 2e caisse à l'entrée nord"],
  [("Relancer les bénévoles du pôle accueil","t-karim","vendredi","faire",False),("Valider le menu du traiteur VIP","me","lundi","valider",False),("Commander les bracelets VIP","u-paul","","faire",True),("Publier le visuel du match","u-emma","","faire",True),("Prévoir la signalétique de la 2e caisse","u-paul","8 janvier","faire",False)]),
 (-15,11,"p-rca","Partenariat radio RCA","Visio",["me","t-anne"],["radio","partenariat"],
  "RCA propose un partenariat : annonces des matchs à l'antenne contre de la visibilité à l'Arena et des places.",
  ["Annonces la semaine de chaque match","Interview avant les gros matchs"],[],
  [("Envoyer une proposition de contrepartie","me","","faire",False),("Préparer un kit média LSVB","u-emma","","faire",False)]),
 (-12,15,"p-event","Soirée privatisée du 31","Comptoir du Miam",["me","t-sophie","t-nico"],["événement","réveillon"],
  "Organisation de la soirée privatisée du 31 décembre : menu unique, 60 couverts, DJ réservé.",
  ["60 couverts","Menu unique à 79 €"],["Acompte de 30 % à la réservation"],
  [("Confirmer le DJ","t-nico","","faire",True),("Finaliser le menu du réveillon","t-sophie","","faire",True),("Envoyer les confirmations aux clients","t-nico","27 décembre","faire",False),("Valider les commandes fournisseurs","me","26 décembre","valider",False)]),
 (-10,10,"p-secu","Sécurité du festival","Mairie",["me","t-yann"],["sécurité","préfecture"],
  "Point avec la mairie sur le dossier de sécurité : plan de circulation, secours et nombre d'agents à prévoir.",
  ["12 agents de sécurité","Poste de secours obligatoire"],["Dépôt du dossier en mars"],
  [("Demander des devis de sécurité","t-yann","","faire",False),("Contacter la Croix-Rouge","me","","faire",False),("Préparer le plan de circulation","t-yann","février","faire",False)]),
 (-8,14,"p-devis","Prospection nouveaux clients","Agence Good Vibes",["me","t-claire"],["prospection","devis"],
  "Revue des prospects : quatre devis en attente, deux rendez-vous à caler en janvier.",
  ["4 devis en attente","Taux de signature : 1 sur 3"],[],
  [("Relancer les quatre devis","t-claire","","faire",False),("Préparer une offre site + réseaux","me","","faire",False)]),
 (-6,18,"p-benev","Bilan des pôles à mi-saison","Arena",["me","t-karim","t-lea"],["bénévoles","bilan"],
  "Bilan à mi-saison : bonne dynamique, mais le pôle buvette manque de monde le dimanche.",
  ["Pôle buvette en sous-effectif","Bonne note des partenaires sur le VIP"],["Repas offert aux bénévoles après chaque match"],
  [("Lancer un appel aux bénévoles buvette","u-emma","","faire",False),("Organiser le repas des bénévoles","t-lea","","faire",True),("Mettre à jour le planning des pilotes","t-karim","","faire",True)]),
 (-4,10,"p-match24","Lancement du match du 24 janvier","Visio",["me","u-paul"],["billetterie","affiche"],
  "Match à fort enjeu contre le leader : objectif de salle comble, opération famille et animation à la mi-temps.",
  ["Objectif 2 800 spectateurs","Tarif famille"],["Animation mi-temps avec les jeunes du club"],
  [("Créer le tarif famille","u-paul","","faire",False),("Faire l'affiche du match","u-emma","","faire",False),("Contacter l'école de basket pour la mi-temps","me","","faire",False)]),
 (-2,9,"p-hub","Revue de la maquette Hub Universe","Holy Shape",["me"],["application","maquette"],
  "Revue de la maquette : univers de planètes, page Mes tâches avec progression, fiche entreprise.",
  ["Univers des salles en planètes","Progression des tâches"],["Séparation des voix en Premium"],
  [("Valider la maquette","me","","valider",False),("Définir la grille des offres","me","","faire",False)]),
 (-1,16,"p-tle","Point visibilité TLE","Téléphone",["me","t-marc"],["partenariat"],
  "TLE souhaite une activation au match du 24 janvier : stand et jeu concours pour les spectateurs.",
  ["Stand dans le hall","Jeu concours"],[],
  [("Réserver l'emplacement du stand","u-paul","","faire",False),("Rédiger le règlement du jeu concours","me","","faire",False)]),
]
UP = [
 (0,14,"p-match10","Point rapide équipe billetterie","Visio",["me","u-paul"],["billetterie"]),
 (1,10,"p-vip","Visite du traiteur VIP","Arena, salon VIP",["me","t-lea"],["VIP","traiteur"]),
 (2,10,"p-event","Dernier point avant le réveillon","Comptoir du Miam",["me","t-sophie","t-nico"],["réveillon"]),
 (8,14,"p-match10","Briefing bénévoles match du 10 janvier","Arena",["me","t-karim","t-lea","u-emma"],["bénévoles"]),
 (13,9,"p-prog","Choix de la tête d'affiche","Visio",["me","t-yann","u-emma"],["festival","artistes"]),
 (15,11,"p-compta","Clôture de l'exercice","Cabinet Fabre",["me","t-ines"],["compta"]),
 (20,18,"p-match24","Préparation du match du 24 janvier","Arena, salle VIP",["me","u-emma","u-paul","t-karim"],["billetterie","VIP"]),
 (27,10,"p-rca","Signature partenariat RCA","Radio RCA",["me","t-anne"],["radio"]),
]

meetings = []
for i, (d, h, pid, titre, lieu, parts, kw, syn, pts, dec, todos) in enumerate(M):
    date = (NOW + dt.timedelta(days=d)).replace(hour=h, minute=0)
    meetings.append({"id": "m%02d" % (i+1), "titre": titre, "lieu": lieu, "date": iso(date), "projetId": pid, "motsCles": kw,
        "participants": [P(p) for p in parts], "status": "synthese", "valide": d < -3, "envoye": d < -3, "consentement": True,
        "dur": random.randint(18, 75) * 60, "txt": "Transcription de démonstration de la réunion « " + titre + " ».",
        "synthese": syn, "points": pts, "decisions": dec,
        "todo": [{"tache": t, "responsable": name(r), "echeance": e, "type": ty, "done": dn} for (t, r, e, ty, dn) in todos]})
for i, (d, h, pid, titre, lieu, parts, kw) in enumerate(UP):
    date = (NOW + dt.timedelta(days=d)).replace(hour=h, minute=0)
    meetings.append({"id": "u%02d" % (i+1), "titre": titre, "lieu": lieu, "date": iso(date), "projetId": pid, "motsCles": kw,
        "participants": [P(p) for p in parts], "status": "brouillon"})

base = NOW - dt.timedelta(days=70)
projects = [{"id": i, "nom": n, "couleur": c, "visibilite": v, "created": iso(base + dt.timedelta(days=k))} for k, (i, n, c, v) in enumerate(SALLES)]
projects += [{"id": i, "nom": n, "couleur": c, "visibilite": "prive", "parentId": par, "created": iso(base + dt.timedelta(days=10+k))} for k, (i, n, c, par) in enumerate(PROJETS)]
team = [{"id": t[0], "prenom": t[1], "nom": t[2], "entreprise": t[3], "poste": t[4], "rang": t[5], "email": t[6], "tel": t[7],
         "linkedin": ("https://www.linkedin.com/in/" + t[1].lower() + "-" + t[2].lower()) if k % 3 == 0 else "", "projets": t[9]} for k, t in enumerate(TEAM) if not t[8]]
team_hub = [{"id": t[0], "hub": True, "prenom": t[1], "nom": t[2], "poste": t[4], "rang": t[5], "entreprise": t[3], "email": t[6], "tel": t[7], "linkedin": ""} for t in TEAM if t[8]]
account = {"id": "account", "prenom": "Erwan", "nom": "Huguet", "poste": "Gérant", "entreprise": "Holy Shape",
           "adresse": "Les Sables-d'Olonne (85)", "emails": ["erwan@holyshape.fr"], "tels": ["06 12 34 56 78"],
           "sites": ["https://www.holyshape.fr"], "socials": {"linkedin": "https://www.linkedin.com/in/erwan-huguet"},
           "team": team + [{"id": t["id"], "projets": TID[t["id"]][9]} for t in team_hub]}

hs = {"gen": iso(NOW), "projects": projects, "meetings": meetings, "account": account, "hubTeam": team_hub}

# ---------- Hub LSVB (Les Sables Vendée Basket) : vu depuis le club ----------
L_SALLES = [("l-matchs","Matchs à domicile","#06d6a0"),("l-vip","Espace VIP","#ffd166"),("l-benev","Bénévoles","#8ac926"),("l-tv","LSVB TV","#4cc9f0"),("l-part","Partenaires","#fb8500"),("l-club","Vie du club","#9d4edd")]
L_PROJ = [("l-m10","Match du 10 janvier","#a0c4ff","l-matchs"),("l-m24","Match du 24 janvier","#bdb2ff","l-matchs"),("l-traiteur","Traiteur","#ffe5a3","l-vip"),("l-badges","Accueil partenaires","#ffd6a5","l-vip"),
          ("l-pilotes","Pilotes de pôles","#caffbf","l-benev"),("l-buvette","Pôle buvette","#d8f3dc","l-benev"),("l-hudl","Caméra et régie","#a2d2ff","l-tv"),("l-tle","Trichet Loué Energies","#ffb4a2","l-part"),("l-rca","Radio RCA","#e5989b","l-part"),("l-ag","Assemblée générale","#cdb4db","l-club")]
remap = {"p-match10":"l-m10","p-match24":"l-m24","p-vip":"l-traiteur","p-benev":"l-pilotes","p-live":"l-hudl","p-tle":"l-tle","p-rca":"l-rca"}
lmeet = []
for m in meetings:
    if m["projetId"] in remap:
        x = dict(m); x["id"] = "l" + m["id"]; x["projetId"] = remap[m["projetId"]]; lmeet.append(x)
extra = [
 (-40,19,"l-ag","Préparation de l'assemblée générale","Arena, club house",["me","t-julie"],["AG","club"],"Ordre du jour de l'assemblée générale et bilan financier de la saison.",["Bilan financier positif","Renouvellement de deux membres du bureau"],["AG le 30 janvier"],[("Envoyer les convocations","t-julie","","faire",True),("Préparer le rapport moral","t-julie","janvier","faire",False)]),
 (-20,18,"l-buvette","Organisation du pôle buvette","Arena",["me","t-karim"],["buvette","bénévoles"],"Le pôle buvette manque de bras le dimanche : nouvelle rotation et terminal SumUp supplémentaire.",["Deux caisses SumUp","Rotation toutes les heures"],["Acheter un second terminal SumUp"],[("Commander le terminal SumUp","u-paul","","faire",True),("Faire la rotation des bénévoles","t-karim","","faire",False)]),
 (-9,17,"l-badges","Accueil des partenaires au VIP","Arena, salon VIP",["me","t-lea","t-marc"],["VIP","partenaires"],"Nouveau parcours d'accueil des partenaires : badge nominatif, vestiaire, place réservée en tribune.",["Badges nominatifs","Places réservées"],[],[("Imprimer les badges de janvier","u-paul","","faire",False),("Former les hôtesses","t-lea","","faire",False)]),
]
for i,(d,h,pid,titre,lieu,parts,kw,syn,pts,dec,todos) in enumerate(extra):
    date=(NOW+dt.timedelta(days=d)).replace(hour=h,minute=0)
    lmeet.append({"id":"lx%02d"%i,"titre":titre,"lieu":lieu,"date":iso(date),"projetId":pid,"motsCles":kw,"participants":[P(p) for p in parts],"status":"synthese","valide":True,"envoye":True,"consentement":True,"dur":random.randint(20,60)*60,"txt":"Transcription de démonstration.","synthese":syn,"points":pts,"decisions":dec,"todo":[{"tache":t,"responsable":name(r),"echeance":e,"type":ty,"done":dn} for (t,r,e,ty,dn) in todos]})
lproj = [{"id":i,"nom":n,"couleur":c,"visibilite":"public","created":iso(base+dt.timedelta(days=k))} for k,(i,n,c) in enumerate(L_SALLES)]
lproj += [{"id":i,"nom":n,"couleur":c,"visibilite":"public","parentId":par,"created":iso(base+dt.timedelta(days=10+k))} for k,(i,n,c,par) in enumerate(L_PROJ)]
lteam_ids = ["t-julie","t-karim","t-lea","t-thomas","t-marc","t-anne"]
lhub = [{"id":t[0],"hub":True,"prenom":t[1],"nom":t[2],"poste":t[4],"rang":("Dirigeant" if t[0]=="t-julie" else "Manager" if t[0] in ("t-karim","t-lea") else "Salarié"),"entreprise":"Les Sables Vendée Basket","email":t[6],"tel":t[7],"linkedin":""} for t in TEAM if t[0] in ("t-julie","t-karim","t-lea","t-thomas")]
lteam = [{"id":t[0],"prenom":t[1],"nom":t[2],"entreprise":t[3],"poste":t[4],"rang":t[5],"email":t[6],"tel":t[7],"linkedin":"","projets":["l-part"]} for t in TEAM if t[0] in ("t-marc","t-anne")]
lteam += [{"id":t["id"],"projets":["l-matchs","l-benev"]} for t in lhub]
laccount = {"id":"account","prenom":"Erwan","nom":"Huguet","poste":"Responsable organisation des matchs","entreprise":"Les Sables Vendée Basket","adresse":"Arena, Les Sables-d'Olonne (85)","emails":["ehuguet@lsvb.fr"],"tels":["06 12 34 56 78"],"sites":["https://www.lsvb.fr"],"socials":{"facebook":"https://www.facebook.com/lsvb","instagram":"https://www.instagram.com/lsvb"},"team":lteam}
lsvb = {"gen": iso(NOW), "projects": lproj, "meetings": lmeet, "account": laccount, "hubTeam": lhub}

# ---------- Deux hubs de plus pour voir les liens entre univers ----------
def make_hub(key,hubname,rang,poste,salles,projs,people,mail,site,seed):
    rnd=random.Random(seed)
    pr=[{"id":i,"nom":n,"couleur":c,"visibilite":"public","created":iso(base+dt.timedelta(days=k))} for k,(i,n,c) in enumerate(salles)]
    pr+=[{"id":i,"nom":n,"couleur":c,"visibilite":"public","parentId":par,"created":iso(base+dt.timedelta(days=10+k))} for k,(i,n,c,par) in enumerate(projs)]
    verbs=["Préparer","Valider","Envoyer","Relancer","Commander","Organiser","Mettre à jour","Réserver","Chiffrer","Publier"]
    objs=["le devis","le planning","la liste des invités","le bon de commande","les visuels","le budget","la fiche technique","le contrat","l'affiche","le compte rendu"]
    ms=[];n=0
    for (pid,pn,pc,par) in projs:
        for j in range(rnd.randint(1,3)):
            d=rnd.randint(-70,-1) if j<2 else rnd.randint(1,20)
            date=(NOW+dt.timedelta(days=d)).replace(hour=rnd.choice([9,10,14,15,17,18]),minute=0)
            who=[people[rnd.randrange(len(people))] for _ in range(2)]
            fut=d>0
            todos=[] if fut else [{"tache":rnd.choice(verbs)+" "+rnd.choice(objs),"responsable":rnd.choice(who)[0]+" "+rnd.choice(who)[1],"echeance":"","type":rnd.choice(["faire","faire","valider"]),"done":rnd.random()<.55} for _ in range(rnd.randint(1,4))]
            ms.append({"id":key+"m%02d"%n,"titre":("Point " if j==0 else "Réunion ")+pn.lower() if j<2 else "Lancement "+pn.lower(),"lieu":rnd.choice(["Bureau","Visio","Sur place","Arena"]),"date":iso(date),"projetId":pid,"motsCles":[pn.split()[0].lower()],
              "participants":[{"prenom":"Erwan","nom":"Huguet","role":poste}]+[{"prenom":w[0],"nom":w[1],"role":w[2]} for w in who],
              "status":"brouillon" if fut else "synthese","valide":not fut,"envoye":not fut,"consentement":True,"dur":rnd.randint(20,70)*60,"txt":"Transcription de démonstration.",
              "synthese":"" if fut else "Point d'étape sur « "+pn+" » : décisions prises et prochaines actions réparties.","points":[] if fut else ["Avancement de « "+pn+" »"],"decisions":[],"todo":todos});n+=1
    hub=[{"id":key+"-u%d"%i,"hub":True,"prenom":w[0],"nom":w[1],"poste":w[2],"rang":w[3],"entreprise":hubname,"email":w[4],"tel":"","linkedin":""} for i,w in enumerate(people)]
    team=[{"id":x["id"],"projets":[salles[i%len(salles)][0]]} for i,x in enumerate(hub)]
    acc={"id":"account","prenom":"Erwan","nom":"Huguet","poste":poste,"entreprise":hubname,"adresse":"Les Sables-d'Olonne (85)","emails":[mail],"tels":["06 12 34 56 78"],"sites":[site],"socials":{},"team":team}
    return {"gen":iso(NOW),"projects":pr,"meetings":ms,"account":acc,"hubTeam":hub}

miam=make_hub("miam","Comptoir du Miam","Associé","Conseil et développement",
  [("c-cuis","Cuisine","#ef476f"),("c-salle","Salle et service","#f78c6b"),("c-event","Événements privés","#ffd166"),("c-four","Fournisseurs","#06d6a0"),("c-com","Communication","#118ab2"),("c-adm","Administratif","#8d99ae")],
  [("c-carte","Carte d'hiver","#ffadad","c-cuis"),("c-recru","Recrutement salle","#ffd6a5","c-salle"),("c-soiree","Soirée privatisée","#fdffb6","c-event"),("c-traiteur","Traiteur","#caffbf","c-event"),
   ("c-vip","Espace VIP","#9bf6ff","c-event"),("c-m24","Match du 24 janvier","#a0c4ff","c-event"),("c-maree","Marée du port","#bdb2ff","c-four"),("c-reseaux","Réseaux sociaux clients","#ffc6ff","c-com"),("c-site","Site internet client","#e2ece9","c-com"),("c-compta","Compta et administratif","#dee2ff","c-adm")],
  [("Claire","Dubois","Directrice artistique","Dirigeant","c.dubois@comptoirdumiam.fr"),("Nicolas","Petit","Responsable de salle","Manager","n.petit@comptoirdumiam.fr"),("Inès","Morin","Cheffe de cuisine","Manager","ines@comptoirdumiam.fr"),("Hugo","Lambert","Serveur","Salarié","hugo@comptoirdumiam.fr")],
  "erwan@comptoirdumiam.fr","https://www.comptoirdumiam.fr",11)
asf=make_hub("asf","All Star Festival","Président","Président de l'association",
  [("f-prog","Programmation","#7209b7"),("f-bill","Billetterie festival","#f72585"),("f-secu","Sécurité et logistique","#4361ee"),("f-part","Partenaires","#fb8500"),("f-benev","Bénévoles","#8ac926"),("f-com","Communication","#4cc9f0")],
  [("f-tete","Tête d'affiche","#e0aaff","f-prog"),("f-scene","Scène et régie","#cdb4db","f-prog"),("f-early","Early bird","#ffafcc","f-bill"),("f-arena","Arena des Sables","#a2d2ff","f-secu"),("f-tle","Trichet Loué Energies","#ffb4a2","f-part"),
   ("f-rca","Radio RCA","#e5989b","f-part"),("f-miam","Comptoir du Miam","#ffd6a5","f-part"),("f-buvette","Pôle buvette","#d8f3dc","f-benev"),("f-reseaux","Réseaux sociaux clients","#bde0fe","f-com"),("f-lsvb","LSVB","#06d6a0","f-part")],
  [("Paul","Martin","Billetterie","Manager","paul@allstarfestival.fr"),("Sarah","Leroy","Programmatrice","Manager","sarah@allstarfestival.fr"),("Vincent","Morel","Sécurité","Salarié","v.morel@securiouest.fr"),("Julie","Moreau","Trésorière","Administrateur","julie@allstarfestival.fr")],
  "contact@allstarfestival.fr","https://www.allstarfestival.fr",23)

HUBS = {
 "hs": {"ctx": {"org":"demo-hs","hub":"Holy Shape","rang":"Dirigeant","poste":"Gérant"}, "data": hs},
 "lsvb": {"ctx": {"org":"demo-lsvb","hub":"Les Sables Vendée Basket","rang":"Administrateur","poste":"Responsable organisation des matchs"}, "data": lsvb},
 "miam": {"ctx": {"org":"demo-miam","hub":"Comptoir du Miam","rang":"Associé","poste":"Conseil et développement"}, "data": miam},
 "asf": {"ctx": {"org":"demo-asf","hub":"All Star Festival","rang":"Président","poste":"Président de l'association"}, "data": asf},
}
out = "window.DEMO_HUBS=" + json.dumps(HUBS, ensure_ascii=False) + ";\n"
open("/home/claude/maquette/demo-data.js", "w", encoding="utf-8").write(out)
for k,v in HUBS.items():
    d=v["data"]; print(k, len(d["projects"]), "salles+projets,", len(d["meetings"]), "réunions,", sum(len(m.get("todo",[])) for m in d["meetings"]), "tâches,", len(d["account"]["team"]), "fiches équipe")

# ---------- Contacts du téléphone (démo) et annuaire simulé (données fictives, marquées « démo ») ----------
ANN = [
 {"nom":"Trichet Loué Energies","raison":"TRICHET LOUE ENERGIES","secteur":"Énergie (électricité, gaz)","adresse":"Vendée (85)","dirigeants":[{"nom":"TRICHET","prenoms":"Marc","qualite":"Président"}],"cles":["trichet loue","tle","trichet loue energies"]},
 {"nom":"Radio RCA","raison":"RADIO RCA","secteur":"Information et communication","adresse":"Loire-Atlantique (44)","dirigeants":[],"cles":["radio rca","rca"]},
 {"nom":"Les Sables Vendée Basket","raison":"LES SABLES VENDEE BASKET (L S V B)","secteur":"Arts, spectacles et activités récréatives","adresse":"Les Sables-d'Olonne (85)","rna":"W853001654","dirigeants":[{"nom":"MOREAU","prenoms":"Julie","qualite":"Présidente"}],"cles":["lsvb","les sables vendee basket","sables vendee basket"]},
 {"nom":"Le Comptoir du Miam","raison":"LE COMPTOIR DU MIAM","secteur":"Hébergement et restauration","adresse":"Les Sables-d'Olonne (85)","dirigeants":[],"cles":["comptoir du miam","lecomptoirdumiam","comptoir miam"]},
 {"nom":"Agence Good Vibes","raison":"AGENCE GOOD VIBES","secteur":"Information et communication","adresse":"Vendée (85)","dirigeants":[],"cles":["agence good vibes","agencegoodvibes","good vibes"]},
 {"nom":"Prod Ouest","raison":"PROD OUEST","secteur":"Arts, spectacles et activités récréatives","adresse":"Nantes (44)","dirigeants":[{"nom":"CHEVALIER","prenoms":"Yann","qualite":"Gérant"}],"cles":["prod ouest","prodouest"]},
 {"nom":"Cabinet Fabre","raison":"CABINET FABRE EXPERTISE","secteur":"Activités spécialisées, scientifiques et techniques","adresse":"La Roche-sur-Yon (85)","dirigeants":[{"nom":"FABRE","prenoms":"Inès","qualite":"Gérante"}],"cles":["cabinet fabre","cabinet fabre expertise"]},
 {"nom":"Boulangerie Lemaire","raison":"BOULANGERIE LEMAIRE","secteur":"Industrie manufacturière","adresse":"Les Sables-d'Olonne (85)","dirigeants":[{"nom":"LEMAIRE","prenoms":"Antoine","qualite":"Gérant"}],"cles":["boulangerie lemaire","lemaire"]},
 {"nom":"Garage Dupuis","raison":"GARAGE DUPUIS ET FILS","secteur":"Commerce","adresse":"Olonne-sur-Mer (85)","dirigeants":[{"nom":"DUPUIS","prenoms":"Laurent","qualite":"Président"}],"cles":["garage dupuis","dupuis"]},
 {"nom":"Ocean Print","raison":"OCEAN PRINT","secteur":"Industrie manufacturière","adresse":"Vendée (85)","dirigeants":[{"nom":"GUERIN","prenoms":"Sarah","qualite":"Présidente"}],"cles":["ocean print","oceanprint"]},
 {"nom":"Vendée Traiteur","raison":"VENDEE TRAITEUR","secteur":"Hébergement et restauration","adresse":"Vendée (85)","dirigeants":[{"nom":"ROBIN","prenoms":"Paul","qualite":"Gérant"}],"cles":["vendee traiteur"]},
 {"nom":"Vendée Traiteur Événements","raison":"VENDEE TRAITEUR EVENEMENTS","secteur":"Hébergement et restauration","adresse":"Vendée (85)","dirigeants":[],"cles":["vendee traiteur"]},
 {"nom":"Sécuri'Ouest","raison":"SECURI OUEST","secteur":"Services administratifs et de soutien","adresse":"Vendée (85)","dirigeants":[{"nom":"MARTIN","prenoms":"Jérôme","qualite":"Gérant"}],"cles":["securi ouest","securiouest"]},
]
def vc(prenom,nom,tel="",mail="",org=""):
    return {"prenom":prenom,"nom":nom,"tels":[tel] if tel else [],"emails":[mail] if mail else [],"org":org,"src":"Démo"}
PRE = [
 vc("Marc","Trichet","02 51 00 11 22","m.trichet@tle.fr","Trichet Loué Energies"),
 vc("Anne","Roy","02 40 00 22 33","anne.roy@rca.fr","Radio RCA"),
 vc("Julie","Moreau","06 20 30 40 50","presidence@lsvb.fr"),
 vc("Sophie","Lefèvre","06 71 82 93 04","sophie@lecomptoirdumiam.fr"),
 vc("Claire","Dubois","06 55 66 77 88","claire@agencegoodvibes.fr"),
 vc("Yann","Chevalier","06 12 98 34 76","yann.chevalier@gmail.com"),
 vc("Inès","Fabre","02 51 33 44 55","","Cabinet Fabre"),
 vc("Antoine","Lemaire","06 40 50 60 70"),
 vc("Laurent","Dupuis","06 41 22 33 90","garage.dupuis@orange.fr"),
 vc("Sarah","Guérin","06 77 88 11 22","sarah@oceanprint.fr"),
 vc("Paul","Robin","06 61 72 83 94","","Vendée Traiteur"),
 vc("Jérôme","Martin","06 30 20 10 00"),
 vc("Maman","","06 00 00 00 01"),
 vc("Kevin","Foot","06 00 00 00 02"),
 vc("Didier","Plombier","06 00 00 00 03"),
 vc("Léa","Rousseau","06 33 21 87 65","lea.rousseau@gmail.com"),
 vc("Karim","Benali","06 45 12 78 90","karim.benali@gmail.com"),
 vc("Thomas","Girard","","lsvbtv@lsvb.fr"),
 vc("Nina","Petit","06 00 00 00 04","nina.p@hotmail.fr"),
 vc("Hugo","Lambert","","hugo@agencegoodvibes.fr"),
]
MORE = [vc("Vincent","Morel","06 52 63 74 85","v.morel@securiouest.fr"),vc("Babysitter","Chloé","06 00 00 00 05"),vc("Élodie","Garnier","06 23 45 67 89","elodie@oceanprint.fr"),vc("Tonton","Jacques","06 00 00 00 06")]
for c in PRE: c["id"]="c-"+(c["prenom"]+c["nom"]).lower().replace(" ","")
contacts = [dict(c, statut="nouveau", ajoute=iso(NOW)) for c in PRE]
for k in HUBS: HUBS[k]["data"]["contacts"] = contacts if k=="hs" else contacts[:6]
out = "window.DEMO_HUBS=" + json.dumps(HUBS, ensure_ascii=False) + ";\nwindow.DEMO_ANNUAIRE=" + json.dumps(ANN, ensure_ascii=False) + ";\nwindow.DEMO_VCARD=" + json.dumps(MORE, ensure_ascii=False) + ";\n"
open("/home/claude/maquette/demo-data.js", "w", encoding="utf-8").write(out)
print("contacts démo :", len(contacts), "+", len(MORE), "à importer ·", len(ANN), "entrées d'annuaire")

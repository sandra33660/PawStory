// Fiches éditoriales informatives, paraphrasées de sources vétérinaires primaires.
// Pas de diagnostic, de calendrier vaccin/dose, de prescription ni de triage automatisé.
export const sourcesCheckedOn='2026-12-22';
// Emergency phone numbers and published opening hours checked separately.
export const emergencySourcesCheckedOn='2026-12-30';
const links={
 ministry:{label:'Ministère de l’Agriculture — santé et bien-être',url:'https://agriculture.gouv.fr/comment-garder-son-animal-de-compagnie-en-bonne-sante-et-contribuer-son-bien-etre'},
 nac:{label:'Ministère de l’Agriculture — bien-être des NAC',url:'https://agriculture.gouv.fr/le-bien-etre-et-la-protection-des-nac-nouveaux-animaux-de-compagnie'},
 dog:{label:'AAHA, recommandations par étapes de vie canine (2019)',url:'https://www.aaha.org/resources/life-stage-canine-2019/life-stage-checklist/'},
 dogStages:{label:'AAHA — étapes canines, dépendantes de la race et du gabarit',url:'https://www.aaha.org/resources/life-stage-canine-2019/canine-life-stage-definitions/'},
 cat:{label:'AAHA / AAFP — recommandations félines par étape (2021)',url:'https://www.aaha.org/resources/2021-aaha-aafp-feline-life-stage-guidelines/life-stage-checklists/'},
 catStages:{label:'AAHA / AAFP — définitions des étapes félines',url:'https://www.aaha.org/resources/2021-aaha-aafp-feline-life-stage-guidelines/feline-life-stage-definitions/'},
 rabbit:{label:'UC Davis School of Veterinary Medicine — soins du lapin',url:'https://healthtopics.vetmed.ucdavis.edu/health-topics/exotics/rabbit-care'},
 guinea:{label:'UC Davis School of Veterinary Medicine — soins du cochon d’Inde',url:'https://healthtopics.vetmed.ucdavis.edu/health-topics/exotics/guinea-pig-care'},
 bird:{label:'UC Davis School of Veterinary Medicine — alimentation des oiseaux',url:'https://healthtopics.vetmed.ucdavis.edu/health-topics/exotics/healthy-shopping-guide-birds'},
 birdBehavior:{label:'UC Davis School of Veterinary Medicine — comportement et plumes des perroquets',url:'https://healthtopics.vetmed.ucdavis.edu/health-topics/exotics/feather-picking-parrots'},
 envt:{label:'École nationale vétérinaire de Toulouse — clinique des NAC',url:'https://envt.fr/services-cliniques-chuv/les-cliniques/la-clinique-des-nouveaux-animaux-de-compagnie-nac/medecine-nac/'},
};
const stage=(age,emoji,observe,questions,comfort)=>({age,emoji,sections:{'👀 À observer':observe,'🩺 À discuter avec le vétérinaire':questions,'💚 Vie quotidienne':comfort}});
export const guideData={
 'Chien':{emoji:'🐕',summary:'Les étapes varient selon le gabarit, la race et la santé. Le vétérinaire peut préciser le stade adapté à votre chien.',sources:[links.dog,links.dogStages,links.ministry],tranches:[
 stage('Chiot · croissance','🍼','Appétit, croissance, jeu, adaptation à la maison. Notez les changements ou inquiétudes.','Prévention adaptée, identification, alimentation de croissance, premières visites et socialisation. Demandez les échéances propres à votre animal.','Sécurisez son espace et proposez des découvertes positives et adaptées.'),
 stage('Jeune adulte','⚡','Évolution du poids, comportement à la maison et activité habituelle.','Poids cible, niveau d’effort, prévention et confort dentaire.','Activité et éducation adaptées au chien; variez les jeux et exploration.'),
 stage('Adulte','🌿','Appétit, mobilité, poids, comportement et changements dans les habitudes.','Bilan de prévention et entretien dentaire; ajustements éventuels à la routine.','Conservez des repères réguliers et un espace pour se reposer.'),
 stage('Senior · selon gabarit et état','🌸','Notez les changements de mobilité, de sommeil, de comportement ou d’appétit.','Confort, douleur, suivi de la santé et qualité de vie. Le vétérinaire décide de la fréquence et du contenu des bilans.','Aménagez la maison et adaptez les sorties à ce qu’il apprécie avec aisance.'),
 ]},
 'Chat':{emoji:'🐈',summary:'Repères AAHA/AAFP : chaton jusqu’à un an, jeune adulte 1–6 ans, adulte mature 7–10 ans, senior à partir de 11 ans. Ce sont des repères, pas des diagnostics.',sources:[links.cat,links.catStages,links.ministry],tranches:[
 stage('Chaton · moins de 1 an','🍼','Croissance, appétit, jeux, habitudes de litière.','Identification, alimentation de croissance, prévention, adaptation et premières visites.','Cachettes, griffoir et exploration sécurisée; interactions respectueuses.'),
 stage('Jeune adulte · 1–6 ans','⚡','Poids, habitudes alimentaires, jeu et litière.','Prévention et alimentation selon le mode de vie; confort dentaire.','Variez les jeux, les cachettes, les zones de repos et de grattage.'),
 stage('Adulte mature · 7–10 ans','🌿','Poids, appétit, toilettage, déplacements et habitudes de litière.','Évaluation individualisée du confort et du suivi préventif; signalez les changements.','Gardez les ressources faciles d’accès et des jeux permettant une activité adaptée.'),
 stage('Senior · 11 ans et plus','🌸','Moins de jeu ou de toilettage, changements de poids, soif, litière ou déplacements.','Évaluation du confort et de la qualité de vie; demandez un programme de visites adapté.','Facilitez l’accès au couchage, à l’eau et à la litière.'),
 ]},
 'Lapin':{emoji:'🐇',summary:'Le suivi d’un lapin demande une compétence NAC. Le stade dépend notamment de sa taille et de son état.',sources:[links.rabbit,links.nac,links.envt],tranches:[
 stage('Croissance / arrivée','🍼','Appétit, activité et habitudes de selles; apprenez à connaître sa routine.','Alimentation adaptée à l’âge, logement, prévention et examen dentaire auprès d’un vétérinaire NAC.','Préparez un espace sécurisé, des cachettes et des possibilités de mouvement.'),
 stage('Adulte','🌿','Appétit, poids, selles, mouvements et entretien du pelage.','Demandez comment surveiller le transit et les dents, et quelles mesures préventives conviennent.','Espace de mouvement, enrichissement et alimentation adaptée sous conseil vétérinaire.'),
 stage('Senior','🌸','Signalez les changements d’appétit, de poids ou de posture.','Confort, mobilité, dents et suivi individualisé.','Facilitez l’accès aux ressources sans forcer les déplacements.'),
 ]},
 'Cochon d’Inde':{emoji:'🐹',summary:'Les besoins alimentaires, sociaux et environnementaux sont propres à cette espèce. Faites préciser les étapes de vie par le vétérinaire NAC.',sources:[links.guinea,links.nac,links.envt],tranches:[
 stage('Jeune / arrivée','🍼','Appétit, activité, selles et adaptation; notez son poids habituel.','Alimentation propre à l’espèce, dont les besoins en vitamine C, environnement et soins préventifs.','Manipulation douce, cachettes et espace sécurisé.'),
 stage('Adulte','🌿','Évolution du poids, appétit, dents et comportement.','Confort buccal, alimentation, maintien du poids et suivi préventif adapté.','Enrichissement, possibilités de retrait et relations sociales appropriées.'),
 stage('Senior','🌸','Appétit, variations de poids, mobilité et changements de comportement.','Suivi du confort et de l’état général; demandez quand appeler en cas de changement.','Accès simple à l’eau, à la nourriture, aux cachettes et au repos.'),
 ]},
 'Oiseau de compagnie':{emoji:'🦜',summary:'Perroquet, perruche, canari et autres espèces ont des besoins très différents. Pas de tranche d’âge universelle; demandez un avis aviaire ou NAC.',sources:[links.bird,links.birdBehavior,links.nac,links.envt],tranches:[
 stage('Jeune / arrivée','🍼','Activité, appétit et comportement habituel.','Régime, logement et enrichissement adaptés à l’espèce; demandez une première visite.','Offrez des repères stables et des interactions selon les besoins de l’espèce.'),
 stage('Adulte','🌿','Appétit, activité, plumage et changements de comportement.','Alimentation, environnement sûr, suivi du poids et prévention avec un vétérinaire compétent.','Proposez des activités variées sans contraindre l’animal.'),
 stage('Âge avancé / suivi adapté','🌸','Signalez les variations d’activité, de posture, d’appétit ou de plumage.','Évaluation individualisée du confort et de l’environnement; clarifiez les signes qui justifient un appel rapide.','Adaptez les ressources et le repos au comportement habituel.'),
 ]},
 'Autre NAC':{emoji:'🦎',summary:'Pour une espèce non détaillée ici (reptile, furet, rongeur, poisson…), le référentiel doit être adapté par un vétérinaire compétent. Nous ne proposons pas de recommandations génériques risquées.',sources:[links.nac,links.envt],tranches:[
 stage('Quel que soit l’âge','🌿','Notez les repères habituels de l’animal et tout changement.','Précisez l’espèce exacte, l’âge estimé et les conditions de vie. Demandez un programme de soins et d’environnement propre à son espèce.','Suivez les recommandations individualisées pour ses conditions de vie.'),
 ]},
};
export const emergencySources={
 directory:{label:'Annuaire officiel des vétérinaires (France)',url:'https://www.veterinaire.fr/annuaires/trouver-un-veterinaire-pour-soigner-mon-animal'},
 guidance:{label:'Ordre national des vétérinaires — savoir reconnaître une urgence',url:'https://www.veterinaire.fr/je-suis-proprietaire-danimaux/fiches-pratiques/savoir-reconnaitre-une-urgence'},
 contacts:{label:'Ordre national des vétérinaires — contacts d’urgence',url:'https://www.veterinaire.fr/je-suis-proprietaire-danimaux/les-contacts-durgence'},
 poisons:[
  {name:'CNITV — VetAgro Sup',phone:'+33478871040',display:'04 78 87 10 40',hours:'8 h 30 à minuit, 7j/7 selon le site',url:'https://www.vetagro-sup.fr/recherche-expertise/centre-national-dinformations-toxicologiques-veterinaires-cnitv/'},
  {name:'CAPAE-Ouest — Oniris',phone:'+33240687740',display:'02 40 68 77 40',hours:'8 h 30 à minuit, tous les jours selon le site',url:'https://chuv.oniris-nantes.fr/accueil/centre-anti-poison'},
 ],
};
export function dialablePhone(value){
 const t=String(value??'').trim();
 if(!/^[+\d][\d\s().-]*$/.test(t))return null;
 const n=t.replace(/[^\d+]/g,'');
 return /^\+?\d{6,15}$/.test(n)?n:null;
}

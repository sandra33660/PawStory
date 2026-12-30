# 🐾 PawStory

Carnet de vie et de santé pour plusieurs animaux (Expo / React Native, Supabase).
L'accueil réunit les soins du jour et les souvenirs. Le journal gère dates, plusieurs photos, album et cartes à partager.
Les rappels, le poids et l'historique des soins sont consultables et exportables en PDF sur l'appareil.

## Développement

- Node 22, `npm ci`, `npm test`, `npm start` (Expo SDK 54).
- `npm run android` pour ouvrir sur Android; vérifier avec un build de développement EAS avant une release.
- `npx expo export --platform android --output-dir dist-ci` vérifie le bundle Android.
- L'intégration continue n'effectue **aucune publication**, aucune modification de project Supabase et ne nécessite aucun secret.

## Mise à niveau v1 → v2 (action manuelle, après revue)

Ce dépôt ne contient pas le schéma historique complet ni la configuration Supabase de production. Les migrations proposées sont **non appliquées**.
Avant toute release :
1. Sauvegarder la base et Storage; restaurer dans un projet Supabase de test sans données personnelles.
2. Examiner les tables existantes (`animals`, `journal_entries`, `health_reminders`), la colonne `due_date` et les politiques RPC/RLS existantes. La première migration adapte la date à `timestamptz`; revoir les valeurs anciennes provenant d'une date sans heure/fuseau. Vérifier les types `weight`, `repeat_every_days`, clés et relations.
3. Appliquer les cinq migrations SQL dans l’ordre **dans le projet de test uniquement**. Tester l'accès de deux comptes : chacun ne doit voir/modifier/supprimer que ses animaux, leurs souvenirs, rappels et photos.
4. Déployer la fonction Edge `delete-account` dans le projet de test, vérification JWT activée. Elle valide le jeton avec Supabase Auth; les secrets de service sont uniquement fournis au runtime Edge, jamais à l'app. Tester toutes les étapes (objets privés, lignes, Auth), puis une nouvelle tentative en cas d'échec.
5. Pour le stockage, le bucket `photos` devient privé. Fichiers v1 `<user.id>/...` conservés; l'app reconnaît les anciennes URLs publiques et crée des liens signés de durée limitée. Vérifier que tous les anciens objets appartiennent bien au bon compte. Un ancien client v1 ne peut plus lire ces URLs ni appeler son ancien RPC de suppression une fois la migration appliquée : coordonner la mise à jour des appareils et le changement serveur. Révoquer les anciens accès et examiner l'ancienne fonction `dynamic-action` (non versionnée), avant production.
6. Connecter impérativement un build de test au projet de test via les variables Expo `EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_ANON_KEY` (clé anon/publique). Copier `.env.example` vers `.env.local` pour le développement; aucune connexion de production n'est configurée par défaut. Aucune clé service_role ne doit être placée côté client.
7. Tester sur Android : inscription, reconnexion après relance, changement d'animal, création/édition/suppression de rappel, permission notifications et alarmes exactes, changement d'heure, redémarrage, achèvement d'un soin, poids, import de souvenir daté, retrait de photo, carte de partage, PDF, suppression de compte.
8. La propriétaire du projet devra approuver séparément une mise en production : sauvegarde, migrations, fonction Edge et version mobile coordonnée. **Ne pas appliquer directement en production à partir de cette PR.**

## Notes sur la fiabilité

- Rappels locaux : l'application programme les 60 prochaines alertes pertinentes sur l'appareil, puis les actualise lorsqu'elle revient au premier plan ou après une modification. La limite protège notamment les appareils iOS; si l'application n'est jamais rouverte au-delà des alertes programmées, les notifications ne se prolongent pas indéfiniment. Le carnet reste visible. Une notification locale nécessite les permissions et conditions du système; ce n'est pas un dispositif médical. Un soin avant son échéance avance la répétition à partir de l'échéance (pas de la date de prise), les soins terminés restent historisés.
- Les médicaments quotidiens reçoivent l'alerte du jour, pas une alerte redondante la veille. Les rappels plus espacés reçoivent une alerte J-1 quand possible.
- Le carnet PDF est généré localement, en texte uniquement et sans service payant. La fiche de santé reste distincte d'un avis vétérinaire.
- Journal : jusqu'à 5 photos par souvenir, cartes d'au plus 6 souvenirs à partager (prévisualisation explicite), pas de publication automatique sur réseau social.
- Le projet n'offre pas encore de calendrier de synchronisation multi-appareils par push serveur, mais les données de compte se synchronisent via Supabase; les notifications se réconcilient à chaque lancement.
- La version native mobile est la cible; une distribution web complète n'est pas incluse. Le dépôt pawstory-web sert séparément à la politique de confidentialité.

## Phase 2 — carnet privé, timeline et espace souvenir

- Coffre de documents vétérinaires : PDFs/JPEG/PNG (10 Mo maximum par fichier), titre, nature et date; validation de signature côté client, bucket privé, accès propriétaire et export manuel. Aucune URL publique. Aucun contrôle antivirus ou chiffrement de bout en bout n'est revendiqué; la configuration Supabase et les sauvegardes restent à surveiller. Les limites globales du plan de stockage peuvent évoluer.
- Timeline : événements, jalons, aventures, lieux libres facultatifs, filtres et tri chronologique. Les lieux ne figurent pas dans un livre photo sauf choix explicite. Aucun GPS ni publication automatique.
- Livre souvenir : PDF imprimable, 20 souvenirs / 40 photos maximum, généré sur le téléphone à partir de la sélection. Les fichiers sont redimensionnés pour limiter la mémoire et le poids; une action de partage est nécessaire. Le carnet santé reste un PDF texte distinct.
- Archive ou espace souvenir : choix volontaire et réversible depuis la fiche, conserve les données; suspend les rappels locaux et masque les souvenirs automatiques. Les archives sont cachées par défaut à la prochaine ouverture, mais peuvent être consultées depuis le sélecteur. Restaurer un profil ne réactive ni rappels ni souvenirs sans choix distinct. Si un autre appareil n'est jamais rouvert ou reste hors ligne, ses notifications locales anciennes ne peuvent pas être annulées à distance : rouvrir l’application sur ces appareils.
- Le contact vétérinaire saisi par l'utilisateur peut ouvrir l'application Téléphone. Ce n'est pas un annuaire ni une confirmation de disponibilité.

### Validation avant publication

1. Vérifier la concordance du schéma v1 réel avec les migrations proposées; les cinq migrations sont versionnées mais jamais appliquées au projet réel depuis GitHub.
2. Sur un projet Supabase de test sans données réelles : tester deux comptes, les fichiers de test, la suppression d'un fichier et la suppression du compte entier (photos et documents privés). Vérifier que les fichiers ne sont pas accessibles sans authentification ni depuis l’autre compte. Tester la suppression d'un stockage partiellement échouée et sa relance; vérifier les politiques et logs côté serveur. Les migrations v2 nécessitent un build client compatible.
3. Vérifier sur Android réel la sélection/export des PDF ou images, le rendu du livre photo, une reprise d’archive, l’annulation de toutes les notifications pour un animal, le maintien des rappels des autres, et la restauration explicitement en pause.
4. Mettre à jour la politique de confidentialité publique (dépôt pawstory-web), les mentions légales et le contact officiel, la région des données, les conditions d’usage et fiche store, avant toute annonce. Définir EXPO_PUBLIC_SUPPORT_EMAIL si approprié; jamais d'identifiants ou données réelles dans des exemples publics.
5. Les tests PostgreSQL de CI utilisent un schéma synthétique représentatif et des rôles/RLS effectifs. Ils ne testent pas la passerelle Auth, les URLs signées, les fichiers binaires ni une instance Supabase complète; ces tests d'intégration restent à effectuer en staging.
6. Prévoir un test d'accessibilité et des retours de quelques volontaires avant publication. Aucun abonnement serveur supplémentaire n'est requis pour les nouveautés, mais contrôler le quota Supabase. Se référer à ROADMAP.md pour les étapes suivantes.

## Phase 3 — découvertes, repères privés, guide et modèles photo

- **Sorties et lieux** : parcs, plages, hôtels pour voyageurs acceptant les animaux, pensions/garde d’animaux, restaurants et locations de vacances accueillant les animaux, et autres envies. Google Maps reçoit une requête qui distingue ces intentions ; OpenStreetMap ouvre la localité ou le repère sans filtre d’accueil des animaux. Saisie de ville/zone, liens de recherche ouverts par action explicite dans un service externe. Les liens ne ramènent aucun résultat ni avis dans PawStory; les autorisations sont à confirmer auprès du lieu (espèce, taille, terrasse, saison, frais, règles locales). Les favoris et notes appartiennent au compte, avec état « à vérifier », date et méthode de la vérification personnelle. Pas de collection publique ni de classement.
- **Mes aventures** : les lieux saisis dans les souvenirs sont listés; les coordonnées renseignées sont affichées sur un schéma privé, sans tuiles, trajet ou calcul de distance. Une ouverture individuelle dans OpenStreetMap affiche la vraie carte et transmet uniquement le libellé/repère choisi. Les coordonnées restent facultatives, effaçables, et jamais ajoutées aux images/PDF automatiquement. Un bouton facultatif demande la position approximative au premier plan; ni suivi permanent, ni géocodage automatique. Désactiver/refuser la permission n’empêche pas la saisie manuelle.
- **Sans API cartographique facturable** : liens HTTPS externes selon les [Maps URLs officiels](https://developers.google.com/maps/documentation/urls/get-started) (pas de clé/API/billing) et [permalinks OpenStreetMap](https://wiki.openstreetmap.org/wiki/Browse). Aucun backend Nominatim, aucune récupération de tuiles, aucun scraping; [politique Nominatim](https://operations.osmfoundation.org/policies/nominatim/). Le fournisseur externe applique sa politique de confidentialité et ses conditions. Le schéma local affiche au plus 100 repères, tous accessibles dans la liste.
- **Guide** : fiches par étapes et espèces, repères et questions à poser, avec sources AAHA/AAFP, Ministère de l’Agriculture et écoles vétérinaires. Anciennes listes de dosages/calendriers standardisées remplacées. Urgences France : numéro du vétérinaire choisi, [annuaire officiel](https://www.veterinaire.fr/annuaires/trouver-un-veterinaire-pour-soigner-mon-animal), [contacts de l’Ordre](https://www.veterinaire.fr/je-suis-proprietaire-danimaux/les-contacts-durgence), [CNITV](https://www.vetagro-sup.fr/recherche-expertise/centre-national-dinformations-toxicologiques-veterinaires-cnitv/) et [CAPAE-Ouest](https://chuv.oniris-nantes.fr/accueil/centre-anti-poison). Liens et horaires publiés vérifiés le 22/12/2026, disponibilité réelle non vérifiée. Aucune consultation, diagnostic, prise de rendez-vous ni traitement fournis. Le téléphone s’ouvre seulement sur action de l’utilisateur.
- **Souvenirs** : thèmes Sable, Nature et Minimal, mosaïque JPEG à prévisualiser et affiche photo PDF A4 (1 à 9 photos, légendes facultatives). La carte classique et le livre PDF restent disponibles. Les lieux ou coordonnées ne sont pas ajoutés aux affiches. Les vidéos ne sont pas incluses : il faut d'abord une preuve de compatibilité native, de compression et de contrôle de taille/stockage.

### Validation phase 3
- Ajouter la troisième migration après revue et test des deux premières, puis la quatrième migration additive pour la catégorie pensions/garde et la cinquième pour les limites MIME/taille des photos. Les anciens favoris `hotel` sont conservés sans reclassement automatique. La CI PostgreSQL teste les comptes fictifs, les règles RLS sur favoris / journal, la validation des coordonnées / vérifications, la suppression d’un compte et la conservation des données de l’autre. Aucun appel vers le vrai projet.
- Tester sur Android : permission localisation refusée/accordée, délai ou localisation désactivée, saisie/effacement des coordonnées, ouverture manuelle des liens Google Maps et OSM, favoris, vérification datée et absence de localisation dans les exports non autorisés; vérifier également les repères depuis un profil archivé explicitement ouvert.
- Tester cartes/mosaïque et affiche A4 imprimable (1, 4, 9 photos), lisibilité des légendes, retour de partage natif, lecteurs d’écran et affichage avec police agrandie. Les tests Node couvrent les constructions HTML et choix de données, pas le rendu PDF du téléphone.
- Revoir les liens et coordonnées vétérinaires avant chaque publication, faire relire les guides par un professionnel local; vérifier les informations store sur la location, les destinataires externes et la permission au premier plan, sans publier d’exemples personnels.

### Périmètre autour d’un centre
Rayons 5, 10, 25 (défaut), 50 ou 100 km. Le centre approximatif (position demandée une fois sur action ou coordonnées saisies) reste en mémoire de l’écran, effaçable; il n’est pas enregistré comme repère d’un lieu. La saisie de ville reste disponible sans permission. Google Maps reçoit une préférence de rayon dans son texte de recherche, sans garantie; OpenStreetMap centre une zone et un zoom approximatifs, sans filtre. Le filtre Mes lieux est calculé localement à vol d’oiseau à partir des coordonnées déjà enregistrées, trié par distance; les lieux sans repère restent dans un groupe séparé, jamais déclarés proches. Aucun envoi de centre sans ouverture volontaire de la carte.

## Prépublication : tests réels isolés
Voir [checklist de publication](docs/LAUNCH_READINESS.md). Le workflow staging instancie Supabase réel local avec baseline v1 synthétique et cinq migrations; il ne se connecte à aucun projet hébergé.

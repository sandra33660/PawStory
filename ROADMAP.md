# PawStory — feuille de route produit

## Implémenté dans la PR v2 (prépublication, ne pas annoncer comme déployé)
- [x] Profils multi-animaux, carnet santé, échéances, historique et poids.
- [x] Rappels locaux récurrents, annulation et vérification des notifications avec permissions.
- [x] Documents vétérinaires privés par animal (PDF/JPEG/PNG) : import, classement, export volontaire et suppression.
- [x] Historique de vie : jalons, aventures et lieux facultatifs saisis librement; filtres et tri chronologique.
- [x] Album, cartes de partage et livre photo PDF imprimable, généré localement.
- [x] Pause séparée des soins et souvenirs automatiques; espace souvenir/archives volontaire et réversible.
- [x] Tests de logique et CI bundle Android; tests SQL avec comptes fictifs (voir README).
- [x] Accès direct au numéro du vétérinaire choisi par l'utilisateur.

## Avant toute publication (priorité)
- [ ] Tester sur un projet Supabase séparé, deux comptes, vrai Storage et suppression de compte, sans données personnelles.
- [ ] Tester Android réel (permissions, redémarrage, soins, PDF et archivage), accessibilité, lecteurs d'écran, contrastes et tailles de texte; couverture iOS si prévu.
- [ ] Déployer les migrations et fonction Edge uniquement après revue/accord distincts, synchroniser la mise à jour de l’application et procédure de retour arrière.
- [ ] Mettre à jour politique publique, contact, mentions légales, description et visuels store, région et règles de conservation, consentement et export des données.
- [ ] Prévoir un petit groupe de testeurs consentants, retours d'usage et surveillance des quotas. Pas de nouvelle dépense ou service payant par défaut.

## Ensuite, selon les retours des utilisateurs
- [ ] Carte pet-friendly : commencer par des lieux enregistrés personnellement; concevoir l'accès aux sources ouvertes/licences, vérifier les horaires/règles et contrôler les coûts et la confidentialité. Pas de localisation permanente ni carte publique de promenades sans opt-in.
- [ ] Aventures : enrichir lieux, itinéraires enregistrés volontairement, notes pratiques et partage privé; ne jamais publier adresse ou coordonnées sensibles par défaut.
- [ ] Vidéos et partage : import volontaire de courtes vidéos, limite de taille/qualité, export via feuille de partage; mesurer mémoire/stockage. Ne pas bâtir un réseau social avant de valider le besoin. Suppression et portabilité indispensables.
- [ ] Guides espèce et âge : contenu relu et daté, liens vétérinaires fiables, personnalisation par profil sans diagnostic ni prescription. Le guide existant doit être vérifié avant lancement; proposer des questions à poser au vétérinaire plutôt que des traitements.
- [ ] Urgences : contacts vétérinaires choisis par l'utilisateur, liens officiels vérifiés par pays et territoire, affichage de la date de vérification, fallback d'appel quand disponible. Ne pas inventer numéros, disponibilité ou avis médical.
- [ ] Fiabilité multi-appareils et sauvegarde des exports : revoir limitations des notifications locales, quotas et préférences. Évaluer une option push côté serveur seulement après besoin confirmé / accord coût, sans données sensibles dans les payloads.

## Principe produit
Un compagnon n'est pas un flux à optimiser. Le journal est privé par défaut; l'utilisateur ouvre ses souvenirs quand il le souhaite, contrôle les notifications et le partage, y compris si son animal n'est plus là.

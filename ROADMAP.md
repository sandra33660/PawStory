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
- [x] Recherche de pistes pet-friendly via liens externes volontaires, adresses/favoris privés, catégories et vérification personnelle datée. Hôtels accueillant les voyageurs avec animaux séparés des pensions/garde ; locations de vacances et restaurants ont une recherche explicite, sans garantie d’accueil.
- [x] Repères d’aventure facultatifs, schéma privé et ouverture cartographique individuelle; géolocalisation ponctuelle opt-in, saisie manuelle.
- [x] Guides chien/chat/lapin/cochon d’Inde/oiseau/autres NAC avec sources vétérinaires, questions de consultation et contacts d’urgence publiés en France.
- [x] Thèmes de partage, mosaïque JPEG et affiche A4 photo PDF, export manuel.

## Avant toute publication (priorité)
- [ ] Tester sur un projet Supabase séparé, deux comptes, vrai Storage et suppression de compte, sans données personnelles.
- [ ] Tester Android réel (permissions, localisation sur action et refus, redémarrage, soins, fichiers/PDF, cartes et archives), accessibilité, lecteurs d'écran, contrastes et tailles de texte; couverture iOS si prévu.
- [ ] Déployer les migrations et fonction Edge uniquement après revue/accord distincts, synchroniser la mise à jour de l’application et procédure de retour arrière.
- [ ] Mettre à jour politique publique, contact, mentions légales, description et visuels store, région et règles de conservation, consentement et export des données.
- [ ] Prévoir un petit groupe de testeurs consentants, retours d'usage et surveillance des quotas. Pas de nouvelle dépense ou service payant par défaut.

## Ensuite, selon les retours des utilisateurs
- [ ] Carte pet-friendly avancée : le schéma privé et les liens externes sont implémentés. Évaluer seulement si utile un fond cartographique conforme à ses licences, sans API Nominatim publique comme backend ni carte publique de promenades. Les règles restent à confirmer auprès des lieux.
- [ ] Aventures avancées : les repères privés et lieux facultatifs sont implémentés. Évaluer les itinéraires enregistrés volontairement et un export de parcours distinct, sans suivi ni partage par défaut.
- [ ] Vidéos : les mosaïques et affiches photo sont prêtes à tester. Pour les vidéos, vérifier d’abord un pipeline d’import/export et compression sur Android réel, quota, lecture et suppression; ne pas afficher de fonctionnalité vidéo non testée. Pas de réseau social obligatoire.
- [ ] Guides espèce/âge : la refonte sourcée et non prescriptive est implémentée. Faire relire par un vétérinaire local, revalider dates et liens, compléter les espèces selon les besoins réels.
- [ ] Urgences : premiers contacts officiels France vérifiés et écran accessible. Revalider avant diffusion, étendre aux pays seulement avec sources nationales fiables; aucune disponibilité ni diagnostic automatique.
- [ ] Fiabilité multi-appareils et sauvegarde des exports : revoir limitations des notifications locales, quotas et préférences. Évaluer une option push côté serveur seulement après besoin confirmé / accord coût, sans données sensibles dans les payloads.

## Principe produit
Un compagnon n'est pas un flux à optimiser. Le journal est privé par défaut; l'utilisateur ouvre ses souvenirs quand il le souhaite, contrôle les notifications et le partage, y compris si son animal n'est plus là.

- [x] Rayon configurable, préférence dans les liens externes et périmètre réel des lieux privés géocodés, sans requête réseau de filtrage.
- [ ] Option future uniquement si souhaitée (pas de démarche actuelle), pour découvrir de nouveaux lieux strictement dans un rayon : évaluer la documentation officielle Geoapify Places API (https://apidocs.geoapify.com/docs/places/), filtre cercle/proximité et conditions éventuelles d’accueil des chiens, quota et attribution (https://www.geoapify.com/pricing/index.html), clé/proxy à protéger et limites à valider avant activation. Ne jamais présenter les tags incomplets comme garantie. Google Maps URLs ne documente pas de filtre de rayon (https://developers.google.com/maps/documentation/urls/get-started). Overpass Turbo permet un lien vers un éditeur avec requête préremplie (https://wiki.openstreetmap.org/wiki/Overpass_turbo/URL_Parameters), mais il n’est pas un parcours grand public et les instances publiques ne sont pas un backend d’application (https://dev.overpass-api.de/overpass-doc/en/preface/commons.html). Aucun fournisseur API ajouté dans cette version.

# PawStory Carnet+ — téléchargement de test Android

Cette branche `dot/pawstory-beta-carnet-safe` est une édition locale de démonstration, séparée du code à publier (`dot/pawstory-v2`). Elle n'utilise aucun compte réel, Supabase, stockage distant ni mot de passe. Les données fictives de départ sont modifiables et conservées sur le téléphone. Les notifications réelles sont intentionnellement désactivées. Les imports de fichiers, les cartes externes et le partage ne sont déclenchés que par vous. N'utilisez que des données/photos/documents fictifs dans cette version.

## Récupération
Le workflow GitHub Actions **PawStory Android beta (local demo)**, limité à cette branche et sans publication, produit l'artefact `PawStory-beta-Android`. Après connexion à GitHub, ouvrir le dernier run réussi du build APK, télécharger le ZIP et extraire `PawStory-CarnetAdapte.apk`. `SHA256.txt` permet de vérifier le téléchargement. L’artefact expire après 14 jours.

Sur Android : ouvrir l'APK extrait, autoriser temporairement l'installation depuis l'application utilisée pour l'ouvrir si Android le demande, vérifier le nom **PawStory Carnet+**, puis installer. Révoquer ensuite l'autorisation donnée à la source. Il s’agit d’un APK de test signé par un certificat Android Debug, pas d’une application Play Store. Vérifier la provenance du fichier; ne pas désactiver les protections si Android signale un blocage de sécurité.

Package séparé : `com.sandra33.pawstory.beta.carnet.safe`, compatible ARM64 et x86_64. Il n'écrase pas l'application principale. Les versions bêta ultérieures doivent conserver un certificat compatible pour permettre la mise à jour sans désinstallation.

## Ce qui peut être essayé
Navigation réelle des écrans PawStory, animaux, journal, rappels sans notifications, historique et poids, archives, documents et photos locales, favoris et repères, guide et contacts, export local et options de partage. Les fichiers sont stockés dans l’espace de l’application; le backup automatique Android est désactivé. Réinitialiser la démo restaure les exemples et supprime les ajouts locaux; désinstaller supprime aussi l'espace de l'application. Les fonctions de serveur (authentification, contrôle RLS en ligne, synchronisation, liens signés réels, notifications réelles) ne sont pas simulées comme des services en fonctionnement. Les liens externes nécessitent un accès réseau si vous les ouvrez.

Le build APK et le smoke test Android sont des vérifications séparées. Voir le résultat de chaque job avant de considérer un parcours testé. Tester ensuite manuellement les autres fonctionnalités sur téléphone, en particulier le rendu PDF, le partage et les autorisations.

Cette édition Carnet possède son propre espace local. Elle coexiste avec la bêta précédente sans modifier ni importer ses données. Ne désinstallez pas la première bêta pour comparer les interfaces.

Carnet+ embarque Inter et Lora (six fichiers statiques, licences OFL incluses) et a son propre package, sans modifier la première bêta ni Carnet. La police du système n’est pas utilisée pour le texte de l’application; exceptions: les dialogues du système Android, hors interface de PawStory.

PawStory Carnet Adapté est une installation séparée qui réserve automatiquement la zone des barres système (gestes ou trois boutons). Elle ne remplace ni n'importe les données des éditions précédentes.

PawStory Carnet Lieux : édition de démonstration indépendante (package com.sandra33.pawstory.beta.carnet.places), distingue hôtels pour voyageurs et pensions d’animaux. Requêtes de carte explicites; résultats et accueil restent à confirmer. N’efface aucune autre édition.

PawStory Carnet Rayon (package com.sandra33.pawstory.beta.carnet.radius) : réglage 5/10/25/50/100 km (25 par défaut), centre éphémère, rayon indicatif des recherches externes, distances locales exactes à partir des coordonnées enregistrées. Les exemples proches/éloignés sont entièrement fictifs autour des coordonnées 44.837, -0.579 ; aucun lieu réel n’est recommandé. Aucun enregistrement ou transfert du centre sans action volontaire.

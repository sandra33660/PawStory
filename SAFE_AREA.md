# Zones système et champs Android

PawStory utilise une seule SafeAreaProvider + SafeAreaView à la racine (haut, bas, gauche, droite, selon les insets de chaque fenêtre). Aucun test par fabricant ni compensation par hauteur fixe; le mode bord-à-bord est explicite et les insets du système sont mesurés. La barre d'onglets se trouve dans cette zone et le contenu défile dans son propre espace. Pendant la saisie, la barre d'onglets est masquée et le bas n'est pas ajouté une deuxième fois au clavier; Android redimensionne sa fenêtre, iOS ajuste ses ScrollView/KeyboardAvoidingView. Le retour du clavier restaure les insets et les onglets.

Les indications de champs vides sont des textes Inter non interactifs et hors de l'arbre d'accessibilité, en plus du vrai champ natif qui fournit le libellé accessible et reçoit la saisie. Elles disparaissent dès que le champ est rempli. Aucun typeface Samsung n'est utilisé pour les indications de PawStory; les dialogues et clavier du système restent contrôlés par l'appareil.

La version actuelle reste en orientation portrait (configuration existante). Les quatre bords sont toutefois gérés également si l'environnement change. La validation Android porte sur les modes gestes et trois boutons; iOS et les modèles réels doivent être vérifiés avant publication.

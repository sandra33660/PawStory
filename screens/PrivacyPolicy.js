import React from 'react';
import { View, ScrollView, TouchableOpacity, Linking, Alert } from 'react-native';
import { Text } from '../components/Typography';
import globalStyles from '../styles/global';
import { colors } from '../constants/colors';

export default function PrivacyPolicy({ onBack }) {
  const contact=process.env.EXPO_PUBLIC_SUPPORT_EMAIL||'sandrabrun1103@gmail.com';
  const publicPolicy=process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL;
  const deletionUrl=process.env.EXPO_PUBLIC_ACCOUNT_DELETION_URL;
  const open=async url=>{try{await Linking.openURL(url);}catch{Alert.alert('Lien indisponible','Réessayez depuis votre navigateur.');}};
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[globalStyles.header, { backgroundColor: colors.primary }]}>
        <TouchableOpacity onPress={onBack}
          style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, padding: 8, paddingHorizontal: 14, marginBottom: 12 }}>
          <Text style={{ color: 'white', fontSize: 14 }}>← Retour</Text>
        </TouchableOpacity>
        <Text accessibilityRole="header" style={globalStyles.headerTitle}>Politique de confidentialité</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24 }}>
        <Text style={{ fontSize: 12, color: colors.textLight, marginBottom: 24 }}>PawStory · projet de politique pour la version 2</Text>

        {[
          ['1. Responsable du traitement', 'PawStory est édité par Sandra Brun, responsable du traitement. Le service est destiné aux propriétaires adultes d’animaux. Contact : '+contact],
          ['2. Données et finalités', 'Pour ouvrir un compte et utiliser le carnet, votre adresse email et un identifiant de compte sont nécessaires. Sans eux, les fonctions synchronisées ne sont pas accessibles. Vous choisissez les informations relatives à vos animaux : profil, vétérinaire, historique des soins et du poids, rappels, journal, photos, documents vétérinaires, préférences d’archive, lieux et notes. Ne transmettez que les informations nécessaires au carnet animal, sans données de santé humaines ni données de tiers sans autorisation.'],
          ['3. Bases légales', 'La fourniture du service demandé (article 6.1.b du RGPD) justifie la gestion du compte et la conservation des données que vous choisissez d’ajouter à votre carnet. La sécurité, la prévention des abus et le dépannage reposent sur l’intérêt légitime à protéger le service et ses utilisateurs (article 6.1.f). Le respect de nos obligations légales, notamment pour vos droits et les incidents de données, relève de l’article 6.1.c. La lecture ponctuelle de la position est facultative et nécessite votre choix explicite : vous pouvez toujours utiliser la saisie manuelle. Si un traitement repose sur votre consentement, vous pouvez le retirer à tout moment.'],
          ['4. Permissions et partage', 'Vous choisissez vos photos et documents dans le sélecteur système, sans accès global à votre galerie. Les alertes locales sont facultatives. Votre téléphone peut fournir une position précise : elle n’est demandée qu’au clic, sans suivi arrière-plan, puis ses coordonnées sont arrondies à trois décimales. Le centre de recherche reste sur cet écran ; un repère de journal ou de lieu est enregistré seulement si vous validez la fiche. Vous pouvez saisir un lieu ou des coordonnées manuellement ou ne rien préciser. Vous pouvez retirer les autorisations dans les réglages du téléphone. Ouvrir volontairement Google Maps ou OpenStreetMap lui transmet la recherche ou le repère selon ses propres règles. Aucun partage automatique des souvenirs ; les exports sont transmis uniquement sur votre action.'],
          ['5. Destinataires et transferts', 'Notre prestataire technique Supabase traite les données nécessaires à l’hébergement, à l’authentification et au stockage. Certaines opérations de support, sous-traitance et infrastructure peuvent impliquer des transferts hors de l’Espace économique européen : leur encadrement contractuel et les garanties applicables doivent être confirmés avant la diffusion de cette version. PawStory n’intègre pas de publicité ni de mesure d’audience. Aucun commerce de vos données. Les personnes auxquelles vous envoyez vous-même des exports les reçoivent sous votre contrôle.'],
          ['6. Conservation et suppression', 'Règles retenues pour la version 2 : conserver les données tant que le compte est utilisé ou jusqu’à votre demande d’effacement. Prévoir un avertissement avant toute suppression pour 24 mois d’inactivité, avec possibilité de garder le compte et d’exporter les données. La suppression pour inactivité n’est pas actuellement automatisée. Les sauvegardes doivent être chiffrées, renouvelées et expirées sous 30 jours maximum ; ce dispositif doit être vérifié avant lancement. Certaines données pourront être conservées le temps qu’impose une obligation légale, si applicable, avec accès limité.'],
          ['7. Vos droits (RGPD)', 'Vous pouvez demander l’accès à vos données, leur rectification, leur effacement, leur portabilité et, selon les conditions prévues par le RGPD, la limitation du traitement, l’opposition et le retrait d’un éventuel consentement. Vous pouvez également définir des directives sur le devenir de vos données après votre propre décès (article 85 de la loi Informatique et Libertés). Contactez '+contact+'. Une réponse est apportée en principe dans un délai d’un mois. Ne transmettez jamais votre mot de passe ni votre code de connexion. Vous pouvez adresser une réclamation à la CNIL (www.cnil.fr).'],
          ['8. Suppression du compte', 'Depuis Profil, vous pouvez demander la suppression de votre compte. L’application ne confirme la suppression que sur réponse réussie du serveur, sinon elle invite à réessayer ou demander de l’aide. Sans accès à l’application, utilisez la page de suppression ou contactez '+contact+'. Les copies déjà exportées ou partagées hors PawStory ne sont pas sous le contrôle de l’application.'],
        ].map(([title, text]) => (
          <View key={title} style={{ marginBottom: 20 }}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: colors.textDark, marginBottom: 6 }}>{title}</Text>
            <Text style={{ fontSize: 13, color: colors.textMedium, lineHeight: 20 }}>{text}</Text>
          </View>
        ))}
        <TouchableOpacity accessibilityRole="link" onPress={()=>open('https://www.cnil.fr/')} style={{padding:12}}><Text style={{color:colors.primary}}>CNIL · informations et réclamation</Text></TouchableOpacity>
        {!!publicPolicy&&<TouchableOpacity accessibilityRole="button" onPress={()=>open(publicPolicy)} style={{padding:12}}><Text style={{color:colors.primary,fontWeight:'600'}}>Consulter la politique en ligne</Text></TouchableOpacity>}
        {!!deletionUrl&&<TouchableOpacity accessibilityRole="button" onPress={()=>open(deletionUrl)} style={{padding:12}}><Text style={{color:colors.primary,fontWeight:'600'}}>Demander la suppression sans ouvrir de compte</Text></TouchableOpacity>}
      </ScrollView>
    </View>
  );
}

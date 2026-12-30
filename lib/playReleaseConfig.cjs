const PLAY_PACKAGE='com.sandra33660.pawstory';
const positiveCode=v=>typeof v==='string'&&/^[1-9][0-9]*$/.test(v)&&Number.isSafeInteger(Number(v))&&Number(v)<=2100000000;
function publicSupabaseKey(key) {
  if(typeof key!=='string') return false;
  if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true;
  try {
    const parts=key.split('.');
    return parts.length===3&&JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8')).role==='anon';
  }catch{return false;}
}
function checkedPlayVersion(env) {
  const prior=env.PAWSTORY_PLAY_MAX_VERSION_CODE, next=env.PAWSTORY_PLAY_VERSION_CODE;
  if (!positiveCode(prior)||!positiveCode(next)||Number(next)<=Number(prior)) throw Error('Version Play non confirmée : renseignez le plus grand versionCode déjà utilisé dans cette fiche et un code supérieur.');
  if (env.PAWSTORY_PLAY_UPLOAD_CERT_VERIFIED!=='1') throw Error('Vérifier le certificat de la clé upload de la fiche existante avant un build Play.');
  if (!/^https:\/\/[^\s]+\.supabase\.co$/.test(env.EXPO_PUBLIC_SUPABASE_URL||'')||!publicSupabaseKey(env.EXPO_PUBLIC_SUPABASE_ANON_KEY)) throw Error('Configuration Supabase publique validée requise pour le test fermé.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.EXPO_PUBLIC_SUPPORT_EMAIL||'')) throw Error('Adresse officielle de support requise.');
  if (env.EXPO_PUBLIC_PRIVACY_POLICY_URL!=='https://sandra33660.github.io/pawstory-web/privacy.html'||env.EXPO_PUBLIC_ACCOUNT_DELETION_URL!=='https://sandra33660.github.io/pawstory-web/delete-account.html'||env.PAWSTORY_PLAY_WEB_POLICY_VERIFIED!=='1') throw Error('Publier et vérifier les deux pages web avec le propriétaire avant le build Play.');
  return Number(next);
}
module.exports={PLAY_PACKAGE,checkedPlayVersion};

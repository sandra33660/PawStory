// Only the explicitly selected Play build may consume an owner-confirmed version code.
// No account credentials, Play secrets or Supabase service keys are used here.
const {checkSupabaseConfig}=require('./lib/supabaseConfig.cjs');
const { checkedPlayVersion } = require('./lib/playReleaseConfig.cjs');
module.exports = ({ config }) => {
  const production=process.env.PAWSTORY_PLAY_BUILD==='1'||process.env.EAS_BUILD_PROFILE==='production'||process.env.EXPO_PUBLIC_PAWSTORY_PLAY_BUILD==='1';
  const state=checkSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL,process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,{production});
  if(state==='invalid')throw Error('Configuration Supabase non autorisée : utilisez une origine de projet exacte et une clé publique/anon.');
  if(!production)return config;
  return { ...config, android: { ...config.android, versionCode: checkedPlayVersion(process.env) } };
};

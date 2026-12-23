const {withAndroidManifest}=require('@expo/config-plugins');
module.exports=function(config){
 if(process.env.PAWSTORY_SYNTHETIC_ANDROID!=='1'||process.env.EXPO_PUBLIC_SUPABASE_URL!=='http://10.0.2.2:54321'||config.android?.package!=='com.sandra33.pawstory.staging.local')
  throw Error('This cleartext configuration is for an isolated Android emulator only.');
 return withAndroidManifest(config,c=>{
  const app=c.modResults.manifest.application[0];
  app.$['android:usesCleartextTraffic']='true';
  app.$['android:allowBackup']='false';
  return c;
 });
};

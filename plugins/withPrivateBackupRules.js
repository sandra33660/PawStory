const {withAndroidManifest,withDangerousMod}=require('@expo/config-plugins');
const fs=require('node:fs/promises'),path=require('node:path');
const domains=['root','file','database','sharedpref','external','device_root','device_file','device_database','device_sharedpref'];
const exclusions=domains.map(d=>'    <exclude domain="'+d+'" path="." />').join('\n');
module.exports=function(config){
 config=withAndroidManifest(config,c=>{
  const app=c.modResults.manifest.application[0];
  app.$['android:allowBackup']='false';
  app.$['android:fullBackupContent']='@xml/pawstory_backup_rules';
  app.$['android:dataExtractionRules']='@xml/pawstory_data_extraction_rules';
  return c;
 });
 return withDangerousMod(config,['android',async c=>{
  const dir=path.join(c.modRequest.platformProjectRoot,'app','src','main','res','xml');
  await fs.mkdir(dir,{recursive:true});
  await fs.writeFile(path.join(dir,'pawstory_backup_rules.xml'),'<?xml version="1.0" encoding="utf-8"?>\n<full-backup-content>\n'+exclusions+'\n</full-backup-content>\n');
  await fs.writeFile(path.join(dir,'pawstory_data_extraction_rules.xml'),'<?xml version="1.0" encoding="utf-8"?>\n<data-extraction-rules>\n  <cloud-backup>\n'+exclusions+'\n  </cloud-backup>\n  <device-transfer>\n'+exclusions+'\n  </device-transfer>\n</data-extraction-rules>\n');
  return c;
 }]);
};

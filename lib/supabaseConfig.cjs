// Shared build-time and React Native validation. Not an authentication check: Supabase
// verifies tokens server-side. This avoids embedding/using service credentials and
// rejects accidental or disguised endpoint origins. No credentials in this source.
const PAWSTORY_PROD_ORIGIN='https://bkpfezreeqilupdnroac.supabase.co';
const localOrigins=new Set(['http://127.0.0.1:54321','http://localhost:54321','http://10.0.2.2:54321']);
const hostedOrigin=/^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.supabase\.co$/;
function validSupabaseOrigin(url,{production=false}={}) {
  if(typeof url!=='string'||url!==url.trim())return false;
  if(production)return url===PAWSTORY_PROD_ORIGIN;
  return hostedOrigin.test(url)||localOrigins.has(url);
}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function payloadJson(part) {
  if(!/^[A-Za-z0-9_-]+$/.test(part)||part.length%4===1)throw Error('Invalid JWT payload');
  let bits=0,n=0,bytes='';
  for(const char of part){bits=(bits<<6)|alphabet.indexOf(char);n+=6;if(n>=8){n-=8;bytes+=String.fromCharCode((bits>>n)&255);}}
  return JSON.parse(bytes);
}
function publicSupabaseKey(key) {
  if(typeof key!=='string'||key!==key.trim())return false;
  if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return true;
  try {
    const parts=key.split('.');
    return parts.length===3&&parts.every(p=>/^[A-Za-z0-9_-]+$/.test(p))&&payloadJson(parts[1]).role==='anon';
  }catch{return false;}
}
function checkSupabaseConfig(url,key,options={}) {
  if(!url&&!key)return 'missing';
  return validSupabaseOrigin(url,options)&&publicSupabaseKey(key)?null:'invalid';
}
module.exports={PAWSTORY_PROD_ORIGIN,validSupabaseOrigin,publicSupabaseKey,checkSupabaseConfig};

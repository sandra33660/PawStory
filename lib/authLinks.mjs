export const authConfirmRedirect='pawstory://auth/confirm';
export const authRecoveryRedirect='pawstory://auth/recovery';
export const recoveryMarker='pawstory-recovery-pending';
export function parseAuthCallback(raw){
 if(typeof raw!=='string'||raw.length>4096)return null;
 let url;try{url=new URL(raw);}catch{return null;}
 if(url.protocol!=='pawstory:'||url.hostname!=='auth'||!['/confirm','/recovery'].includes(url.pathname)||url.username||url.password||url.port)return null;
 if(url.hash||url.searchParams.has('access_token')||url.searchParams.has('refresh_token')||url.searchParams.has('error')||url.searchParams.has('error_code'))throw Error('Lien expiré ou non valide. Demandez un nouveau message.');
 const code=url.searchParams.get('code');
 if(!code||code.length>1024||url.searchParams.getAll('code').length!==1||!/^[A-Za-z0-9._~-]+$/.test(code))throw Error('Lien expiré ou non valide. Demandez un nouveau message.');
 return {code,recovery:url.pathname==='/recovery'};
}

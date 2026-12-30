import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods':'POST, OPTIONS' };
const json = (body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json'}});
Deno.serve(async req=>{
  if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
  if(req.method!=='POST')return json({error:'Method not allowed'},405);
  const auth=req.headers.get('Authorization');
  if(!auth?.startsWith('Bearer '))return json({error:'Unauthorized'},401);
  const url=Deno.env.get('SUPABASE_URL'),anon=Deno.env.get('SUPABASE_ANON_KEY'),serviceKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!anon||!serviceKey)return json({error:'Configuration error'},500);
  const caller=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await caller.auth.getUser(auth.slice(7));
  if(authError||!user)return json({error:'Unauthorized'},401);
  const service=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
  // Never trust a user id supplied by the request. Files are restricted to the verified caller's prefix.
  async function listFiles(bucket:ReturnType<typeof service.storage.from>,prefix:string):Promise<string[]> {
    const paths:string[]=[];
    for(let offset=0;;offset+=100){
      const {data,error}=await bucket.list(prefix,{limit:100,offset,sortBy:{column:'name',order:'asc'}});
      if(error)throw error;
      for(const entry of data||[]){const path=prefix+'/'+entry.name;if(entry.id)paths.push(path);else paths.push(...await listFiles(bucket,path));}
      if(!data||data.length<100)break;
    }
    return paths;
  }
  try {
    // Durable, idempotent fence. On a partial failure do not re-enable the account:
    // verified users can retry this endpoint, but no stale access token can add data.
    const {error:beginError}=await service.rpc('begin_pawstory_deletion',{p_user_id:user.id});
    if(beginError)throw beginError;
    for(const name of ['photos','health-documents']){
      const bucket=service.storage.from(name);
      const paths=await listFiles(bucket,user.id);
      for(let i=0;i<paths.length;i+=100){const {error}=await bucket.remove(paths.slice(i,i+100));if(error)throw error;}
      if((await listFiles(bucket,user.id)).length)throw new Error('Storage cleanup not confirmed');
    }
    const {error:dbError}=await service.rpc('delete_pawstory_data',{p_user_id:user.id});
    if(dbError)throw dbError;
    const {error:deleteError}=await service.auth.admin.deleteUser(user.id);
    if(deleteError)throw deleteError;
    return json({deleted:true});
  }catch(error){console.error('PawStory delete-account failed',error instanceof Error?error.name:'unknown');return json({error:'Suppression non confirmée. Réessayez.'},500);}
});

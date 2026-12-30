export function checkFileLength(size,limit){
 if(!Number.isSafeInteger(limit)||limit<1)throw Error('Limite invalide.');
 if(size!=null&&(!Number.isFinite(size)||size<0))throw Error('Taille de fichier inconnue.');
 if(size!=null&&size>limit)throw Error('Fichier trop volumineux (10 Mo maximum).');
}
// A browser upload may omit Content-Length, or supply an inaccurate one. Cap
// the stream before accumulating a large buffer; cancel consumption immediately.
export async function boundedResponseBytes(response,limit){
 if(!response.ok)throw Error('Impossible de lire le fichier.');
 const header=response.headers?.get?.('content-length');
 if(header!=null&&header!==''){const n=Number(header);if(Number.isFinite(n))checkFileLength(n,limit);}
 if(response.body?.getReader){
   const reader=response.body.getReader(),chunks=[];let total=0;
   try{
     while(true){const {done,value}=await reader.read();if(done)break;
       total+=value.byteLength;checkFileLength(total,limit);chunks.push(value);
     }
   }catch(e){try{await reader.cancel();}catch{}throw e;}finally{try{reader.releaseLock();}catch{}}
   const result=new Uint8Array(total);let offset=0;
   for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}
   return result;
 }
 if(typeof response.blob==='function'){
   const blob=await response.blob();checkFileLength(blob.size,limit);
   return new Uint8Array(await blob.arrayBuffer());
 }
 throw Error('Impossible de vérifier la taille du fichier sur cet appareil.');
}

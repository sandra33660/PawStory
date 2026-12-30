export const photoLimit=10*1024*1024;
const signature=(bytes,offset,ascii)=>[...ascii].every((ch,i)=>bytes[offset+i]===ch.charCodeAt(0));
export function classifyPhoto(bytes,reportedType){
 if(!(bytes instanceof Uint8Array)||!bytes.length)throw Error('Photo vide ou illisible.');
 if(bytes.length>photoLimit)throw Error('Photo trop volumineuse (10 Mo maximum).');
 let mime;
 if(bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff)mime='image/jpeg';
 else if([137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b))mime='image/png';
 else if(signature(bytes,0,'RIFF')&&signature(bytes,8,'WEBP'))mime='image/webp';
 else if(bytes.length>=16&&signature(bytes,4,'ftyp')){
   const brand=String.fromCharCode(...bytes.slice(8,12));
   const boxSize=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(0);
   if(boxSize>=16&&boxSize<=bytes.length){
     const brands=[brand];for(let i=16;i+4<=Math.min(boxSize,256);i+=4)brands.push(String.fromCharCode(...bytes.slice(i,i+4)));
     if(brands.some(x=>['avif','avis'].includes(x)))throw Error('Format AVIF non pris en charge.');
     if(brands.some(x=>['heic','heix','hevc','hevx','heis','hevm','hevs'].includes(x)))mime='image/heic';
     else if(brands.some(x=>['mif1','msf1','heif'].includes(x)))mime='image/heif';
   }
 }
 if(!mime)throw Error('Format photo non accepté (JPEG, PNG, WebP ou HEIF).');
 const compatibleHeif=['image/heic','image/heif'].includes(mime)&&['image/heic','image/heif'].includes(reportedType);
 if(reportedType&&reportedType!=='application/octet-stream'&&reportedType!==mime&&!compatibleHeif)throw Error('Le type de la photo ne correspond pas à son contenu.');
 return {mimeType:mime,extension:mime==='image/jpeg'?'jpg':mime.split('/')[1],size:bytes.length};
}

// Supabase paths may be stored as plain paths or legacy public/signed URLs.
// Never reinterpret an arbitrary http URL as a file; reject segments which can
// change traversal semantics. Legacy UUID and generated filenames remain supported.
export function photoPath(value) {
  if(typeof value!=='string'||!value.trim()||value.length>2048)return null;
  let path=value;
  if(/^https?:\/\//i.test(path)){
    const match=path.match(/^https?:\/\/[^/?#]+\/storage\/v1\/object\/(?:public|sign|authenticated)\/photos\/([^?#]+)(?:[?#].*)?$/i);
    if(!match)return null;
    try{path=decodeURIComponent(match[1]);}catch{return null;}
  }
  if(path.includes('\\')||/[\u0000-\u001f\u007f]/.test(path)||path.includes('%')||path.startsWith('/')||path.split('/').some(s=>!s||s==='.'||s==='..'))return null;
  return path;
}
export function photoPaths(row){
 const values=[row?.photo_url,...(Array.isArray(row?.photo_paths)?row.photo_paths:[])];
 return [...new Set(values.map(photoPath).filter(Boolean))];
}
export function safeUnreferencedPhotos(values,userId,rows){
 if(typeof userId!=='string'||!userId||userId.includes('/'))throw Error('Compte invalide.');
 const used=new Set(rows.flatMap(photoPaths));
 return [...new Set(values.map(photoPath).filter(p=>p&&p.startsWith(userId+'/')&&!used.has(p)))];
}

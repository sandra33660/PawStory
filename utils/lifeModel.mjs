export const documentKinds=['Ordonnance','Facture vétérinaire','Résultats / analyses','Carnet / certificat','Autre'];
export const timelineKinds=['Souvenir','Adoption','Anniversaire','Première fois','Balade / aventure','Étape de vie'];
export const documentLimit=10*1024*1024;
const fileTypes={
  'application/pdf': {extension:'pdf',magic:[0x25,0x50,0x44,0x46,0x2d]},
  'image/jpeg':{extension:'jpg',magic:[0xff,0xd8,0xff]},
  'image/png':{extension:'png',magic:[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]},
};
export function classifyDocument(bytes,reportedType){
  if(!(bytes instanceof Uint8Array)||!bytes.length)throw Error('Fichier vide ou illisible.');
  if(bytes.length>documentLimit)throw Error('Fichier trop volumineux (10 Mo maximum).');
  const resolved=Object.entries(fileTypes).find(([,type])=>type.magic.every((b,i)=>bytes[i]===b));
  if(!resolved)throw Error('Format non accepté. Choisissez un PDF, une photo JPEG ou PNG.');
  if(reportedType && reportedType!=='application/octet-stream' && reportedType!==resolved[0])throw Error('Le type du fichier ne correspond pas à son contenu.');
  return {mimeType:resolved[0],extension:resolved[1].extension,size:bytes.length};
}
export function normalizeDocName(value,extension){
 const clean=String(value||'document').split(/[\\/]+/).pop().replace(/[\\/\u0000-\u001f\u007f]+/g,' ').replace(/[^\p{L}\p{N} ._()-]/gu,' ').trim().slice(0,100).replace(/^\.+/,'').trim();
 const stem=clean.replace(/\.(pdf|jpg|jpeg|png)$/i,'').trim()||'document';
 return stem+'.'+extension;
}
export function canScheduleCare(animal){return !!animal&&!animal.archived_at&&!animal.care_paused;}
export function allowSurpriseMemory(animal){return !!animal&&!animal.archived_at&&!animal.hide_memories;}
export function archivePatch(mode,now=new Date()){
 if(mode!=='archive'&&mode!=='memorial')throw Error('Mode d’archive invalide.');
 return {archived_at:now.toISOString(),archive_mode:mode,care_paused:true,hide_memories:true};
}
export function restorePatch(){return {archived_at:null,archive_mode:null,care_paused:true,hide_memories:true};}
export function groupTimeline(entries,ascending=false){
 const rows=[...entries].sort((a,b)=>{
   const d=String(a.entry_date||'').localeCompare(String(b.entry_date||''));
   return ascending?(d||String(a.id).localeCompare(String(b.id))):(-d||String(b.id).localeCompare(String(a.id)));
 });
 const result=[];
 for(const entry of rows){
   const month=String(entry.entry_date||'').slice(0,7)||'Sans date';
   if(!result.length||result[result.length-1].month!==month)result.push({month,entries:[]});
   result[result.length-1].entries.push(entry);
 }
 return result;
}
export function normalizeEntryKind(value){return timelineKinds.includes(value)?value:'Souvenir';}
export const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export function memoryBookHtml(animalName,entries,{includeLocation=false}={}){
 const safeImage=data=>typeof data==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data);
 const pages=entries.map(e=>`<section class="memory"><h2>${escapeHtml(e.title||'Souvenir')}</h2><p class="meta">${escapeHtml(e.entry_date)} • ${escapeHtml(normalizeEntryKind(e.event_kind))}${includeLocation&&e.location_label?' • '+escapeHtml(e.location_label):''}</p><p class="text">${escapeHtml(e.content||'')}</p><div class="photos">${(e.images||[]).filter(safeImage).map(src=>'<img alt="Photo du souvenir" src="'+src+'">').join('')}</div></section>`).join('');
 return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><style>@page{size:A4;margin:16mm}body{font-family:Georgia,serif;color:#3a2e26;background:#fff;margin:0}header{text-align:center;border-bottom:2px solid #c9ab91;margin-bottom:24px;padding-bottom:24px}h1{font-size:30px;margin:12px 0}h2{font-size:22px;margin:0 0 8px}p.meta{color:#755943;font-size:13px;margin:6px 0 12px}.memory{break-before:page;page-break-before:always}.photos{display:flex;flex-wrap:wrap;gap:12px}.photos img{width:46%;height:220px;object-fit:contain;break-inside:avoid}.text{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55}.cover{padding:80px 10px 0;text-align:center}footer{font-size:11px;color:#755943;text-align:center;margin-top:30px}</style></head><body><header class="cover"><p>PawStory</p><h1>Le livre des souvenirs</h1><h2>'+escapeHtml(animalName)+'</h2><p>'+entries.length+' moment'+(entries.length===1?'':'s')+' à garder</p></header>'+pages+'<footer>Album personnel • PawStory</footer></body></html>';
}

export const posterThemes={
  cream:{label:'Sable',background:'#FFF9EE',ink:'#3F322B',accent:'#AB8061'},
  nature:{label:'Nature',background:'#EFF5EB',ink:'#2C4434',accent:'#719179'},
  mono:{label:'Minimal',background:'#FFFFFF',ink:'#202020',accent:'#707070'},
};
export function memoryPosterHtml(animalName,entries,{theme='cream',includeCaptions=true}={}){
 const colors=posterThemes[theme]||posterThemes.cream;
 const safe=data=>typeof data==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data);
 const photos=entries.flatMap(e=>(e.images||[]).filter(safe).map(src=>({src,title:String(e.title||'').slice(0,64),date:String(e.entry_date||'').slice(0,10)})));
 if(!photos.length||photos.length>9)throw Error('Choisissez entre 1 et 9 photos pour une affiche.');
 const columns=photos.length>4?3:2;
 const rows=[];
 for(let i=0;i<photos.length;i+=columns){
   const cells=photos.slice(i,i+columns).map(p=>'<td><div class="picture"><img alt="Photo choisie" src="'+p.src+'"></div>'+(includeCaptions?'<p>'+escapeHtml(p.title)+'<br>'+escapeHtml(p.date)+'</p>':'')+'</td>');
   while(cells.length<columns)cells.push('<td></td>');
   rows.push('<tr>'+cells.join('')+'</tr>');
 }
 return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><style>@page{size:A4;margin:13mm}body{font-family:Georgia,serif;color:'+colors.ink+';margin:0;background:#fff}.poster{border:3px solid '+colors.accent+';padding:14px;background:'+colors.background+';box-sizing:border-box}header{text-align:center;border-bottom:1px solid '+colors.accent+';padding-bottom:10px;margin-bottom:12px}h1{font-size:26px;margin:6px;overflow-wrap:anywhere}table{width:100%;border-collapse:separate;table-layout:fixed;border-spacing:7px}td{vertical-align:top;text-align:center;padding:5px;width:'+(100/columns)+'%}.picture{height:'+(photos.length<=2?'220':photos.length<=4?'170':'134')+'px;background:#fff;line-height:0;border:1px solid '+colors.accent+'}.picture img{width:100%;height:100%;object-fit:contain}td p{font-size:11px;line-height:1.3;margin:6px 0;overflow-wrap:anywhere}footer{text-align:center;font-size:12px;margin:8px}.poster,tr{break-inside:avoid;page-break-inside:avoid}</style></head><body><main class="poster"><header><p>Instants de vie</p><h1>'+escapeHtml(String(animalName||'Mon compagnon').slice(0,80))+'</h1></header><table>'+rows.join('')+'</table><footer>PawStory • souvenir personnel</footer></main></body></html>';
}

// Minimal, dependency-free text PDF (A4, Helvetica). User data is never sent to any external service.
const clean = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e]/g,' ').replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
const wrap = line => {
  const words=String(line).replace(/\s+/g,' ').split(' '), out=[]; let current='';
  for (const w of words) {
    if (current && (current+' '+w).length>82) {out.push(current);current='';}
    if (w.length>82) { if(current){out.push(current);current='';} for(let i=0;i<w.length;i+=82)out.push(w.slice(i,i+82)); }
    else current += (current?' ':'')+w;
  }
  out.push(current); return out;
};
export function buildHealthPdf(animal,reminders,events,weights) {
  const lines=[
    'PawStory - Carnet de sante',
    'Animal : '+animal.name, 'Espece : '+(animal.species||'-')+' / '+(animal.breed||'-'),
    'Date de naissance : '+(animal.birthdate||'-'), 'Poids actuel : '+(animal.weight??'-')+' kg',
    'Veterinaire : '+(animal.vet_name||'-')+' '+(animal.vet_phone||''), 'Pathologies : '+(animal.pathologies||'-'),'',
    'RAPPELS',
    ...reminders.map(r=>[r.type,r.title,r.due_date?new Date(r.due_date).toLocaleString('fr-FR'):'Sans date', r.is_done?'Fait':animal.archived_at||animal.care_paused?'En pause':'A faire'].join(' | ')),
    '', 'HISTORIQUE DES SOINS',
    ...events.map(e=>[new Date(e.completed_at).toLocaleString('fr-FR'),e.type,e.title].join(' | ')),
    '', 'HISTORIQUE DU POIDS',
    ...weights.map(w=>[new Date(w.measured_at).toLocaleDateString('fr-FR'),w.weight+' kg'].join(' | ')),
    '', 'Document personnel, ne remplace pas un suivi veterinaire.'
  ].flatMap(wrap);
  const pages=[];for(let i=0;i<lines.length;i+=48)pages.push(lines.slice(i,i+48));
  const objects=[null,'<< /Type /Catalog /Pages 2 0 R >>',null,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  const pageIds=[];
  for(const rows of pages){
    const p=objects.length,c=p+1;pageIds.push(p);
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents '+c+' 0 R >>');
    const stream='BT /F1 11 Tf 14 TL 44 780 Td\n'+rows.map((row,i)=>(i?'T* ':'')+'('+clean(row)+') Tj').join('\n')+'\nET\n';
    objects.push('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
  }
  objects[2]='<< /Type /Pages /Count '+pages.length+' /Kids [ '+pageIds.map(id=>id+' 0 R').join(' ')+' ] >>';
  let pdf='%PDF-1.4\n',offsets=[0];
  for(let i=1;i<objects.length;i++){offsets[i]=pdf.length;pdf+=i+' 0 obj\n'+objects[i]+'\nendobj\n';}
  const xref=pdf.length;pdf+='xref\n0 '+objects.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return pdf;
}

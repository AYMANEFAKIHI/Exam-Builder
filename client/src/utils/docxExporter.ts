import type { ExamComponent } from '../types';

/**
 * Export exam to .docx using the docx library.
 * We generate the HTML of the exam, then convert it to a Blob download.
 * Since docx library is complex, we use a simpler HTML-to-Word approach
 * that opens in Microsoft Word perfectly via mhtml/html blob trick.
 */
export async function exportToDocx(title: string, components: ExamComponent[]): Promise<void> {
  // Build a clean Word-compatible HTML document
  let body = '';

  for (const comp of components) {
    switch (comp.type) {
      case 'header':
        body += `<h1 style="text-align:center;border-bottom:2px solid black;padding-bottom:10px;">${comp.examTitle || title}</h1>`;
        body += `<table width="100%" style="margin-bottom:16px;"><tr>`;
        body += `<td><b>Année:</b> ${comp.academicYear || ''}</td>`;
        body += `<td><b>Semestre:</b> ${comp.semester || ''}</td>`;
        body += `<td><b>Durée:</b> ${comp.duration || ''}</td>`;
        body += `</tr></table>`;
        if (comp.studentFields?.name) body += `<p>Nom: _______________________</p>`;
        if (comp.studentFields?.firstName) body += `<p>Prénom: ____________________</p>`;
        if (comp.studentFields?.classGroup) body += `<p>Classe: _____________________</p>`;
        break;

      case 'exerciseHeader':
        body += `<h2 style="background:#e0e7ff;padding:8px 16px;border-left:4px solid #4f46e5;">Exercice ${comp.exerciseNumber}${comp.title ? ` : ${comp.title}` : ''} <span style="float:right">/ ${comp.points} pts</span></h2>`;
        break;

      case 'text':
        body += `<p>${comp.points ? `<b>[${comp.points} pts]</b> ` : ''}${comp.content || ''}</p>`;
        break;

      case 'qcm':
        body += `<p><b>${comp.points ? `[${comp.points} pts] ` : ''}${comp.question}</b></p><ul>`;
        (comp.options || []).forEach((opt, i) => {
          body += `<li>${String.fromCharCode(65+i)}. ${opt.text}</li>`;
        });
        body += `</ul>`;
        break;

      case 'trueFalse':
        body += `<p><b>${comp.points ? `[${comp.points} pts] ` : ''}Vrai ou Faux</b></p>`;
        body += `<table border="1" cellpadding="6" width="100%"><tr><th>Énoncé</th><th>Vrai</th><th>Faux</th></tr>`;
        (comp.statements || []).forEach(stmt => {
          body += `<tr><td>${stmt.text}</td><td>&nbsp;&nbsp;&nbsp;&nbsp;</td><td>&nbsp;&nbsp;&nbsp;&nbsp;</td></tr>`;
        });
        body += `</table>`;
        break;

      case 'fillInBlanks': {
        const filled = (comp.content || '').replace(/\[([^\]]+)\]/g, '___________');
        body += `<p>${comp.points ? `<b>[${comp.points} pts]</b> ` : ''}${filled}</p>`;
        break;
      }

      case 'writingArea': {
        body += `<p>${comp.points ? `<b>[${comp.points} pts]</b> ` : ''}<i>Zone de rédaction</i></p>`;
        const lines = Array.from({ length: comp.lineCount || 10 }, () =>
          `<p style="border-bottom:1px solid #ccc;min-height:24px;">&nbsp;</p>`
        ).join('');
        body += lines;
        break;
      }

      case 'table':
        body += `<table border="1" cellpadding="6" width="100%">`;
        body += `<tr>${(comp.headers || []).map(h => `<th style="background:#f0f0f0;">${h}</th>`).join('')}</tr>`;
        (comp.data || []).forEach(row => {
          body += `<tr>${row.map(cell => `<td>${cell || '&nbsp;'}</td>`).join('')}</tr>`;
        });
        body += `</table>`;
        break;

      case 'matching':
        body += `<p><b>${comp.points ? `[${comp.points} pts] ` : ''}${comp.title || 'Correspondance'}</b></p>`;
        body += `<table border="1" cellpadding="6" width="100%"><tr><th>Colonne A</th><th>Réponse</th><th>Colonne B</th></tr>`;
        (comp.leftColumn || []).forEach((item, i) => {
          const right = comp.rightColumn?.[i];
          body += `<tr><td>${i+1}. ${item.text}</td><td>&nbsp;&nbsp;&nbsp;&nbsp;</td><td>${String.fromCharCode(65+i)}. ${right?.text || ''}</td></tr>`;
        });
        body += `</table>`;
        break;

      case 'wordBank': {
        const wb = comp as any;
        body += `${wb.instruction ? `<p><em>${wb.instruction}</em></p>` : ''}`;
        body += `<p>${(wb.words||[]).map((w:string)=>`[ ${w} ]`).join('  ')}</p>`;
        break;
      }
      case 'shortAnswer': {
        const sa = comp as any;
        body += `<p><b>${sa.points&&!false?`[${sa.points} pts] `:''}${sa.question}</b></p>`;
        body += Array.from({length:sa.lineCount||2}).map(()=>`<p style="border-bottom:1px solid #ccc;min-height:24px;">&nbsp;</p>`).join('');
        break;
      }
      case 'numberedList': {
        const nl = comp as any;
        if(nl.title) body += `<p><b>${nl.title}</b></p>`;
        body += `<ol>${(nl.items||[]).map((item:string)=>`<li>${item}</li>`).join('')}</ol>`;
        break;
      }
      case 'readingPassage': {
        const rp = comp as any;
        body += `<div style="border:1px solid #ccc;padding:12px;background:#f9fafb;">`;
        if(rp.title) body += `<p style="text-align:center;font-weight:bold;text-decoration:underline;">${rp.title}</p>`;
        body += `<p style="white-space:pre-wrap;font-family:serif;line-height:2;">${rp.content||''}</p>`;
        if(rp.source) body += `<p style="text-align:right;font-style:italic;font-size:10pt;">${rp.source}</p>`;
        body += `</div>`;
        break;
      }
      case 'mathFormula': {
        const mf = comp as any;
        body += `<p style="text-align:center;font-size:14pt;border:1px solid #e9d5ff;padding:8px;background:#faf5ff;">${mf.formula||''}</p>`;
        if(mf.caption) body += `<p style="text-align:center;font-style:italic;font-size:10pt;">${mf.caption}</p>`;
        break;
      }
      case 'graphAxes': {
        const ga = comp as any;
        body += `<p><em>[Repère graphique : ${ga.xLabel||'x'} de ${ga.xMin} à ${ga.xMax}, ${ga.yLabel||'y'} de ${ga.yMin} à ${ga.yMax}]</em></p>`;
        if(ga.instructions) body += `<p>${ga.instructions}</p>`;
        body += `<p style="border:1px solid #ccc;min-height:200px;background:#fafafa;">&nbsp;</p>`;
        break;
      }
      case 'ordering': {
        const ord = comp as any;
        if(ord.question) body += `<p><b>${ord.question}</b></p>`;
        const shuffled = [...(ord.items||[])].sort(()=>Math.random()-0.5);
        body += `<table border="1" cellpadding="6" width="100%"><tr><th>N°</th><th>Élément</th></tr>`;
        shuffled.forEach((item:any)=>{ body += `<tr><td style="width:60px;">____</td><td>${item.text}</td></tr>`; });
        body += `</table>`;
        break;
      }
      case 'audio': {
        const au = comp as any;
        body += `<div style="border:2px solid #7dd3fc;padding:10px;background:#f0f9ff;">`;
        body += `<p>🎧 <b>${au.audioLabel||'Document audio'}</b> — ${au.listensAllowed===0?'Écoutes illimitées':`${au.listensAllowed} écoute(s)`}</p>`;
        body += `<p><em>${au.instruction}</em></p></div>`;
        break;
      }
      case 'qrCode': {
        const qr = comp as any;
        body += `<p style="text-align:center;">🔲 <b>Code QR</b> — ${qr.caption||''}</p>`;
        body += `<p style="text-align:center;font-size:9pt;color:#6b7280;">${qr.url}</p>`;
        break;
      }
      case 'rubric': {
        const rb = comp as any;
        if(rb.title) body += `<p><b>${rb.title}</b></p>`;
        body += `<table border="1" cellpadding="5" width="100%">`;
        body += `<tr><th>Critère</th><th>/Pts</th>${(rb.levels||[]).map((l:string)=>`<th>${l}</th>`).join('')}</tr>`;
        (rb.criteria||[]).forEach((c:any)=>{
          body += `<tr><td><b>${c.label}</b></td><td>${c.maxPoints}</td>${(rb.levels||[]).map((_:any,li:number)=>`<td>${c.descriptors?.[li]||''}</td>`).join('')}</tr>`;
        });
        body += `</table>`;
        break;
      }
      case 'scratchpad': {
        const sp = comp as any;
        body += `<p style="border:1px dashed #94a3b8;min-height:${sp.height||160}px;padding:8px;"><em>${sp.label||'Espace de calcul'}</em></p>`;
        break;
      }
      case 'conditionalSection': {
        const cs = comp as any;
        body += `<div style="border:2px solid #d946ef;padding:12px;text-align:center;">`;
        body += `<p><b>${cs.instruction}</b></p>`;
        body += `<table width="100%"><tr>`;
        body += `<td style="border:1px solid #d946ef;padding:8px;text-align:center;"><b>${cs.leftTitle}</b><br>/${cs.leftPoints} pts</td>`;
        body += `<td style="width:60px;text-align:center;font-size:18pt;font-weight:900;">${cs.separator}</td>`;
        body += `<td style="border:1px solid #d946ef;padding:8px;text-align:center;"><b>${cs.rightTitle}</b><br>/${cs.rightPoints} pts</td>`;
        body += `</tr></table></div>`;
        break;
      }
      case 'selfAssessment': {
        const sa2 = comp as any;
        if(sa2.title) body += `<p><b>${sa2.title}</b></p>`;
        body += `<table border="1" cellpadding="5" width="100%">`;
        body += `<tr><th>Je suis capable de...</th>${(sa2.levels||[]).map((l:string)=>`<th>${l}</th>`).join('')}</tr>`;
        (sa2.criteria||[]).forEach((c:any)=>{
          body += `<tr><td>${c.label}</td>${(sa2.levels||[]).map(()=>'<td style="text-align:center;">○</td>').join('')}</tr>`;
        });
        body += `</table>`;
        break;
      }
      case 'dictation': {
        const dc = comp as any;
        body += `<p>🎤 <b><em>${dc.instruction}</em></b></p>`;
        body += Array.from({length:dc.lineCount||10}).map(()=>`<p style="border-bottom:1px solid #ccc;min-height:24px;">&nbsp;</p>`).join('');
        break;
      }

      default:
        break;
    }
    body += '<br/>';
  }

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8">
      <title>${title}</title>
      <!--[if gte mso 9]>
      <xml><w:WordDocument><w:View>Print</w:View><w:Zoom>90</w:Zoom></w:WordDocument></xml>
      <![endif]-->
      <style>
        body { font-family: Arial, sans-serif; font-size: 12pt; line-height: 1.5; margin: 2cm; }
        h1 { font-size: 18pt; } h2 { font-size: 14pt; }
        table { border-collapse: collapse; width: 100%; margin: 8pt 0; }
        th, td { border: 1pt solid black; padding: 4pt 8pt; }
        @page { size: A4; margin: 2cm; }
      </style>
    </head>
    <body>${body}</body>
    </html>
  `;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/[^a-z0-9]/gi, '_')}_examen.doc`;
  a.click();
  URL.revokeObjectURL(url);
}

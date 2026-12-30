import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import katex from 'katex';
import { ExamComponent } from '../types';

interface PDFExportOptions {
  hidePoints?: boolean;
  watermark?: string;
  autoNumbering?: boolean;
}

// A4 dimensions in mm
const A4_W_MM = 210;
const A4_H_MM = 297;
const MARGIN_MM = 15;
const FOOTER_H_MM = 12; // space reserved for footer at bottom

const processLatex = (text: string): string => {
  let result = text;
  result = result.replace(/\$\$([\s\S]+?)\$\$/g, (match, math) => {
    try { return katex.renderToString(math.trim(), { displayMode: true, throwOnError: false, output: 'html' }); }
    catch { return `<span style="color:red">${match}</span>`; }
  });
  result = result.replace(/\$([^\$]+?)\$/g, (match, math) => {
    try { return katex.renderToString(math.trim(), { displayMode: false, throwOnError: false, output: 'html' }); }
    catch { return `<span style="color:red">${match}</span>`; }
  });
  return result;
};

// ─── Footer renderer ────────────────────────────────────────────────────────
function addFooter(pdf: jsPDF, title: string, pageNum: number, totalPages: number) {
  const y = A4_H_MM - FOOTER_H_MM + 4;
  pdf.setDrawColor(180, 180, 180);
  pdf.setLineWidth(0.3);
  pdf.line(MARGIN_MM, y - 2, A4_W_MM - MARGIN_MM, y - 2);
  pdf.setFontSize(8);
  pdf.setTextColor(120, 120, 120);
  // Left: exam title (truncated)
  const truncTitle = title.length > 50 ? title.slice(0, 47) + '...' : title;
  pdf.text(truncTitle, MARGIN_MM, y + 2);
  // Center: page / total
  pdf.text(`Page ${pageNum} / ${totalPages}`, A4_W_MM / 2, y + 2, { align: 'center' });
  // Right: generated date
  const date = new Date().toLocaleDateString('fr-FR');
  pdf.text(date, A4_W_MM - MARGIN_MM, y + 2, { align: 'right' });
  pdf.setTextColor(0, 0, 0);
}

// ─── Main PDF export ─────────────────────────────────────────────────────────
export const generatePDF = async (
  title: string,
  components: ExamComponent[],
  options: PDFExportOptions = {}
) => {
  const { hidePoints = false, watermark = '', autoNumbering = true } = options;

  try {
    // Build HTML container
    const container = document.createElement('div');
    container.style.cssText = `
      position: absolute; left: -9999px; top: 0;
      width: 794px; background: white;
      font-family: Arial, sans-serif; box-sizing: border-box; overflow: hidden;
    `;
    document.body.appendChild(container);

    const html = await renderComponentsToHTML(title, components, { hidePoints, watermark, autoNumbering });
    container.innerHTML = html;

    if ((window as any).MathJax?.typesetPromise) {
      await (window as any).MathJax.typesetPromise([container]);
    }

    // Wait for images
    await Promise.all(Array.from(container.querySelectorAll('img')).map(img =>
      new Promise(r => { if (img.complete) r(null); else { img.onload = () => r(null); img.onerror = () => r(null); } })
    ));

    // Split at explicit page-break markers
    const children = Array.from(container.children);
    const pageGroups: HTMLElement[][] = [[]];
    for (const child of children) {
      if ((child as HTMLElement).classList.contains('page-break')) {
        pageGroups.push([]);
      } else {
        pageGroups[pageGroups.length - 1].push(child as HTMLElement);
      }
    }

    // Build page elements
    const pageEls: HTMLElement[] = pageGroups.map(group => {
      const d = document.createElement('div');
      d.style.cssText = `
        width: 794px; background: white; font-family: Arial, sans-serif;
        box-sizing: border-box; overflow: hidden;
        padding: 56px 56px ${FOOTER_H_MM * 3.78 + 56}px 56px;
      `;
      group.forEach(el => d.appendChild(el.cloneNode(true)));
      document.body.appendChild(d);
      return d;
    });

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const totalPages = pageEls.length;

    for (let i = 0; i < pageEls.length; i++) {
      const pageEl = pageEls[i];

      const canvas = await html2canvas(pageEl, {
        scale: 2, useCORS: true, logging: false, width: 794, windowWidth: 794,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdfW = A4_W_MM;
      const imgH = (canvas.height * pdfW) / canvas.width;

      if (i > 0) pdf.addPage();

      // Content area height = A4 minus footer space
      const contentH = A4_H_MM - FOOTER_H_MM;

      if (imgH <= contentH) {
        pdf.addImage(imgData, 'PNG', 0, 0, pdfW, imgH);
      } else {
        // Slice tall content across multiple sub-pages
        let remaining = imgH;
        let yOffset = 0;
        let firstSlice = true;
        while (remaining > 0) {
          if (!firstSlice) {
            pdf.addPage();
            // Add footer for each sub-page too
            addFooter(pdf, title, pdf.getCurrentPageInfo().pageNumber, totalPages);
          }
          pdf.addImage(imgData, 'PNG', 0, -yOffset, pdfW, imgH);
          yOffset += contentH;
          remaining -= contentH;
          firstSlice = false;
        }
      }

      // Footer on every page
      addFooter(pdf, title, i + 1, totalPages);

      document.body.removeChild(pageEl);
    }

    // Watermark
    if (watermark) {
      const total = pdf.getNumberOfPages();
      for (let p = 1; p <= total; p++) {
        pdf.setPage(p);
        pdf.setTextColor(220, 220, 220);
        pdf.setFontSize(55);
        pdf.text(watermark, 105, 148.5, { align: 'center', angle: 45 });
        pdf.setTextColor(0, 0, 0);
      }
    }

    document.body.removeChild(container);
    pdf.save(`${title.replace(/[^a-z0-9]/gi, '_')}_exam.pdf`);
  } catch (error) {
    console.error('PDF generation failed:', error);
    alert('Failed to generate PDF. Please try again.');
  }
};

// ─── HTML renderer ───────────────────────────────────────────────────────────
const renderComponentsToHTML = async (
  title: string,
  components: ExamComponent[],
  options: PDFExportOptions = {}
): Promise<string> => {
  const { hidePoints = false, autoNumbering = true } = options;
  let questionNumber = 0;

  const katexCSS = Array.from(document.querySelectorAll('link[href*="katex"]'))
    .map(link => `<link rel="stylesheet" href="${(link as HTMLLinkElement).href}">`)
    .join('');

  let html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; padding: 56px; box-sizing: border-box; width: 794px; overflow: hidden;">
      ${katexCSS}
      <style>
        * { box-sizing: border-box; }
        table { border-collapse: collapse; width: 100%; max-width: 100%; margin: 10px 0; table-layout: fixed; word-break: break-word; overflow-wrap: break-word; }
        th, td { border: 1px solid #000; padding: 6px 8px; text-align: left; word-break: break-word; overflow-wrap: break-word; overflow: hidden; }
        th { background-color: #f0f0f0; font-weight: bold; }
        .qcm-option { margin: 6px 0; display: flex; align-items: flex-start; }
        .qcm-checkbox { width: 14px; height: 14px; border: 1px solid #000; display: inline-block; margin-right: 8px; flex-shrink: 0; margin-top: 2px; }
        img { max-width: 100%; height: auto; display: block; }
        .component { margin: 16px 0; page-break-inside: avoid; overflow: hidden; }
        .header { border-bottom: 2px solid #000; padding-bottom: 12px; margin-bottom: 16px; overflow: hidden; }
        .points { float: right; font-weight: bold; }
        .page-break { page-break-after: always; height: 0; margin: 0; padding: 0; }
        .question-number { font-weight: bold; margin-right: 6px; }
        .qcm-options-2col { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
        p, div, span { max-width: 100%; overflow-wrap: break-word; word-break: break-word; }
        .text-content { white-space: pre-wrap; overflow-wrap: break-word; word-break: break-word; max-width: 100%; }
      </style>
  `;

  for (const component of components) {
    if (component.type === 'pageBreak') {
      html += '<div class="page-break"></div>';
      continue;
    }

    html += '<div class="component">';
    const isQuestion = ['text', 'qcm', 'trueFalse', 'fillInBlanks'].includes(component.type) &&
                       'points' in component && (component as any).points > 0;
    if (autoNumbering && isQuestion) questionNumber++;

    switch (component.type) {
      case 'header':
        html += `<div class="header">
          ${component.logo ? `<img src="${component.logo}" style="max-width:80px;max-height:80px;float:left;margin-right:16px;" />` : ''}
          <div style="text-align:center;overflow:hidden;">
            <h1 style="margin:0;font-size:20px;">${component.examTitle || title}</h1>
            <p style="margin:4px 0;"><strong>Année:</strong> ${component.academicYear || ''} &nbsp;|&nbsp; <strong>Semestre:</strong> ${component.semester || ''} &nbsp;|&nbsp; <strong>Durée:</strong> ${component.duration || ''}</p>
          </div>
          <div style="clear:both;"></div>
          <div style="display:flex;gap:24px;margin-top:10px;border-top:1px solid #ccc;padding-top:8px;">
            ${component.studentFields?.name ? `<span>Nom: _______________________</span>` : ''}
            ${component.studentFields?.firstName ? `<span>Prénom: ___________________</span>` : ''}
            ${component.studentFields?.classGroup ? `<span>Classe: ____________________</span>` : ''}
          </div>
        </div>`;
        break;

      case 'text':
        html += `<div style="overflow:hidden;">
          ${!hidePoints && (component as any).points ? `<span class="points">[${(component as any).points} pts]</span>` : ''}
          <div style="clear:right;"></div>
          ${autoNumbering && isQuestion ? `<span class="question-number">Q${questionNumber}.</span>` : ''}
          <div class="text-content">${component.content || ''}</div>
        </div>`;
        break;

      case 'table': {
        const colCount = (component.headers || []).length || 1;
        const colWidth = Math.floor(100 / colCount);
        html += `
          ${!hidePoints && (component as any).points ? `<span class="points">[${(component as any).points} pts]</span><div style="clear:right;"></div>` : ''}
          <div style="overflow:hidden;width:100%;">
            <table style="table-layout:fixed;width:100%;">
              <colgroup>${(component.headers || []).map(() => `<col style="width:${colWidth}%;">`).join('')}</colgroup>
              <thead><tr>${(component.headers || []).map((h: string) => `<th>${h}</th>`).join('')}</tr></thead>
              <tbody>${(component.data || []).map((row: string[]) => `<tr>${row.map((cell: string) => `<td>${cell || '&nbsp;'}</td>`).join('')}</tr>`).join('')}</tbody>
            </table>
          </div>`;
        break;
      }

      case 'qcm': {
        const qcmQ = component.latex ? processLatex(component.question) : component.question;
        const colClass = component.columns === 2 ? 'qcm-options-2col' : '';
        html += `<div style="overflow:hidden;">
          ${!hidePoints && component.points ? `<span class="points">[${component.points} pts]</span>` : ''}
          <p style="font-weight:bold;margin:6px 0;overflow-wrap:break-word;">
            ${autoNumbering && isQuestion ? `<span class="question-number">Q${questionNumber}.</span>` : ''}${qcmQ}
          </p>
          <div class="${colClass}">
            ${(component.options || []).map((opt: any, idx: number) => {
              const optText = opt.latex ? processLatex(opt.text) : opt.text;
              return `<div class="qcm-option"><span class="qcm-checkbox"></span><span style="overflow-wrap:break-word;">${String.fromCharCode(65+idx)}. ${optText}</span></div>`;
            }).join('')}
          </div>
        </div>`;
        break;
      }

      case 'image':
        html += `<div style="text-align:center;overflow:hidden;">
          <img src="${component.imageUrl}" style="max-width:100%;height:auto;${component.width ? `width:min(${component.width}px,100%);` : ''}" />
          ${component.caption ? `<p style="font-style:italic;margin-top:4px;">${component.caption}</p>` : ''}
        </div>`;
        break;

      case 'exerciseHeader':
        html += `<div style="margin:24px 0 12px;padding:12px 16px;background:linear-gradient(to right,#e0e7ff,#c7d2fe);border-radius:8px;display:flex;justify-content:space-between;align-items:center;border:2px solid #6366f1;overflow:hidden;">
          <h2 style="margin:0;font-size:18px;font-weight:bold;">Exercice ${component.exerciseNumber}${component.title ? ` : ${component.title}` : ''}</h2>
          ${!hidePoints ? `<div style="background:#4f46e5;color:white;padding:6px 14px;border-radius:6px;font-weight:bold;font-size:16px;white-space:nowrap;margin-left:8px;">/ ${component.points} pts</div>` : ''}
        </div>`;
        break;

      case 'trueFalse':
        html += `<div style="overflow:hidden;">
          ${(component as any).points ? `<span class="points">[${(component as any).points} pts]</span><div style="clear:right;"></div>` : ''}
          <p style="font-weight:bold;margin-bottom:8px;">Vrai ou Faux</p>
          <table style="table-layout:fixed;width:100%;">
            <colgroup><col style="width:70%;"><col style="width:15%;"><col style="width:15%;"></colgroup>
            <thead><tr><th>Énoncé</th><th style="text-align:center;">Vrai</th><th style="text-align:center;">Faux</th></tr></thead>
            <tbody>${(component.statements || []).map((stmt: any) => {
              const t = stmt.latex ? processLatex(stmt.text) : stmt.text;
              return `<tr><td style="word-break:break-word;">${t}</td><td style="text-align:center;">${component.displayStyle === 'circles' ? '○' : 'V'}</td><td style="text-align:center;">${component.displayStyle === 'circles' ? '○' : 'F'}</td></tr>`;
            }).join('')}</tbody>
          </table>
        </div>`;
        break;

      case 'fillInBlanks': {
        const processed = (component.content || '').replace(/\[([^\]]+)\]/g,
          '<span style="text-decoration:underline;text-underline-offset:3px;">___________</span>');
        html += `<div style="overflow:hidden;">
          ${(component as any).points ? `<span class="points">[${(component as any).points} pts]</span><div style="clear:right;"></div>` : ''}
          <p style="line-height:2;white-space:pre-wrap;overflow-wrap:break-word;">${processed}</p>
        </div>`;
        break;
      }

      case 'writingArea': {
        const lineH = 24;
        const totalH = (component.lineCount || 5) * lineH;
        const bg = component.lineStyle === 'ruled'
          ? `repeating-linear-gradient(0deg,transparent,transparent ${lineH-1}px,#d1d5db ${lineH-1}px,#d1d5db ${lineH}px)`
          : `repeating-linear-gradient(0deg,transparent,transparent 19px,#d1d5db 19px,#d1d5db 20px),repeating-linear-gradient(90deg,transparent,transparent 19px,#d1d5db 19px,#d1d5db 20px)`;
        html += `<div style="overflow:hidden;">
          ${(component as any).points ? `<span class="points">[${(component as any).points} pts]</span><div style="clear:right;"></div>` : ''}
          <div style="border:2px solid #9ca3af;min-height:${totalH}px;background:${bg};margin:8px 0;padding:8px;"></div>
        </div>`;
        break;
      }

      case 'geometry': {
        const gW = Math.min(component.width || 100, 170) * 3.78;
        const gH = (component.height || 100) * 3.78;
        const gridType = component.gridType || 'millimeter';
        let gridPattern = '';
        if (gridType === 'millimeter') {
          gridPattern = `<defs><pattern id="sg" width="3.78" height="3.78" patternUnits="userSpaceOnUse"><path d="M3.78 0L0 0 0 3.78" fill="none" stroke="#ccc" stroke-width="0.3"/></pattern><pattern id="grid" width="37.8" height="37.8" patternUnits="userSpaceOnUse"><rect width="37.8" height="37.8" fill="url(#sg)"/><path d="M37.8 0L0 0 0 37.8" fill="none" stroke="#999" stroke-width="0.5"/></pattern></defs><rect width="100%" height="100%" fill="url(#grid)"/>`;
        } else if (gridType === 'dots') {
          gridPattern = `<defs><pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="0.8" fill="#666"/></pattern></defs><rect width="100%" height="100%" fill="url(#dots)"/>`;
        } else if (gridType === 'squares') {
          gridPattern = `<defs><pattern id="sq" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0L0 0 0 20" fill="none" stroke="#ccc" stroke-width="0.5"/></pattern></defs><rect width="100%" height="100%" fill="url(#sq)"/>`;
        } else if (gridType === 'isometric') {
          gridPattern = `<defs><pattern id="iso" width="28" height="48" patternUnits="userSpaceOnUse"><path d="M14 0L0 24L14 48L28 24Z" fill="none" stroke="#ccc" stroke-width="0.5"/></pattern></defs><rect width="100%" height="100%" fill="url(#iso)"/>`;
        }
        html += `<div style="text-align:center;overflow:hidden;"><svg width="${gW}" height="${gH}" style="border:1px solid #333;background:white;max-width:100%;">${gridPattern}</svg></div>`;
        break;
      }

      case 'timeline': {
        const events = component.events || [];
        const tlW = 640;
        const spacing = events.length > 1 ? tlW / (events.length + 1) : tlW / 2;
        html += `<div style="overflow:hidden;">
          <svg width="100%" height="150" viewBox="0 0 ${tlW+40} 150" style="max-width:100%;">
            <line x1="20" y1="75" x2="${tlW+20}" y2="75" stroke="#4f46e5" stroke-width="3"/>
            <polygon points="${tlW+20},75 ${tlW+10},70 ${tlW+10},80" fill="#4f46e5"/>
            ${events.map((event: any, idx: number) => {
              const x = 20 + (idx + 1) * spacing;
              const isTop = idx % 2 === 0;
              const y = isTop ? 30 : 120;
              const lineY = isTop ? 50 : 100;
              return `<line x1="${x}" y1="75" x2="${x}" y2="${lineY}" stroke="#4f46e5" stroke-width="2"/>
                <circle cx="${x}" cy="75" r="6" fill="#4f46e5"/>
                <text x="${x}" y="${y}" text-anchor="middle" font-size="12" fill="#333">${event.showDate ? event.date : '________'}</text>
                <text x="${x}" y="${y+15}" text-anchor="middle" font-size="10" fill="#666">${event.showLabel ? event.label : '________'}</text>`;
            }).join('')}
          </svg>
        </div>`;
        break;
      }

      case 'matching': {
        const left = component.leftColumn || [];
        const right = component.rightColumn || [];
        const shuffled = component.shuffleRight ? [...right].sort(() => Math.random() - 0.5) : right;
        html += `<div style="overflow:hidden;width:100%;">
          <table style="table-layout:fixed;width:100%;">
            <colgroup><col style="width:45%;"><col style="width:10%;"><col style="width:45%;"></colgroup>
            <thead><tr><th>Colonne A</th><th style="text-align:center;">Rép.</th><th>Colonne B</th></tr></thead>
            <tbody>${left.map((item: any, idx: number) => `
              <tr>
                <td style="word-break:break-word;"><strong>${idx+1}.</strong> ${item.text || item}</td>
                <td style="text-align:center;">____</td>
                <td style="word-break:break-word;"><strong>${String.fromCharCode(65+idx)}.</strong> ${(shuffled[idx] as any)?.text || shuffled[idx] || ''}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
        break;
      }

      case 'wordBank': {
        const wb = component as any;
        html += `<div style="overflow:hidden;border:2px solid #86efac;border-radius:8px;padding:12px;background:#f0fdf4;margin:8px 0;">
          ${wb.points && !hidePoints ? `<span style="float:right;font-weight:bold;">[${wb.points} pts]</span><div style="clear:right;"></div>` : ''}
          ${wb.instruction ? `<p style="font-style:italic;margin:0 0 8px;color:#166534;font-size:13px;">${wb.instruction}</p>` : ''}
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${(wb.words || []).filter(Boolean).map((w: string) =>
              `<span style="border:1px solid #16a34a;border-radius:20px;padding:3px 12px;font-size:13px;background:white;color:#166534;">${w}</span>`
            ).join('')}
          </div>
        </div>`;
        break;
      }

      case 'shortAnswer': {
        const sa = component as any;
        const q = sa.latex ? processLatex(sa.question) : sa.question;
        html += `<div style="overflow:hidden;margin:8px 0;">
          ${sa.points && !hidePoints ? `<span style="float:right;font-weight:bold;">[${sa.points} pts]</span>` : ''}
          <p style="font-weight:bold;margin:0 0 6px;overflow-wrap:break-word;">${autoNumbering && isQuestion ? `<span style="margin-right:4px;">Q${questionNumber}.</span>` : ''}${q}</p>
          ${Array.from({ length: sa.lineCount || 2 }).map(() =>
            `<div style="border-bottom:1px solid #374151;min-height:28px;margin-bottom:4px;"></div>`
          ).join('')}
        </div>`;
        break;
      }

      case 'numberedList': {
        const nl = component as any;
        const getPrefix = (i: number) => {
          if (nl.style === 'alpha') return `${String.fromCharCode(97+i)}.`;
          if (nl.style === 'roman') return ['i.','ii.','iii.','iv.','v.','vi.','vii.','viii.','ix.','x.'][i] || `${i+1}.`;
          return `${i+1}.`;
        };
        html += `<div style="overflow:hidden;margin:8px 0;">
          ${nl.points && !hidePoints ? `<span style="float:right;font-weight:bold;">[${nl.points} pts]</span><div style="clear:right;"></div>` : ''}
          ${nl.title ? `<p style="font-weight:bold;margin:0 0 6px;">${nl.title}</p>` : ''}
          <ol style="list-style:none;padding:0;margin:0;">
            ${(nl.items || []).map((item: string, i: number) =>
              `<li style="margin:4px 0;display:flex;gap:8px;"><span style="min-width:24px;font-weight:bold;">${getPrefix(i)}</span><span>${item}</span></li>`
            ).join('')}
          </ol>
        </div>`;
        break;
      }

      case 'readingPassage': {
        const rp = component as any;
        const lines = (rp.content || '').split('\n');
        html += `<div style="border:2px solid #5eead4;border-radius:8px;padding:16px;background:#f0fdfa;margin:12px 0;overflow:hidden;">
          ${rp.title ? `<p style="font-weight:bold;text-align:center;text-decoration:underline;margin:0 0 10px;font-size:15px;">${rp.title}</p>` : ''}
          <div style="display:flex;gap:12px;">
            ${rp.lineNumbering ? `<div style="color:#94a3b8;font-size:11px;line-height:1.8;min-width:24px;text-align:right;user-select:none;">${lines.map((_: any, i: number) => `${i+1}<br>`).join('')}</div>` : ''}
            <p style="white-space:pre-wrap;overflow-wrap:break-word;line-height:1.8;font-family:serif;margin:0;flex:1;">${rp.content || ''}</p>
          </div>
          ${rp.source ? `<p style="text-align:right;font-style:italic;font-size:11px;color:#6b7280;margin:8px 0 0;">${rp.source}</p>` : ''}
        </div>`;
        break;
      }

      case 'mathFormula': {
        const mf = component as any;
        let rendered = '';
        try {
          const katex = (await import('katex')).default;
          rendered = katex.renderToString(mf.formula || '', { displayMode: true, throwOnError: false, output: 'html' });
        } catch { rendered = `<code>${mf.formula}</code>`; }
        html += `<div style="text-align:center;padding:16px;margin:8px 0;background:#faf5ff;border-radius:8px;border:1px solid #d8b4fe;overflow:hidden;">
          ${mf.points && !hidePoints ? `<span style="float:right;font-weight:bold;">[${mf.points} pts]</span><div style="clear:right;"></div>` : ''}
          <div style="font-size:16px;">${rendered}</div>
          ${mf.caption ? `<p style="font-size:11px;color:#6b7280;margin:6px 0 0;font-style:italic;">${mf.caption}</p>` : ''}
        </div>`;
        break;
      }

      case 'graphAxes': {
        const ga = component as any;
        const gW = 400; const gH = 300; const pad = 50;
        const xMin = ga.xMin ?? -5; const xMax = ga.xMax ?? 5;
        const yMin = ga.yMin ?? -5; const yMax = ga.yMax ?? 5;
        const xRange = xMax - xMin; const yRange = yMax - yMin;
        const toX = (x: number) => pad + ((x - xMin) / xRange) * (gW - 2*pad);
        const toY = (y: number) => gH - pad - ((y - yMin) / yRange) * (gH - 2*pad);
        const step = ga.gridStep || 1;
        let gridSVG = '';
        for (let x = Math.ceil(xMin/step)*step; x <= xMax; x += step) {
          gridSVG += `<line x1="${toX(x)}" y1="${pad}" x2="${toX(x)}" y2="${gH-pad}" stroke="#e5e7eb" stroke-width="0.5"/>`;
          if (Math.abs(x) > 0.001) gridSVG += `<text x="${toX(x)}" y="${toY(0)+16}" text-anchor="middle" font-size="11" fill="#6b7280">${x}</text>`;
        }
        for (let y = Math.ceil(yMin/step)*step; y <= yMax; y += step) {
          gridSVG += `<line x1="${pad}" y1="${toY(y)}" x2="${gW-pad}" y2="${toY(y)}" stroke="#e5e7eb" stroke-width="0.5"/>`;
          if (Math.abs(y) > 0.001) gridSVG += `<text x="${toX(0)-6}" y="${toY(y)+4}" text-anchor="end" font-size="11" fill="#6b7280">${y}</text>`;
        }
        html += `<div style="text-align:center;margin:8px 0;overflow:hidden;">
          ${ga.instructions ? `<p style="text-align:left;font-style:italic;font-size:12px;margin-bottom:6px;">${ga.instructions}</p>` : ''}
          ${ga.points && !hidePoints ? `<span style="float:right;font-weight:bold;">[${ga.points} pts]</span>` : ''}
          <svg width="${gW}" height="${gH}" style="max-width:100%;border:1px solid #d1d5db;background:white;">
            <defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#374151"/></marker></defs>
            ${gridSVG}
            <line x1="${toX(xMin)}" y1="${toY(0)}" x2="${toX(xMax)}" y2="${toY(0)}" stroke="#374151" stroke-width="2" marker-end="url(#arr)"/>
            <line x1="${toX(0)}" y1="${toY(yMin)}" x2="${toX(0)}" y2="${toY(yMax)}" stroke="#374151" stroke-width="2" marker-end="url(#arr)"/>
            <text x="${toX(xMax)+10}" y="${toY(0)+4}" font-size="13" fill="#374151" font-weight="bold">${ga.xLabel||'x'}</text>
            <text x="${toX(0)}" y="${toY(yMax)-10}" font-size="13" fill="#374151" font-weight="bold" text-anchor="middle">${ga.yLabel||'y'}</text>
            <text x="${toX(0)-10}" y="${toY(0)+14}" font-size="11" fill="#6b7280" text-anchor="middle">0</text>
          </svg>
        </div>`;
        break;
      }

      case 'ordering': {
        const ord = component as any;
        const shuffled = [...(ord.items || [])].sort(() => Math.random() - 0.5);
        html += `<div style="overflow:hidden;margin:8px 0;">
          ${ord.points && !hidePoints ? `<span style="float:right;font-weight:bold;">[${ord.points} pts]</span><div style="clear:right;"></div>` : ''}
          ${ord.question ? `<p style="font-weight:bold;margin:0 0 8px;">${ord.question}</p>` : ''}
          <table style="width:100%;border-collapse:collapse;">
            <thead><tr><th style="border:1px solid #374151;padding:6px;text-align:center;width:60px;">N°</th><th style="border:1px solid #374151;padding:6px;text-align:left;">Élément</th></tr></thead>
            <tbody>${shuffled.map((item: any) =>
              `<tr><td style="border:1px solid #374151;padding:6px;text-align:center;">____</td><td style="border:1px solid #374151;padding:6px;">${item.text}</td></tr>`
            ).join('')}</tbody>
          </table>
        </div>`;
        break;
      }

      case 'audio': {
        const au = component as any;
        html += `<div style="border:2px solid #7dd3fc;border-radius:10px;padding:14px;background:#f0f9ff;margin:10px 0;display:flex;gap:14px;align-items:center;overflow:hidden;">
          <div style="width:48px;height:48px;background:#bae6fd;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:24px;">🎧</div>
          <div style="flex:1;overflow:hidden;">
            <p style="font-weight:bold;margin:0 0 4px;font-size:14px;">${au.audioLabel || 'Document audio'}</p>
            <p style="font-size:12px;color:#0369a1;margin:0 0 4px;">${au.listensAllowed === 0 ? 'Écoutes illimitées' : `${au.listensAllowed} écoute(s) autorisée(s)`}</p>
            <p style="font-size:12px;color:#374151;font-style:italic;margin:0;overflow-wrap:break-word;">${au.instruction}</p>
          </div>
          ${au.points && !hidePoints ? `<div style="font-weight:bold;white-space:nowrap;">[${au.points} pts]</div>` : ''}
        </div>`;
        break;
      }

      case 'qrCode': {
        const qr = component as any;
        if (!qr.url) break;
        const size = Math.min(qr.size || 80, 120);
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size*4}x${size*4}&data=${encodeURIComponent(qr.url)}`;
        html += `<div style="text-align:center;margin:10px 0;overflow:hidden;">
          <img src="${qrUrl}" style="width:${size}px;height:${size}px;" crossorigin="anonymous" />
          ${qr.caption ? `<p style="font-size:11px;color:#6b7280;margin:4px 0 0;font-style:italic;">${qr.caption}</p>` : ''}
          <p style="font-size:10px;color:#9ca3af;margin:2px 0 0;word-break:break-all;">${qr.url}</p>
        </div>`;
        break;
      }

      case 'rubric': {
        const rb = component as any;
        html += `<div style="margin:10px 0;overflow:hidden;">
          ${rb.title ? `<p style="font-weight:bold;margin:0 0 6px;font-size:14px;">${rb.title}</p>` : ''}
          <table style="table-layout:fixed;width:100%;border-collapse:collapse;font-size:11px;">
            <thead><tr style="background:#fce7f3;">
              <th style="border:1px solid #374151;padding:5px;text-align:left;width:25%;">Critère</th>
              <th style="border:1px solid #374151;padding:5px;text-align:center;width:10%;">/ Pts</th>
              ${(rb.levels || []).map((l: string) => `<th style="border:1px solid #374151;padding:5px;text-align:center;">${l}</th>`).join('')}
            </tr></thead>
            <tbody>${(rb.criteria || []).map((c: any) =>
              `<tr><td style="border:1px solid #374151;padding:5px;font-weight:bold;word-break:break-word;">${c.label}</td>
              <td style="border:1px solid #374151;padding:5px;text-align:center;">${c.maxPoints}</td>
              ${(rb.levels || []).map((_: any, li: number) => `<td style="border:1px solid #374151;padding:5px;font-size:10px;word-break:break-word;">${c.descriptors?.[li] || ''}</td>`).join('')}
              </tr>`
            ).join('')}</tbody>
          </table>
        </div>`;
        break;
      }

      case 'scratchpad': {
        const sp = component as any;
        const h = sp.height || 160;
        const bg = sp.gridStyle === 'dots'
          ? 'radial-gradient(circle, #94a3b8 1px, transparent 1px) 0 0 / 20px 20px'
          : sp.gridStyle === 'squares'
          ? 'repeating-linear-gradient(0deg,transparent,transparent 19px,#e2e8f0 19px,#e2e8f0 20px),repeating-linear-gradient(90deg,transparent,transparent 19px,#e2e8f0 19px,#e2e8f0 20px)'
          : 'none';
        html += `<div style="border:2px solid #94a3b8;border-radius:8px;padding:8px;margin:8px 0;min-height:${h}px;background:${bg};">
          <p style="font-size:11px;color:#6b7280;margin:0 0 4px;font-style:italic;">${sp.label || 'Espace de calcul'}</p>
        </div>`;
        break;
      }

      case 'conditionalSection': {
        const cs = component as any;
        html += `<div style="border:2px solid #d946ef;border-radius:10px;padding:14px;margin:12px 0;background:#fdf4ff;overflow:hidden;">
          <p style="font-weight:bold;text-align:center;margin:0 0 10px;color:#86198f;font-size:14px;">${cs.instruction}</p>
          <div style="display:flex;align-items:center;gap:12px;">
            <div style="flex:1;border:1px solid #d946ef;border-radius:8px;padding:10px;text-align:center;background:white;">
              <p style="font-weight:bold;margin:0 0 4px;">${cs.leftTitle || 'Sujet A'}</p>
              ${!hidePoints ? `<p style="font-size:12px;color:#6b7280;margin:0;">/${cs.leftPoints} pts</p>` : ''}
            </div>
            <div style="width:40px;height:40px;border:2px solid #d946ef;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;color:#86198f;flex-shrink:0;font-size:13px;">${cs.separator}</div>
            <div style="flex:1;border:1px solid #d946ef;border-radius:8px;padding:10px;text-align:center;background:white;">
              <p style="font-weight:bold;margin:0 0 4px;">${cs.rightTitle || 'Sujet B'}</p>
              ${!hidePoints ? `<p style="font-size:12px;color:#6b7280;margin:0;">/${cs.rightPoints} pts</p>` : ''}
            </div>
          </div>
        </div>`;
        break;
      }

      case 'selfAssessment': {
        const sa2 = component as any;
        html += `<div style="margin:10px 0;overflow:hidden;">
          ${sa2.title ? `<p style="font-weight:bold;margin:0 0 6px;">${sa2.title}</p>` : ''}
          <table style="table-layout:fixed;width:100%;border-collapse:collapse;font-size:11px;">
            <thead><tr style="background:#cffafe;">
              <th style="border:1px solid #374151;padding:5px;text-align:left;width:50%;">Je suis capable de...</th>
              ${(sa2.levels || []).map((l: string) => `<th style="border:1px solid #374151;padding:5px;text-align:center;">${l}</th>`).join('')}
            </tr></thead>
            <tbody>${(sa2.criteria || []).map((c: any) =>
              `<tr><td style="border:1px solid #374151;padding:5px;word-break:break-word;">${c.label}</td>
              ${(sa2.levels || []).map(() => `<td style="border:1px solid #374151;padding:5px;text-align:center;">○</td>`).join('')}
              </tr>`
            ).join('')}</tbody>
          </table>
        </div>`;
        break;
      }

      case 'dictation': {
        const dc = component as any;
        html += `<div style="margin:8px 0;overflow:hidden;">
          ${dc.points && !hidePoints ? `<span style="float:right;font-weight:bold;">[${dc.points} pts]</span><div style="clear:right;"></div>` : ''}
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
            <span style="font-size:16px;">🎤</span>
            <p style="font-weight:bold;margin:0;font-style:italic;">${dc.instruction}</p>
          </div>
          ${Array.from({ length: dc.lineCount || 10 }).map(() =>
            `<div style="border-bottom:1px solid #374151;min-height:28px;margin-bottom:2px;"></div>`
          ).join('')}
        </div>`;
        break;
      }
    } // end switch

    html += '</div>';
  }
  html += '</div>';
  return html;
};

// ─── Correction grid PDF ─────────────────────────────────────────────────────
export const generateCorrectionGrid = async (title: string, components: ExamComponent[]) => {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = 20;
  const margin = 20;

  pdf.setFontSize(16);
  pdf.text(`Grille de correction : ${title}`, margin, y); y += 12;
  pdf.setFontSize(10);
  pdf.text('Nom: _______________________________', margin, y);
  pdf.text('Date: _____________', 130, y); y += 8;
  pdf.text('Prénom: ___________________________', margin, y); y += 14;

  pdf.setFont('helvetica', 'bold');
  pdf.text('Question', margin, y);
  pdf.text('Barème', margin + 90, y);
  pdf.text('Note', margin + 120, y);
  pdf.text('Observations', margin + 145, y);
  y += 5;
  pdf.line(margin, y, 195, y); y += 7;
  pdf.setFont('helvetica', 'normal');

  let qNum = 1;
  let totalPoints = 0;

  for (const c of components) {
    if ('points' in c && c.points) {
      if (y > 267) { pdf.addPage(); y = 20; }
      const pts = (c as any).points || 0;
      totalPoints += pts;
      const label = c.type === 'exerciseHeader' ? `Ex. ${(c as any).exerciseNumber}` : `Q${qNum}`;
      const desc = (c as any).question?.slice(0, 40) || (c as any).title?.slice(0, 40) || c.type;
      pdf.text(label, margin, y);
      pdf.text(desc + (desc.length >= 40 ? '…' : ''), margin + 18, y);
      pdf.text(`/ ${pts}`, margin + 90, y);
      pdf.text('_____', margin + 120, y);
      pdf.line(margin + 145, y + 2, 195, y + 2);
      qNum++;
      y += 10;
    }
  }

  y += 5;
  pdf.line(margin, y, 195, y); y += 7;
  pdf.setFont('helvetica', 'bold');
  pdf.text('TOTAL', margin, y);
  pdf.text(`/ ${totalPoints}`, margin + 90, y);
  pdf.text('_____', margin + 120, y);

  // Footer
  addFooter(pdf, title, 1, 1);
  pdf.save(`${title.replace(/[^a-z0-9]/gi, '_')}_correction.pdf`);
};

import jsPDF from 'jspdf';
import { ExamComponent } from '../types';

const A4_W = 210;
const A4_H = 297;
const MARGIN = 15;
const FOOTER_H = 12;

function addFooter(pdf: jsPDF, title: string, page: number, total: number) {
  const y = A4_H - FOOTER_H + 4;
  pdf.setDrawColor(180, 180, 180);
  pdf.setLineWidth(0.3);
  pdf.line(MARGIN, y - 2, A4_W - MARGIN, y - 2);
  pdf.setFontSize(8);
  pdf.setTextColor(120, 120, 120);
  pdf.text(`${title} — Feuille de réponses`, MARGIN, y + 2);
  pdf.text(`Page ${page} / ${total}`, A4_W / 2, y + 2, { align: 'center' });
  pdf.text(new Date().toLocaleDateString('fr-FR'), A4_W - MARGIN, y + 2, { align: 'right' });
  pdf.setTextColor(0, 0, 0);
}

export async function generateAnswerSheet(
  title: string,
  components: ExamComponent[]
): Promise<void> {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = MARGIN + 5;
  const lineH = 6;
  const maxY = A4_H - FOOTER_H - MARGIN;
  let pageNum = 1;
  let totalPages = 1; // We'll do 2-pass if needed, single pass is fine for now

  const checkPage = (needed: number) => {
    if (y + needed > maxY) {
      addFooter(pdf, title, pageNum, 999);
      pdf.addPage();
      pageNum++;
      y = MARGIN + 5;
    }
  };

  // ── Cover header ──
  pdf.setFontSize(16);
  pdf.setFont('helvetica', 'bold');
  pdf.text(`${title}`, A4_W / 2, y, { align: 'center' }); y += 8;
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  pdf.text('FEUILLE DE RÉPONSES', A4_W / 2, y, { align: 'center' }); y += 8;

  // Student info box
  pdf.setDrawColor(0);
  pdf.setLineWidth(0.5);
  pdf.rect(MARGIN, y, A4_W - 2 * MARGIN, 20);
  pdf.setFontSize(9);
  pdf.text('Nom: _________________________________', MARGIN + 3, y + 7);
  pdf.text('Prénom: ______________________________', MARGIN + 3, y + 14);
  pdf.text('Classe: _______________________________', A4_W / 2 + 3, y + 7);
  pdf.text(`Date: ${new Date().toLocaleDateString('fr-FR')}`, A4_W / 2 + 3, y + 14);
  y += 26;

  pdf.setFontSize(8);
  pdf.setTextColor(150, 150, 150);
  pdf.text('Ne rien écrire en dehors des espaces prévus', A4_W / 2, y, { align: 'center' });
  pdf.setTextColor(0, 0, 0);
  y += 8;

  let questionNum = 0;

  for (const comp of components) {
    const c = comp as any;

    switch (comp.type) {

      case 'exerciseHeader': {
        checkPage(14);
        pdf.setFillColor(224, 231, 255);
        pdf.rect(MARGIN, y, A4_W - 2 * MARGIN, 9, 'F');
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'bold');
        pdf.text(`Exercice ${c.exerciseNumber}${c.title ? ` : ${c.title}` : ''} — / ${c.points} pts`, MARGIN + 3, y + 6.5);
        pdf.setFont('helvetica', 'normal');
        y += 13;
        break;
      }

      case 'qcm': {
        questionNum++;
        checkPage(16);
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'bold');
        const qLabel = `Q${questionNum}.`;
        const qText = (c.question || '').slice(0, 80) + ((c.question || '').length > 80 ? '...' : '');
        pdf.text(`${qLabel} ${qText}`, MARGIN, y);
        if (c.points) pdf.text(`/ ${c.points}`, A4_W - MARGIN, y, { align: 'right' });
        y += 6;
        pdf.setFont('helvetica', 'normal');
        // Draw bubbles for each option
        const opts = c.options || [];
        const bubbleSpacing = Math.min(35, (A4_W - 2 * MARGIN) / Math.max(opts.length, 1));
        opts.forEach((opt: any, i: number) => {
          const bx = MARGIN + i * bubbleSpacing + 5;
          pdf.circle(bx, y - 1.5, 3);
          pdf.setFontSize(8);
          pdf.text(`${String.fromCharCode(65 + i)}`, bx + 5, y);
        });
        y += 8;
        break;
      }

      case 'trueFalse': {
        questionNum++;
        checkPage(8 + (c.statements || []).length * 7);
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'bold');
        pdf.text(`Q${questionNum}. Vrai ou Faux`, MARGIN, y);
        if (c.points) pdf.text(`/ ${c.points}`, A4_W - MARGIN, y, { align: 'right' });
        y += 5;
        pdf.setFont('helvetica', 'normal');
        (c.statements || []).forEach((stmt: any, i: number) => {
          checkPage(7);
          pdf.setFontSize(8);
          const stmtText = `${i + 1}. ${stmt.text}`.slice(0, 90);
          pdf.text(stmtText, MARGIN + 3, y);
          // V/F circles
          pdf.circle(A4_W - MARGIN - 18, y - 1.5, 3);
          pdf.text('V', A4_W - MARGIN - 18 + 5, y);
          pdf.circle(A4_W - MARGIN - 6, y - 1.5, 3);
          pdf.text('F', A4_W - MARGIN - 6 + 5, y);
          y += 7;
        });
        break;
      }

      case 'fillInBlanks': {
        questionNum++;
        const blanks = (c.content || '').match(/\[[^\]]+\]/g) || [];
        checkPage(8 + blanks.length * 8);
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'bold');
        pdf.text(`Q${questionNum}. Complétez les blancs`, MARGIN, y);
        if (c.points) pdf.text(`/ ${c.points}`, A4_W - MARGIN, y, { align: 'right' });
        y += 5;
        pdf.setFont('helvetica', 'normal');
        blanks.forEach((blank: string, i: number) => {
          checkPage(8);
          pdf.setFontSize(8);
          pdf.text(`Blanc ${i + 1}: `, MARGIN + 3, y);
          pdf.line(MARGIN + 22, y + 0.5, A4_W / 2, y + 0.5);
          y += 7;
        });
        break;
      }

      case 'shortAnswer': {
        questionNum++;
        const lines = c.lineCount || 2;
        checkPage(8 + lines * 7);
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'bold');
        const q = (c.question || '').slice(0, 100);
        pdf.text(`Q${questionNum}. ${q}`, MARGIN, y, { maxWidth: A4_W - 2 * MARGIN - 15 });
        if (c.points) pdf.text(`/ ${c.points}`, A4_W - MARGIN, y, { align: 'right' });
        y += 6;
        pdf.setFont('helvetica', 'normal');
        for (let i = 0; i < lines; i++) {
          checkPage(7);
          pdf.line(MARGIN, y, A4_W - MARGIN, y);
          y += 7;
        }
        y += 2;
        break;
      }

      case 'writingArea': {
        questionNum++;
        const lines = c.lineCount || 10;
        checkPage(10);
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'bold');
        pdf.text(`Q${questionNum}. Réponse rédigée`, MARGIN, y);
        if (c.points) pdf.text(`/ ${c.points}`, A4_W - MARGIN, y, { align: 'right' });
        y += 6;
        for (let i = 0; i < lines; i++) {
          checkPage(7);
          pdf.setLineWidth(0.2);
          pdf.setDrawColor(180, 180, 180);
          pdf.line(MARGIN, y, A4_W - MARGIN, y);
          pdf.setDrawColor(0, 0, 0);
          y += 7;
        }
        y += 3;
        break;
      }

      case 'matching': {
        questionNum++;
        const left = c.leftColumn || [];
        checkPage(10 + left.length * 8);
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'bold');
        pdf.text(`Q${questionNum}. Correspondance`, MARGIN, y);
        if (c.points) pdf.text(`/ ${c.points}`, A4_W - MARGIN, y, { align: 'right' });
        y += 5;
        pdf.setFont('helvetica', 'normal');
        left.forEach((_: any, i: number) => {
          checkPage(7);
          pdf.setFontSize(8);
          pdf.text(`${i + 1}. →`, MARGIN + 3, y);
          pdf.line(MARGIN + 15, y + 0.5, MARGIN + 50, y + 0.5);
          y += 7;
        });
        break;
      }

      case 'ordering': {
        questionNum++;
        const items = c.items || [];
        checkPage(10 + items.length * 8);
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'bold');
        pdf.text(`Q${questionNum}. Remise en ordre`, MARGIN, y);
        if (c.points) pdf.text(`/ ${c.points}`, A4_W - MARGIN, y, { align: 'right' });
        y += 5;
        pdf.setFont('helvetica', 'normal');
        const shuffled = [...items].sort(() => Math.random() - 0.5);
        shuffled.forEach((item: any, i: number) => {
          checkPage(8);
          pdf.setFontSize(8);
          pdf.text(`${i + 1}. ${item.text}`, MARGIN + 3, y);
          pdf.text('Ordre: ____', A4_W - MARGIN - 30, y);
          y += 7;
        });
        break;
      }

      case 'dictation': {
        questionNum++;
        const lines = c.lineCount || 10;
        checkPage(10);
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'bold');
        pdf.text(`Q${questionNum}. 🎤 Dictée`, MARGIN, y);
        if (c.points) pdf.text(`/ ${c.points}`, A4_W - MARGIN, y, { align: 'right' });
        y += 5;
        pdf.setFontSize(8);
        pdf.setFont('helvetica', 'italic');
        pdf.text(c.instruction || '', MARGIN + 3, y);
        y += 6;
        pdf.setFont('helvetica', 'normal');
        for (let i = 0; i < lines; i++) {
          checkPage(7);
          pdf.setLineWidth(0.2);
          pdf.setDrawColor(180, 180, 180);
          pdf.line(MARGIN, y, A4_W - MARGIN, y);
          pdf.setDrawColor(0, 0, 0);
          y += 7;
        }
        break;
      }

      case 'selfAssessment': {
        checkPage(14 + (c.criteria || []).length * 8);
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'bold');
        pdf.text(c.title || 'Auto-évaluation', MARGIN, y); y += 5;
        pdf.setFont('helvetica', 'normal');
        // Header row
        const colW = (A4_W - 2 * MARGIN - 80) / Math.max((c.levels || []).length, 1);
        pdf.setFontSize(8);
        (c.levels || []).forEach((l: string, i: number) => {
          pdf.text(l.slice(0, 12), MARGIN + 80 + i * colW, y);
        });
        y += 5;
        (c.criteria || []).forEach((cr: any) => {
          checkPage(8);
          pdf.text(cr.label.slice(0, 45), MARGIN + 3, y);
          (c.levels || []).forEach((_: any, i: number) => {
            pdf.circle(MARGIN + 80 + i * colW + 4, y - 1.5, 2.5);
          });
          y += 8;
        });
        break;
      }

      case 'pageBreak':
        addFooter(pdf, title, pageNum, 999);
        pdf.addPage();
        pageNum++;
        y = MARGIN + 5;
        break;

      default:
        break;
    }
  }

  // Final footer on all pages
  addFooter(pdf, title, pageNum, pageNum);
  // Update all previous page footers would need 2-pass — acceptable limitation
  pdf.save(`${title.replace(/[^a-z0-9]/gi, '_')}_feuille_reponses.pdf`);
}

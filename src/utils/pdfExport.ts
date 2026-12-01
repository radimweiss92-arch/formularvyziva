import { jsPDF } from 'jspdf';
import {
  EvaluationOutcome,
  FeedProduct,
  QuestionConfig,
  QuestionnaireAnswers,
} from '../types/questionnaire';

interface LoadedFonts {
  regularBase64: string;
  boldBase64: string;
}

let fontCachePromise: Promise<LoadedFonts> | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(chunk));
  }
  return btoa(binary);
}

async function loadCzechFonts(): Promise<LoadedFonts> {
  if (!fontCachePromise) {
    fontCachePromise = (async () => {
      const [regRes, boldRes] = await Promise.all([
        fetch('/fonts/DejaVuSans.ttf'),
        fetch('/fonts/DejaVuSans-Bold.ttf'),
      ]);
      if (!regRes.ok || !boldRes.ok) {
        throw new Error('Nepodařilo se načíst fonty pro PDF.');
      }
      const [regBuf, boldBuf] = await Promise.all([
        regRes.arrayBuffer(),
        boldRes.arrayBuffer(),
      ]);
      return {
        regularBase64: arrayBufferToBase64(regBuf),
        boldBase64: arrayBufferToBase64(boldBuf),
      };
    })();
  }
  return fontCachePromise;
}

function slugifyFilename(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const FORM_LABEL: Record<FeedProduct['form'], string> = {
  balancer: 'Balancer / granule',
  granule: 'Granule',
  musli: 'Müsli / řezanka',
  mash: 'Mash / slobber',
};

function formatAnswerForPdf(
  q: QuestionConfig,
  answers: QuestionnaireAnswers
): string | null {
  const raw = answers[q.id];
  if (raw === undefined || raw === null) return null;

  if (Array.isArray(raw)) {
    if (raw.length === 0) return null;
    return raw
      .map((val) => q.options.find((o) => o.value === val)?.label ?? val)
      .join(', ');
  }

  const label = q.options.find((o) => o.value === raw)?.label ?? String(raw);
  if (q.id === 'q18' && raw === 'ano' && answers.q18_note?.trim()) {
    return `${label} (${answers.q18_note.trim()})`;
  }
  return label;
}

export async function exportHorseNutritionPdf(params: {
  horseName?: string;
  outcome: EvaluationOutcome;
  questions: QuestionConfig[];
  answers: QuestionnaireAnswers;
}): Promise<void> {
  const { horseName, outcome, questions, answers } = params;
  const fonts = await loadCzechFonts();

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  doc.addFileToVFS('DejaVuSans.ttf', fonts.regularBase64);
  doc.addFileToVFS('DejaVuSans-Bold.ttf', fonts.boldBase64);
  doc.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');
  doc.addFont('DejaVuSans-Bold.ttf', 'DejaVuSans', 'bold');
  doc.setFont('DejaVuSans', 'normal');

  const pageWidth = doc.internal.pageSize.getWidth(); // 210
  const pageHeight = doc.internal.pageSize.getHeight(); // 297
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  const bottomSafeY = pageHeight - 18;

  let y = 16;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomSafeY) {
      doc.addPage();
      y = 18;
    }
  };

  // Top brand accent strip
  doc.setFillColor(230, 93, 14); // #E65D0E
  doc.rect(0, 0, pageWidth, 4, 'F');

  // Header block
  doc.setFont('DejaVuSans', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(230, 93, 14);
  doc.text('KRMENÍ PRO KONĚ · VÝŽIVOVÁ PORADNA', margin, y);

  doc.setFont('DejaVuSans', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(98, 98, 98);
  doc.text(`Vyhodnoceno: ${outcome.evaluatedAt}`, pageWidth - margin, y, {
    align: 'right',
  });

  y += 7;
  doc.setFont('DejaVuSans', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(0, 1, 0);
  const titleText = horseName?.trim()
    ? `Krmný plán pro koně ${horseName.trim()}`
    : 'Individuální doporučení výživy koně';
  const titleLines = doc.splitTextToSize(titleText, contentWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 7.5;

  doc.setFont('DejaVuSans', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(98, 98, 98);
  doc.text(
    'Saint Jan s.r.o. · Výhradní distributor VOERMEESTERS, MASTERS a VENTE (krmeniprokone.cz)',
    margin,
    y
  );
  y += 4;

  // Hairline divider
  doc.setDrawColor(231, 222, 217);
  doc.setLineWidth(0.35);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // Profile Highlights Box
  if (outcome.profileHighlights.length > 0) {
    const profileStr = outcome.profileHighlights.join('  ·  ');
    const profileLines = doc.splitTextToSize(profileStr, contentWidth - 10);
    const boxH = 9 + profileLines.length * 4.5;
    ensureSpace(boxH + 4);

    doc.setFillColor(251, 247, 248); // #FBF7F8
    doc.setDrawColor(231, 222, 217);
    doc.roundedRect(margin, y, contentWidth, boxH, 2.5, 2.5, 'FD');

    doc.setFont('DejaVuSans', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(143, 108, 89);
    doc.text('SHRNUTÍ PROFILU KONĚ', margin + 5, y + 5.5);

    doc.setFont('DejaVuSans', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(0, 1, 0);
    doc.text(profileLines, margin + 5, y + 10.5);
    y += boxH + 5;
  }

  // Warnings & Safety notes
  if (outcome.warnings.length > 0 || outcome.safetyNotes.length > 0) {
    const warningItems: string[] = [
      ...outcome.warnings.map((w) => `${w.title}: ${w.description}`),
      ...outcome.safetyNotes,
    ];
    const wrappedWarnings = warningItems.map((item) =>
      doc.splitTextToSize(`• ${item}`, contentWidth - 10)
    );
    const totalLines = wrappedWarnings.reduce((acc, l) => acc + l.length, 0);
    const warnH = 11 + totalLines * 4.4 + wrappedWarnings.length * 1.2;

    ensureSpace(warnH + 4);
    doc.setFillColor(255, 246, 235); // #FFF6EB
    doc.setDrawColor(230, 93, 14);
    doc.roundedRect(margin, y, contentWidth, warnH, 2.5, 2.5, 'FD');

    doc.setFont('DejaVuSans', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(230, 93, 14);
    const warnHeading =
      outcome.status === 'consult_required'
        ? 'UPOZORNĚNÍ: Doporučena individuální konzultace s výživářem'
        : 'BEZPEČNOSTNÍ UPOZORNĚNÍ KE KRMNÉ DÁVCE';
    doc.text(warnHeading, margin + 5, y + 6);

    let wy = y + 11.5;
    doc.setFont('DejaVuSans', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(56, 56, 56);
    for (const lines of wrappedWarnings) {
      doc.text(lines, margin + 5, wy);
      wy += lines.length * 4.4 + 1.2;
    }
    y += warnH + 6;
  }

  // Recommended Products Section
  if (outcome.status === 'recommended' && outcome.recommendations.length > 0) {
    ensureSpace(14);
    doc.setFont('DejaVuSans', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(0, 1, 0);
    doc.text('Doporučená krmiva', margin, y);
    y += 5;

    outcome.recommendations.forEach((rec, index) => {
      const p = rec.product;
      const isPrimary = index === 0;
      const reasonLinesList = rec.reasons.map((r) =>
        doc.splitTextToSize(`• ${r}`, contentWidth - 12)
      );
      const reasonsHeight = reasonLinesList.reduce(
        (acc, lines) => acc + lines.length * 4.2 + 1,
        0
      );
      const dosageLines = rec.dosageNote
        ? doc.splitTextToSize(rec.dosageNote, contentWidth - 16)
        : [];
      const dosageHeight = dosageLines.length > 0 ? 7 + dosageLines.length * 4.2 : 0;

      const cardH = 34 + reasonsHeight + (dosageHeight > 0 ? dosageHeight + 3 : 0) + 7;
      ensureSpace(cardH + 5);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(isPrimary ? 230 : 216, isPrimary ? 93 : 206, isPrimary ? 14 : 202);
      doc.setLineWidth(isPrimary ? 0.5 : 0.3);
      doc.roundedRect(margin, y, contentWidth, cardH, 2.5, 2.5, 'FD');

      let cy = y + 6;

      // Top metadata row
      doc.setFont('DejaVuSans', 'bold');
      doc.setFontSize(8);
      if (isPrimary) {
        doc.setTextColor(230, 93, 14);
      } else {
        doc.setTextColor(98, 98, 98);
      }
      const badgeLabel = isPrimary
        ? 'HLAVNÍ DOPORUČENÍ'
        : `VHODNÁ ALTERNATIVA Č. ${index + 1}`;
      doc.text(
        `${badgeLabel}  ·  ${p.brand}  ·  ${FORM_LABEL[p.form]}  ·  SKU: ${p.shoptetCode}`,
        margin + 5,
        cy
      );

      doc.setTextColor(0, 1, 0);
      doc.text(
        `${p.priceCzk.toLocaleString('cs-CZ')} Kč / ${p.packageWeightKg} kg`,
        pageWidth - margin - 5,
        cy,
        { align: 'right' }
      );

      cy += 6;
      doc.setFont('DejaVuSans', 'bold');
      doc.setFontSize(12.5);
      doc.setTextColor(0, 1, 0);
      doc.text(p.name, margin + 5, cy);

      cy += 5.5;
      // Nutrient strip
      doc.setFillColor(251, 247, 248);
      doc.roundedRect(margin + 5, cy, contentWidth - 10, 9.5, 1.5, 1.5, 'F');
      const stats = [
        `Škrob: ${p.starchPct.toFixed(1)} %`,
        `Cukr: ${p.sugarPct.toFixed(1)} %`,
        `Bílkoviny: ${p.proteinPct.toFixed(1)} %`,
        `Vláknina: ${p.fiberPct.toFixed(1)} %`,
        `DE: ${p.digestibleEnergyMj.toFixed(1)} MJ/kg`,
      ];
      doc.setFont('DejaVuSans', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(56, 56, 56);
      const colW = (contentWidth - 14) / stats.length;
      stats.forEach((st, sIdx) => {
        doc.text(st, margin + 7 + sIdx * colW, cy + 6);
      });

      cy += 14;
      // Reasons
      doc.setFont('DejaVuSans', 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(56, 56, 56);
      for (const lines of reasonLinesList) {
        doc.text(lines, margin + 5, cy);
        cy += lines.length * 4.2 + 1;
      }

      // Dosage note
      if (dosageLines.length > 0) {
        cy += 1.5;
        const dH = 4.5 + dosageLines.length * 4.2;
        doc.setFillColor(224, 242, 227); // #E0F2E3
        doc.roundedRect(margin + 5, cy, contentWidth - 10, dH, 1.5, 1.5, 'F');
        doc.setFont('DejaVuSans', 'bold');
        doc.setFontSize(8.3);
        doc.setTextColor(3, 132, 57);
        doc.text(dosageLines, margin + 8, cy + 4.5);
        cy += dH + 2;
      }

      // Link to product
      doc.setFont('DejaVuSans', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(230, 93, 14);
      doc.textWithLink(`Otevřít produkt na krmeniprokone.cz →`, margin + 5, y + cardH - 4, {
        url: p.urlSlug,
      });

      y += cardH + 5;
    });

    if (!outcome.canShowDosage && outcome.dosageBlockedReason) {
      const noteLines = doc.splitTextToSize(
        `Poznámka k dávkování: ${outcome.dosageBlockedReason}`,
        contentWidth
      );
      ensureSpace(noteLines.length * 4.5 + 4);
      doc.setFont('DejaVuSans', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(98, 98, 98);
      doc.text(noteLines, margin, y);
      y += noteLines.length * 4.5 + 4;
    }
  }

  // Alternative Category
  if (outcome.alternativeCategory) {
    const catDesc = outcome.categoryReason || outcome.alternativeCategory.description;
    const catLines = doc.splitTextToSize(catDesc, contentWidth - 10);
    const catH = 19 + catLines.length * 4.3;
    ensureSpace(catH + 6);

    doc.setFillColor(251, 247, 248);
    doc.setDrawColor(231, 222, 217);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y, contentWidth, catH, 2.5, 2.5, 'FD');

    doc.setFont('DejaVuSans', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(98, 98, 98);
    doc.text('ALTERNATIVNÍ DOPORUČENÍ KATEGORIE', margin + 5, y + 5.5);

    doc.setFont('DejaVuSans', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(0, 1, 0);
    doc.text(outcome.alternativeCategory.name, margin + 5, y + 11.5);

    doc.setFont('DejaVuSans', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(56, 56, 56);
    doc.text(catLines, margin + 5, y + 16.5);

    doc.setFont('DejaVuSans', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(230, 93, 14);
    doc.textWithLink(
      `Zobrazit kategorii na krmeniprokone.cz →`,
      margin + 5,
      y + catH - 3.5,
      { url: outcome.alternativeCategory.urlSlug }
    );

    y += catH + 6;
  }

  // Answered Questions Summary Table
  const answeredRows = questions
    .map((q) => ({
      number: q.number,
      title: q.title,
      answerText: formatAnswerForPdf(q, answers),
    }))
    .filter((r): r is { number: number; title: string; answerText: string } => Boolean(r.answerText));

  if (answeredRows.length > 0) {
    ensureSpace(18);
    doc.setFont('DejaVuSans', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(0, 1, 0);
    doc.text('Přehled zadaných odpovědí v dotazníku', margin, y);
    y += 5;

    answeredRows.forEach((row, idx) => {
      const qLines = doc.splitTextToSize(`${row.number}. ${row.title}`, contentWidth * 0.52);
      const aLines = doc.splitTextToSize(row.answerText, contentWidth * 0.44);
      const rowH = Math.max(qLines.length, aLines.length) * 4.2 + 3.5;

      ensureSpace(rowH + 2);
      if (idx % 2 === 0) {
        doc.setFillColor(251, 247, 248);
        doc.rect(margin, y, contentWidth, rowH, 'F');
      }
      doc.setFont('DejaVuSans', 'normal');
      doc.setFontSize(8.3);
      doc.setTextColor(98, 98, 98);
      doc.text(qLines, margin + 2.5, y + 4.2);

      doc.setFont('DejaVuSans', 'bold');
      doc.setTextColor(0, 1, 0);
      doc.text(aLines, margin + contentWidth * 0.55, y + 4.2);

      y += rowH;
    });

    y += 5;
  }

  // Veterinary disclaimer box
  const vetText =
    'Tento výživový plán slouží jako orientační odborné doporučení a nenahrazuje veterinární vyšetření. Při akutních zdravotních příznacích (kolika, schvácení kopyt, náhlé nechutenství) ihned kontaktujte veterináře. Potřebujete-li individuální konzultaci, kontaktujte poradnu Saint Jan s.r.o. na krmeni@saintjan.cz nebo +420 739 990 118.';
  const vetLines = doc.splitTextToSize(vetText, contentWidth - 8);
  const vetH = 6 + vetLines.length * 4;
  ensureSpace(vetH + 4);
  doc.setFillColor(245, 235, 234);
  doc.roundedRect(margin, y, contentWidth, vetH, 2, 2, 'F');
  doc.setFont('DejaVuSans', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(56, 56, 56);
  doc.text(vetLines, margin + 4, y + 5);

  // Page footers on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(231, 222, 217);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);

    doc.setFont('DejaVuSans', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 120, 120);
    doc.text(
      'krmeniprokone.cz · Saint Jan s.r.o. · Výživová poradna',
      margin,
      pageHeight - 8.5
    );
    doc.text(`Strana ${p} / ${totalPages}`, pageWidth - margin, pageHeight - 8.5, {
      align: 'right',
    });
  }

  const horseSlug = horseName?.trim() ? slugifyFilename(horseName.trim()) : '';
  const filename = horseSlug
    ? `krmny-plan-${horseSlug}.pdf`
    : 'krmny-plan-krmeniprokone.pdf';
  doc.save(filename);
}

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const nf = new Intl.NumberFormat('ru-RU');

const COLORS = {
  ink: '#1a1a1a',
  muted: '#6b6b6b',
  line: '#e0e0e0',
  rowAlt: '#fafafa',
  highlight: '#fdf1cf',
  highlightBorder: '#d9a62e',
  danger: '#fbe9e9',
  dangerBorder: '#d98b8b',
};

function formatPrice(n) {
  return `${nf.format(Math.round(Number(n) || 0))} so‘m`;
}

// Dates are shown in Tashkent time regardless of where the server runs
function formatDate(value) {
  const d = new Date(new Date(value).getTime() + 5 * 3600 * 1000);
  return `${d.getUTCDate()}-${MONTHS[d.getUTCMonth()]}, ${d.getUTCFullYear()}`;
}

function ensureSpace(doc, needed) {
  if (doc.y + needed > doc.page.height - doc.page.margins.bottom) doc.addPage();
}

function drawTable(doc, { columns, rows, rowHighlight, highlightColor, emptyText }) {
  const startX = doc.page.margins.left;
  const tableWidth = columns.reduce((s, c) => s + c.width, 0);
  const rowHeight = 22;

  const drawHeaderRow = () => {
    const y = doc.y;
    doc.rect(startX, y, tableWidth, rowHeight).fill(COLORS.ink);
    let x = startX;
    doc.font('Helvetica-Bold').fontSize(9);
    columns.forEach((c) => {
      doc.fillColor('#ffffff').text(c.label, x + 8, y + 6, { width: c.width - 16, align: c.align || 'left' });
      x += c.width;
    });
    doc.y = y + rowHeight;
  };

  ensureSpace(doc, rowHeight * 2);
  drawHeaderRow();

  if (!rows.length) {
    const y = doc.y;
    doc.rect(startX, y, tableWidth, rowHeight).fillAndStroke('#ffffff', COLORS.line);
    doc.font('Helvetica').fontSize(9.5).fillColor(COLORS.muted).text(emptyText || '—', startX + 8, y + 6, { width: tableWidth - 16 });
    doc.y = y + rowHeight;
    return;
  }

  doc.font('Helvetica').fontSize(9.5);
  rows.forEach((row, idx) => {
    if (doc.y + rowHeight > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
      drawHeaderRow();
    }
    const y = doc.y;
    const bg = rowHighlight && rowHighlight(row, idx) ? highlightColor : idx % 2 === 0 ? '#ffffff' : COLORS.rowAlt;
    doc.rect(startX, y, tableWidth, rowHeight).fillAndStroke(bg, COLORS.line);
    let x = startX;
    columns.forEach((c) => {
      doc.fillColor(COLORS.ink).font('Helvetica').fontSize(9.5).text(String(row[c.key] ?? ''), x + 8, y + 6, {
        width: c.width - 16,
        align: c.align || 'left',
        ellipsis: true,
      });
      x += c.width;
    });
    doc.y = y + rowHeight;
  });
}

export function buildReportPdf(doc, data) {
  const { periodTitle, periodPhrase, periodStart, periodEnd, totalRevenue, totalUnits, totalOrders, bambooBestSeller, topProducts, worstSellers, unsoldCount } = data;
  const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  doc.font('Helvetica-Bold').fontSize(20).fillColor(COLORS.ink).text(`${periodTitle} savdo hisoboti`);
  doc.font('Helvetica').fontSize(10).fillColor(COLORS.muted).text(`Davr: ${formatDate(periodStart)} — ${formatDate(periodEnd)}`);
  doc.text(`Hisobot yaratilgan sana: ${formatDate(new Date())}`);
  doc.moveDown(1);

  // ---- Summary cards ----
  const gap = 12;
  const boxW = (contentWidth - 2 * gap) / 3;
  const boxH = 54;
  const summaryY = doc.y;
  [
    { label: 'Umumiy savdo', value: formatPrice(totalRevenue) },
    { label: 'Buyurtmalar soni', value: nf.format(totalOrders) },
    { label: 'Sotilgan birliklar', value: nf.format(totalUnits) },
  ].forEach((s, i) => {
    const x = doc.page.margins.left + i * (boxW + gap);
    doc.roundedRect(x, summaryY, boxW, boxH, 8).fillAndStroke('#f6f6f6', COLORS.line);
    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(9).text(s.label, x + 12, summaryY + 10, { width: boxW - 24 });
    doc.fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(15).text(s.value, x + 12, summaryY + 26, { width: boxW - 24 });
  });
  doc.y = summaryY + boxH + 24;

  // ---- Bamboo best seller (ranked at the top, highlighted) ----
  doc.font('Helvetica-Bold').fontSize(13).fillColor(COLORS.ink).text('ENG KO‘P SOTILGAN BAMBUK PANEL');
  doc.moveDown(0.3);

  if (bambooBestSeller) {
    const boxX = doc.page.margins.left;
    const boxY = doc.y;
    const boxH2 = 72;
    doc.roundedRect(boxX, boxY, contentWidth, boxH2, 10).fillAndStroke(COLORS.highlight, COLORS.highlightBorder);

    doc.font('Helvetica-Bold').fontSize(8.5).fillColor(COLORS.highlightBorder).text('TOP SOTUVCHI • 1-ORIN', boxX + 16, boxY + 12);
    doc.font('Helvetica-Bold').fontSize(14).fillColor(COLORS.ink).text(bambooBestSeller.name, boxX + 16, boxY + 28, { width: contentWidth - 230 });
    doc.font('Helvetica').fontSize(9.5).fillColor(COLORS.muted).text(`Kategoriya: ${bambooBestSeller.category || 'Bambuk panellar'}`, boxX + 16, boxY + 50, { width: contentWidth - 230 });

    doc.font('Helvetica-Bold').fontSize(13).fillColor(COLORS.ink).text(`${nf.format(bambooBestSeller.quantity)} dona sotildi`, boxX + contentWidth - 210, boxY + 20, { width: 194, align: 'right' });
    doc.font('Helvetica').fontSize(10.5).fillColor(COLORS.muted).text(formatPrice(bambooBestSeller.revenue), boxX + contentWidth - 210, boxY + 40, { width: 194, align: 'right' });

    doc.y = boxY + boxH2 + 20;
  } else {
    doc.font('Helvetica').fontSize(10).fillColor(COLORS.muted).text(`${periodPhrase} bambuk panellardan birortasi sotilmadi.`);
    doc.moveDown(1.3);
  }

  // ---- Other top-selling products ----
  ensureSpace(doc, 60);
  doc.font('Helvetica-Bold').fontSize(13).fillColor(COLORS.ink).text('Boshqa ko‘p sotilgan mahsulotlar');
  doc.moveDown(0.4);
  drawTable(doc, {
    columns: [
      { key: 'rank', label: '#', width: 28 },
      { key: 'name', label: 'Mahsulot', width: contentWidth - 28 - 130 - 60 - 80, align: 'left' },
      { key: 'category', label: 'Kategoriya', width: 130 },
      { key: 'quantity', label: 'Soni', width: 60, align: 'right' },
      { key: 'revenue', label: 'Summasi', width: 80, align: 'right' },
    ],
    rows: topProducts.map((p, i) => ({
      rank: String(i + 1),
      name: p.name,
      category: p.category || '—',
      quantity: nf.format(p.quantity),
      revenue: formatPrice(p.revenue),
    })),
    emptyText: `${periodPhrase} boshqa sotuvlar bo‘lmadi.`,
  });

  doc.moveDown(1.6);

  // ---- Unsold / lowest-selling products ----
  ensureSpace(doc, 90);
  doc.font('Helvetica-Bold').fontSize(13).fillColor(COLORS.ink)
    .text(unsoldCount > 0 ? `Sotilmagan mahsulotlar (${nf.format(unsoldCount)} ta)` : 'Eng kam sotilgan mahsulotlar');
  doc.font('Helvetica').fontSize(9).fillColor(COLORS.muted)
    .text('E’tibor talab qiladigan mahsulotlar — reklama, chegirma yoki assortimentni qayta ko‘rib chiqish tavsiya etiladi.', { width: contentWidth });
  doc.moveDown(0.4);
  drawTable(doc, {
    columns: [
      { key: 'rank', label: '#', width: 28 },
      { key: 'name', label: 'Mahsulot', width: contentWidth - 28 - 130 - 90, align: 'left' },
      { key: 'category', label: 'Kategoriya', width: 130 },
      { key: 'quantity', label: 'Sotilgan', width: 90, align: 'right' },
    ],
    rows: worstSellers.map((p, i) => ({
      rank: String(i + 1),
      name: p.name,
      category: p.category || '—',
      quantity: nf.format(p.quantity),
    })),
    rowHighlight: (_row, idx) => worstSellers[idx]?.quantity === 0,
    highlightColor: COLORS.danger,
    emptyText: 'Barcha mahsulotlar yaxshi sotilmoqda — sotilmagan mahsulot yo‘q.',
  });
}

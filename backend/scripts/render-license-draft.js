const fs = require('node:fs');
const path = require('node:path');
const PDFDocument = require('pdfkit');

// Standalone review artifact: never issues a certificate or writes to the database.
const source = path.resolve(__dirname, '../../docs/giay-phep-su-dung-nhac-du-thao.md');
const outputPath = path.resolve(process.argv[2] || '/private/tmp/b2b-giay-phep-du-thao.pdf');
const fonts = path.resolve(__dirname, '../assets/fonts');
const doc = new PDFDocument({ size: 'A4', margin: 52, bufferPages: true,
  info: { Title: 'Dự thảo giấy phép sử dụng nhạc', Author: 'B2B Music — bản soạn để rà soát' } });
doc.registerFont('Regular', path.join(fonts, 'BeVietnamPro-Regular.ttf'));
doc.registerFont('Bold', path.join(fonts, 'BeVietnamPro-Bold.ttf'));
const stream = fs.createWriteStream(outputPath, { mode: 0o600 });
doc.pipe(stream);
const paintPage = () => doc.save().rect(0, 0, doc.page.width, doc.page.height).fill('#ffffff').restore();
paintPage();
doc.on('pageAdded', paintPage);
const textOptions = { features: { liga: false, clig: false }, lineGap: 3 };
for (const block of fs.readFileSync(source, 'utf8').trim().split(/\n\s*\n/)) {
  if (block.startsWith('# ')) {
    doc.font('Bold').fontSize(19).fillColor('#263238').text(block.slice(2), textOptions);
  } else if (block.startsWith('## ')) {
    if (doc.y > doc.page.height - 130) doc.addPage();
    doc.font('Bold').fontSize(12).fillColor('#7a571a').text(block.slice(3), textOptions);
  } else {
    doc.font('Regular').fontSize(10).fillColor('#263238')
      .text(block.replace(/^\- /gm, '• '), textOptions);
  }
  doc.moveDown(0.65);
}
const range = doc.bufferedPageRange();
for (let page = 0; page < range.count; page++) {
  doc.switchToPage(page);
  const bottomMargin = doc.page.margins.bottom;
  doc.page.margins.bottom = 0;
  doc.save();
  doc.rect(52, 18, doc.page.width - 104, 22).fill('#fff1e8');
  doc.font('Bold').fontSize(8).fillColor('#a54728')
    .text('DỰ THẢO — CHƯA PHÁT HÀNH — KHÔNG CẤP QUYỀN SỬ DỤNG', 52, 24,
      { width: doc.page.width - 104, align: 'center', lineBreak: false, ...textOptions });
  doc.font('Regular').fontSize(8).fillColor('#6b7280')
    .text(`Bản soạn để rà soát · 25/11/2026 · Trang ${page + 1}/${range.count}`, 52, doc.page.height - 30,
      { width: doc.page.width - 104, align: 'center', lineBreak: false, ...textOptions });
  doc.restore();
  doc.page.margins.bottom = bottomMargin;
}
stream.on('finish', () => console.log(JSON.stringify({ outputPath, pages: range.count, draft: true })));
stream.on('error', error => { console.error(error.message); process.exitCode = 1; });
doc.on('error', error => { console.error(error.message); process.exitCode = 1; });
doc.end();

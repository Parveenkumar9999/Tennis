import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

export const RECEIPTS_DIR = path.resolve(process.cwd(), 'receipts');

export interface ReceiptPdfPayload {
  receipt_number: string;
  transaction_id: string;
  payment_status: string;
  paid_at: string | Date;
  student_name: string;
  student_code: string;
  coach_name: string;
  plan_name: string;
  billing_month: string;
  payment_method: string;
  amount: number;
}

export function resolveReceiptPath(receiptNumber: string): string {
  const safeName = `${path.basename(receiptNumber).replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`;
  const resolved = path.resolve(RECEIPTS_DIR, safeName);
  if (!resolved.startsWith(RECEIPTS_DIR + path.sep)) {
    throw new Error('Invalid receipt path');
  }
  return resolved;
}

export function generateReceiptPDF(data: ReceiptPdfPayload): Promise<{ fullPath: string; relativePath: string }> {
  if (!fs.existsSync(RECEIPTS_DIR)) {
    fs.mkdirSync(RECEIPTS_DIR, { recursive: true });
  }

  const safeNumber = data.receipt_number.replace(/[^a-zA-Z0-9_-]/g, '');
  const fullPath = resolveReceiptPath(safeNumber);
  const relativePath = `/receipts/${safeNumber}.pdf`;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const stream = fs.createWriteStream(fullPath);

    doc.pipe(stream);

    doc.rect(0, 0, doc.page.width, 120).fill('#060D1A');
    doc.circle(74, 60, 26).lineWidth(3).stroke('#9AE600');
    doc.fillColor('#9AE600').fontSize(14).font('Helvetica-Bold').text('PA', 63, 54);

    const academyName = process.env.ACADEMY_NAME || 'PRO ACE TENNIS ACADEMY';
    const academyAddress = process.env.ACADEMY_ADDRESS || 'Microtech Greenburg, Sector 86, Gurugram, Haryana';
    const academyPhone = process.env.ACADEMY_PHONE || '+91 8506077343';
    const academyUpi = process.env.ACADEMY_UPI_ID || '8506077343@fam';

    doc.fillColor('#FFFFFF').fontSize(22).font('Helvetica-Bold').text(academyName, 118, 34);
    doc.fillColor('#9AE600').fontSize(10).font('Helvetica-Bold').text('OFFICIAL VERIFIED PAYMENT RECEIPT', 118, 63);
    doc.fillColor('#CBD5E1').fontSize(9).font('Helvetica').text(academyAddress, 118, 80);
    doc.text(`Phone: ${academyPhone}  |  UPI: ${academyUpi}`, 118, 94);

    doc.fillColor('#0F172A').fontSize(13).font('Helvetica-Bold').text('PAYMENT RECEIPT DETAILS', 50, 148);
    doc.moveTo(50, 168).lineTo(545, 168).strokeColor('#9AE600').lineWidth(2).stroke();

    const rows: Array<[string, string]> = [
      ['Receipt Number', data.receipt_number],
      ['Transaction ID', data.transaction_id],
      ['Payment Status', `${data.payment_status} (Verified)`],
      ['Payment Date', new Date(data.paid_at).toLocaleString('en-IN')],
      ['Student Name', data.student_name],
      ['Student ID', data.student_code],
      ['Assigned Coach', data.coach_name || 'Parveen'],
      ['Fee Plan / Billing', `${data.plan_name} (${data.billing_month})`],
      ['Payment Method', data.payment_method],
      ['Amount Paid', `INR ${Number(data.amount).toFixed(2)}`],
    ];

    let y = 186;
    rows.forEach(([label, value], idx) => {
      if (idx % 2 === 0) {
        doc.rect(50, y - 6, 495, 28).fill('#F8FAFC');
      }
      doc.fillColor('#475569').fontSize(10).font('Helvetica-Bold').text(label, 64, y + 2);
      doc
        .fillColor(label === 'Payment Status' ? '#15803D' : '#0F172A')
        .fontSize(10)
        .font(label === 'Amount Paid' || label === 'Payment Status' ? 'Helvetica-Bold' : 'Helvetica')
        .text(value, 240, y + 2);
      y += 30;
    });

    doc.rect(50, y + 24, 495, 70).lineWidth(1).strokeColor('#CBD5E1').stroke();
    doc.fillColor('#060D1A').fontSize(10).font('Helvetica-Bold').text('VERIFIED BY PRO ACE TENNIS ACADEMY ACCOUNTS', 66, y + 38);
    doc
      .fillColor('#475569')
      .fontSize(9)
      .font('Helvetica')
      .text('Fee Schedule: 3 Days/Week = INR 2,500/month  |  5 Days/Week = INR 3,000/month.', 66, y + 55)
      .text('Head Coach & Super Admin: Parveen  |  Support: info@proacetennis.com', 66, y + 70);

    doc.end();

    stream.on('finish', () => resolve({ fullPath, relativePath }));
    stream.on('error', reject);
  });
}

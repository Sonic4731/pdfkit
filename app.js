import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3000;

app.use(express.json());
app.set("trust proxy", true);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '/views/theme-tokyo.html'));
});

app.get(`/documentmanagementportal/api/DocumentExternalLink/:id`, async (req, res) => {
  try {
    const id = decodeURIComponent(req.params.id);

    const filePath = path.join(__dirname, `data/${id}.json`);

    const fakturData = JSON.parse(fs.readFileSync(filePath, "utf8"));

    const doc = new PDFDocument({ size: "A4", margin: 0 });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename=${fakturData.perusahaan.nama}.pdf`);

    doc.pipe(res);

    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;

    const left = 30;
    const right = pageWidth - 30;

    const outer = 30;

    let yy = 30;

    const tableLeft = outer + 5;
    const tableRight = pageWidth - outer - 5;
    const tableWidth = tableRight - tableLeft;

    let y = outer + 88;

    /* BORDER */

    doc.rect(
      outer,
      outer,
      pageWidth - outer * 2,
      pageHeight - outer * 2
    ).stroke();

    doc.rect(left, yy, right - left, pageHeight - 60).stroke();


    /* JUDUL */

    doc.font("Helvetica-Bold")
      .fontSize(15)
      .text("Faktur Pajak", 0, yy + 15, { align: "center" });

    yy += 40;


    /* HEADER KANAN */

    doc.font("Helvetica")
      .fontSize(10)
      .text(`Nama: ${fakturData.pengusaha.nama}`, pageWidth - 268, yy)
      .text(`Alamat: ${fakturData.pengusaha.alamat}`, pageWidth - 268, yy + 12)
      .text(`${fakturData.pengusaha.kota}`, pageWidth - 268, yy + 24)
      .text(`${fakturData.pengusaha.kode}`, pageWidth - 268, yy + 36);

    yy += 70;


    /* HEADER TABEL */

    doc.rect(tableLeft, y, tableWidth, 20).stroke();

    doc.fontSize(10)
      .text(
        `Kode dan Nomor Seri Faktur Pajak: ${fakturData.perusahaan.nomor_seri}`,
        tableLeft + 10,
        y + 7
      );


    /* PKP */

    doc.rect(tableLeft, y, tableWidth, 40).stroke();

    doc.fontSize(10)
      .text("Pengusaha Kena Pajak: ", tableLeft + 10, y + 27);


    /* DATA PERUSAHAAN */

    doc.rect(tableLeft, y, tableWidth, 90).stroke();

    doc.fontSize(10)
      .text(`Nama: ${fakturData.pengusaha.nama}`, tableLeft + 10, y + 47)
      .text(`Alamat: ${fakturData.pengusaha.alamat}`, tableLeft + 10, y + 57)
      .text(
        `${fakturData.pengusaha.kota} ${fakturData.pengusaha.provinsi} ${fakturData.pengusaha.kode_pos}`,
        tableLeft + 10,
        y + 67
      )
      .text(`NPWP: ${fakturData.pengusaha.npwp}`, tableLeft + 10, y + 77);


    /* PEMBELI */

    doc.rect(tableLeft, y, tableWidth, 110).stroke();

    doc.fontSize(10)
      .text(
        "Pembeli Barang Kena Pajak/Penerima Jasa Kena Pajak:",
        tableLeft + 10,
        y + 97
      );


    /* DATA PEMBELI */

    doc.rect(tableLeft, y, tableWidth, 200).stroke();

    doc.fontSize(10)
      .text(`Nama: ${fakturData.pembeli.nama}`, tableLeft + 10, y + 117)
      .text(`Alamat: ${fakturData.pembeli.alamat}`, tableLeft + 10, y + 127)
      .text(
        `${fakturData.pembeli.kota} ${fakturData.pembeli.provinsi}${fakturData.pembeli.kode}`,
        tableLeft + 10,
        y + 137
      )
      .text(`NPWP: ${fakturData.pembeli.npwp}`, tableLeft + 10, y + 147)
      .text(`NIK: ${fakturData.pembeli.nik}`, tableLeft + 10, y + 157)
      .text(`Nomor Paspor: ${fakturData.pembeli.paspor}`, tableLeft + 10, y + 167)
      .text(`Identitas Lain: ${fakturData.pembeli.identitas}`, tableLeft + 10, y + 177)
      .text(`Email: ${fakturData.pembeli.email}`, tableLeft + 10, y + 187);


    /* TABEL TENGAH */

    doc.rect(35, 318, 85, 72).stroke();
    doc.rect(35, 318, 35, 72).stroke();
    doc.rect(35, 318, 390, 192).stroke();


    /* HEADER TABEL */

    doc.rect(tableLeft, y, tableWidth, 230).stroke();

    doc.fontSize(9)
      .text("No.", tableLeft + 13, y + 212)
      .text("Kode", tableLeft + 45, y + 202)
      .text("Barang/", tableLeft + 45, y + 212)
      .text("Jasa", tableLeft + 45, y + 222)
      .text(
        "Nama Barang Kena Pajak / Jasa Kena Pajak",
        tableLeft + 145,
        y + 212
      )
      .text("Harga Jual / Penggantian", tableLeft + 408, y + 202)
      .text("/ Uang Muka / Termin", tableLeft + 415, y + 212)
      .text("(Rp)", tableLeft + 450, y + 222);


    /* ITEM */

    doc.rect(tableLeft, y, tableWidth, 272).stroke();

    doc.fontSize(10)
      .text("1.", tableLeft + 15, y + 248)
      .text(`${fakturData.barang.kode}`, tableLeft + 45, y + 248)
      .text(`${fakturData.barang.nama}`, tableLeft + 90, y + 233)
      .text(`${fakturData.barang.harga} x ${fakturData.barang.qty}`, tableLeft + 90, y + 243)
      .text(`Potongan Harga = ${fakturData.pajak.potongan}`, tableLeft + 90, y + 253)
      .text(`PPnBM ${fakturData.barang.persen} = ${fakturData.barang.ppnbm}`, tableLeft + 90, y + 263)
      .text(`${fakturData.barang.total}`, tableRight - 80, y + 248);


    /* TOTAL */

    doc.rect(tableLeft, y, tableWidth, 292).stroke();

    doc.fontSize(10)
      .text(
        "Harga Jual / Penggantian / Uang Muka / Termin",
        tableLeft + 10,
        y + 279
      );

    doc.fontSize(10)
      .text(`${fakturData.pajak.total}`, tableRight - 80, y + 279);


    doc.rect(tableLeft, y, tableWidth, 312).stroke();

    doc.fontSize(10)
      .text("Dikurangi Potongan Harga", tableLeft + 10, y + 299);

    doc.fontSize(10)
      .text(`${fakturData.pajak.potongan}`, tableRight - 30, y + 299);


    doc.rect(tableLeft, y, tableWidth, 332).stroke();

    doc.fontSize(10)
      .text(
        "Dikurangi Uang Muka yang telah diterima",
        tableLeft + 10,
        y + 319
      );


    doc.rect(tableLeft, y, tableWidth, 352).stroke();

    doc.fontSize(10)
      .text("Dasar Pengenaan Pajak", tableLeft + 10, y + 339);

    doc.fontSize(10)
      .text(`${fakturData.pajak.dpp}`, tableRight - 80, y + 339);


    doc.rect(tableLeft, y, tableWidth, 372).stroke();

    doc.fontSize(10)
      .text("Jumlah PPN (Pajak Pertambahan Nilai)", tableLeft + 10, y + 359);

    doc.fontSize(10)
      .text(`${fakturData.pajak.ppn}`, tableRight - 74.5, y + 359);


    doc.rect(tableLeft, y, tableWidth, 392).stroke();

    doc.fontSize(10)
      .text(
        "Jumlah PPnBM (Pajak Penjualan atas Barang Mewah)",
        tableLeft + 10,
        y + 379
      );

    doc.fontSize(10)
      .text(`${fakturData.pajak.ppnbm}`, tableRight - 30, y + 379);


    /* TEKS BAWAH */

    doc.fontSize(8)
      .text(`(Referensi: ${fakturData.perusahaan.nama})`, tableLeft + 25, y + 600);

    doc.fontSize(10)
      .text(`KOTA ${fakturData.pengusaha.kota}, ${fakturData.pengusaha.tanggal}`, tableRight - 215, y + 450);

    doc.fontSize(9).fillColor("#b6b6b6")
      .text(
        "Ditandatangani secara elektronik",
        tableRight - 215,
        y + 530
      );

    doc.fontSize(10).fillColor("black")
      .text(`${fakturData.pengusaha.nama}`, tableRight - 215, y + 540);


    doc.fontSize(8).fillColor("black")
      .text(
        "Sesuai dengan ketentuan yang berlaku, Direktorat Jenderal Pajak mengatur bahwa Faktur Pajak ini telah ditandatangani",
        tableLeft + 6,
        y + 402
      )
      .text(
        "secara elektronik sehingga tidak diperlukan tanda tangan basah pada Faktur Pajak ini.",
        tableLeft + 6,
        y + 412
      );


    doc.fontSize(7).fillColor("black")
      .text(
        "Pemberitahuan: Faktur Pajak ini telah dilaporkan ke Direktorat Jenderal Pajak dan telah memperoleh persetujuan sesuai",
        tableLeft + 3,
        y + 620
      )
      .text(
        "dengan ketentuan peraturan perpajakan yang berlaku. PERINGATAN: PKP yang membuat Faktur Pajak yang tidak sesuai",
        tableLeft + 3,
        y + 630
      )
      .text(
        "dengan keadaan yang sebenarnya dan/atau sesungguhnya sebagaimana dimaksud dalam Pasal 13 ayat (9) UU PPN",
        tableLeft + 3,
        y + 640
      )
      .text(
        "dikenai sanksi sesuai dengan Pasal 14 ayat (4) UU KUP.",
        tableLeft + 3,
        y + 650
      );


    /* QR */

    const qrLeft = await QRCode.toBuffer(
      `${fakturData.pengusaha.nama}#${fakturData.pengusaha.npwp}#${fakturData.pembeli.nama}#${fakturData.pembeli.npwp}#${fakturData.perusahaan.nomor_seri}${fakturData.pengusaha.tanggal}#${fakturData.pajak.total}#${fakturData.pajak.potongan}#APPROVED`,
      { width: 70 }
    );

    doc.image(qrLeft, left + 20, pageHeight - 268, { width: 70 });


    const url = `${req.protocol}://${req.get("host")}${req.originalUrl}`;
    
    const qrRight = await QRCode.toBuffer(url, { width: 65, errorCorrectionLevel: "H" });
    const qrX = right - 227;
    const qrY = pageHeight - 264;
    
    // gambar QR
    doc.image(qrRight, qrX, qrY, { width: 70 });
    
    // ukuran logo
    const logoSize = 14;
    
    // gambar logo di tengah QR
    doc.image(path.join(__dirname, "./logo/logo.jpg"), qrX + (70 / 2) - (logoSize / 2), qrY + (70 / 2) - (logoSize / 2), {width: logoSize} );
    
    doc.end();

  } catch (err) {
    console.error(err);
    res.status(500).send("Gagal membuat Faktur");
  }
});


app.use((req, res) => {
  res.status(404).redirect("/");
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send("Kesalahan server.");
});

app.listen(port, () => {
  console.log(`Server running on http://127.0.0.1:${port}`);
});
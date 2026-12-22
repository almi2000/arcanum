// node tools/sheet.cjs aus.jpg spalten breite bild1 bild2 ...
const sharp = require('sharp'); const [, , out, cols, w, ...files] = process.argv;
(async () => { const W = +w, im = await Promise.all(files.map(f => sharp(f).resize(W).toBuffer({ resolveWithObject: true }))); const H = Math.max(...im.map(i => i.info.height)), C = +cols;
  await sharp({ create: { width: W * C, height: H * Math.ceil(im.length / C), channels: 3, background: '#000' } }).composite(im.map((b, i) => ({ input: b.data, left: (i % C) * W, top: Math.floor(i / C) * H }))).jpeg({ quality: 86 }).toFile(out); })();

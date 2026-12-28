// Rasterise src/citra/art/songket.svg once; a live SVG mask is slow per frame.
const {chromium} = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport: {width: 1080, height: 1920}});
  await p.setContent('<body style="margin:0;background:transparent">' + fs.readFileSync('src/citra/art/songket.svg', 'utf8'));
  await p.screenshot({path: 'public/citra/songket.png', omitBackground: true}); await b.close();
})();

// Search and sharing tags for every game, plus sitemap.xml: node tools/seo.js
// Reads games/games.js, writes a marked <!-- seo --> block after each game's <title>/claude:search meta
// (description, canonical, Open Graph, Twitter card, favicon links, GoatCounter visitor stats) and regenerates sitemap.xml. Safe to run again.
const fs = require('fs');
const path = require('path');
const BASE = 'https://nyhetsspill.no/';
const root = path.resolve(__dirname, '..');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

global.window = {};
require(path.join(root, 'games/games.js'));
const games = window.GAMES;

for (const g of games) {
  const file = path.join(root, 'games', g.slug, 'index.html');
  if (!fs.existsSync(file)) { console.warn('Missing ' + file); continue; }
  const url = BASE + 'games/' + g.slug + '/';
  const title = g.title + ' – Dagens nyhetsspill';
  const desc = g.dek;
  const tags = [
    '<!-- seo -->',
    `<meta name="description" content="${esc(desc)}">`,
    `<link rel="canonical" href="${url}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:locale" content="nb_NO">',
    '<meta property="og:site_name" content="Dagens Nyhetsspill">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${url}thumb.jpg">`,
    `<meta property="og:image:alt" content="${esc(g.title)}: skjermbilde fra spillet">`,
    '<meta name="twitter:card" content="summary_large_image">',
    '<link rel="icon" href="/favicon.ico" sizes="48x48">',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    '<script data-goatcounter="https://corgidogperson.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>',
    '<!-- /seo -->'
  ].join('\n');
  let html = fs.readFileSync(file, 'utf8');
  if (/<!-- seo -->[\s\S]*?<!-- \/seo -->/.test(html)) html = html.replace(/<!-- seo -->[\s\S]*?<!-- \/seo -->/, tags);
  else {
    const anchor = html.match(/<meta name="claude:search"[^>]*>\n/) || html.match(/<\/title>\n/);
    if (!anchor) { console.warn('No <title> in ' + file); continue; }
    html = html.replace(anchor[0], anchor[0] + tags + '\n');
  }
  fs.writeFileSync(file, html);
}

const lastmod = games.length ? games[0].date : new Date().toISOString().slice(0, 10);
const urls = [{ loc: BASE, lastmod }, ...games.map(g => ({ loc: BASE + 'games/' + g.slug + '/', lastmod: g.date }))];
fs.writeFileSync(path.join(root, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(u => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n') + '\n</urlset>\n');
console.log(`Tagged ${games.length} games, wrote sitemap.xml with ${urls.length} URLs`);

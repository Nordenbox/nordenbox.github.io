// One-time migration: preserve the existing index dates, never infer dates from mtime.
const vm = require('vm');
const fs = require('fs');
const { root, htmlFiles, plain, read, write } = require('./site-utils');
if (fs.existsSync(root + '/content-manifest.json')) throw new Error('Manifest already exists; edit it directly.');
const context = { window: {} };
vm.runInNewContext(read('content-index.js'), context);
const index = context.window.NORDENBOX_CONTENT_INDEX;
const entries = new Map(index.all.map((item) => [item.href, item]));
const collections = new Set(['index.html', 'home.html', '404.html', 'about.html', 'essays.html', 'art-review.html', 'fictions.html', 'fictions/literature.html', 'fictions/screenplays.html', 'non-fiction.html', 'non-fiction-entry.html', 'projects.html', 'podcasts.html', 'razzmatazz/index.html', 'razzmatazz/travelling.html', 'fictions/fiction-new-republic.html', 'fictions/golden-fleece/fiction-golden-fleece.html', 'fictions/icarus/fiction-icarussfall.html', 'fictions/maiden-tiger/fiction-maiden-tiger.html']);
const aliases = {
  'breeze-of-ancientry': 'breeze-of-ancientry', 'center-of-asia': 'asia-center',
  'clear-sky-cold-forest': 'clear-sky-cold-forest', 'dalai-lama-birthplace': 'dalai-birthplace-travelogue',
  'detour-around-the-city': 'walking-around-the-ring-road', 'empty-mountain-rain': 'empty-mountains-spiritual-rain',
  'far-east-diary': 'far-east-diary', 'kashgar-sketches': 'kashgar-sketches',
  'kingdom-of-spirit': 'kingdom-of-spirit', 'land-under-eagle-wings': 'land-beneath-eagle-wings',
  'pingjiang-scenes': 'pingjiang-impression', 'qinghai-petroglyphs': 'qinghai-lake-rock-art',
  'small-town-annals': 'small-town-spring-autumn', 'vladivostok': 'vladivostok',
  'yarlung-tsangpo-gorge': 'yaluzangbu-canyon-notes'
};
const pages = {};
for (const file of htmlFiles()) {
  const html = read(file), entry = entries.get(file);
  const title = plain(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/\s*·\s*Nordenbox$/, '');
  const body = plain(html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || html);
  const chinese = (body.match(/[\u3400-\u9fff]/g) || []).length;
  const english = (body.match(/[a-z]+/gi) || []).length;
  const nav = file.startsWith('fictions') ? 'fictions' : file.startsWith('projects') ? 'projects' : file === 'podcasts.html' ? 'podcasts' : file === 'about.html' ? 'about' : /^(essays|art-review|non-fiction)/.test(file) ? 'essays' : file === 'home.html' ? 'home' : '';
  const aliasKey = file.match(/^razzmatazz\/travellingwriting\/travelling-(.*)\.html$/)?.[1];
  pages[file] = {
    title,
    language: chinese > english ? 'zh-CN' : 'en',
    kind: collections.has(file) ? 'collection' : 'article',
    nav,
    ...(entry && !aliasKey && file !== 'razzmatazz/travelling.html' ? { section: entry.key, date: entry.date, ...(entry.format ? { format: entry.format } : {}) } : {}),
    ...(aliasKey ? { canonical: 'non-fiction-' + aliases[aliasKey] + '.html' } : {}),
    ...(file === 'non-fiction-entry.html' ? { canonical: 'non-fiction.html' } : {}),
    ...(file === '404.html' || file === 'non-fiction-entry.html' ? { noindex: true } : {})
  };
}
write('content-manifest.json', JSON.stringify({ origin: 'https://www.nordenbox.com', pages, podcasts: index.sections.podcasts }, null, 2) + '\n');

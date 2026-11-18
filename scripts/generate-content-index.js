const { read, write, plain } = require('./site-utils');
const manifest = JSON.parse(read('content-manifest.json'));
const labels = { essays: 'Essays', fictions: 'Fictions', 'non-fiction': 'Non-fiction', projects: 'Projects', razzmatazz: 'Razzmatazz', podcasts: 'Podcasts' };
const sections = Object.fromEntries(Object.keys(labels).map((key) => [key, []]));
const sort = (a, b) => new Date(b.date) - new Date(a.date) || a.href.localeCompare(b.href);
for (const [href, page] of Object.entries(manifest.pages)) {
  if (!page.section || page.canonical) continue;
  if (!sections[page.section]) throw new Error('Unknown section: ' + href);
  if (!page.date || !Number.isFinite(Date.parse(page.date))) throw new Error('Missing/invalid publication date: ' + href);
  if (page.section === 'fictions' && !['literature', 'screenplay'].includes(page.format)) throw new Error('Missing fiction format: ' + href);
  const html = read(href);
  const lead = html.match(/<p class="lead">([\s\S]*?)<\/p>/i)?.[1];
  const project = html.match(/<section class="project">([\s\S]*?)<\/section>/i)?.[1] || '';
  const paragraphs = [...project.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => plain(m[1])).filter(Boolean);
  sections[page.section].push({ key: page.section, label: labels[page.section], title: page.title, href,
    excerpt: page.excerpt || plain(lead || paragraphs.slice(0, 2).join(' ')), date: page.date,
    ...(page.format ? { format: page.format } : {}) });
}
sections.podcasts = manifest.podcasts.map((item) => ({ ...item, key: 'podcasts' }));
for (const entries of Object.values(sections)) entries.sort(sort);
const all = Object.values(sections).flat().sort(sort);
write('content-index.js', `window.NORDENBOX_CONTENT_INDEX = ${JSON.stringify({ all, sections }, null, 2)};\n`);

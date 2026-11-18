const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { root, htmlFiles, read, plain } = require('./site-utils');
const manifest = JSON.parse(read('content-manifest.json'));
const errors = [];
const check = (condition, message) => { if (!condition) errors.push(message); };
const titles = new Map();
for (const file of htmlFiles()) {
  const html = read(file), page = manifest.pages[file];
  check(!!page, 'Unregistered page: ' + file);
  if (!page) continue;
  for (const [label, pattern] of Object.entries({ title: /<title>([^<]+)<\/title>/g, description: /<meta name="description" content="[^"]+">/g, canonical: /<link rel="canonical" href="[^"]+">/g, ogTitle: /<meta property="og:title" content="[^"]+">/g })) {
    check([...html.matchAll(pattern)].length === 1, `${file}: missing/duplicate ${label}`);
  }
  check(html.includes(`<html lang="${page.language}"`), file + ': incorrect language');
  check(html.includes('name="viewport"'), file + ': missing viewport');
  check(!/href=["']#["']/.test(html), file + ': placeholder link');
  const canonical = page.canonical || file;
  check(!!manifest.pages[canonical], file + ': unknown canonical target');
  check(!manifest.pages[canonical]?.canonical, file + ': canonical chain');
  const title = plain(html.match(/<title>(.*?)<\/title>/)?.[1] || '');
  if (!page.noindex) {
    const prior = titles.get(title);
    check(!prior || prior === canonical, file + ': duplicate title outside canonical group: ' + title);
    titles.set(title, canonical);
  }
  if (page.section) {
    check(!!page.date && Number.isFinite(Date.parse(page.date)), file + ': missing/invalid date');
    check(!page.canonical, file + ': duplicate page in feed');
    if (page.section === 'fictions') check(['screenplay', 'literature'].includes(page.format), file + ': missing fiction format');
  }
  check(page.kind === 'article' || !html.includes('src="' + path.posix.relative(path.posix.dirname(file), 'article-guard.js') + '"'), file + ': guard on collection page');
  for (const match of html.matchAll(/(?:href|src)="([^"\s]+)"/g)) {
    const url = match[1];
    if (/^(?:[a-z]+:|\/\/)/i.test(url)) continue;
    const [pathname, fragment] = url.split('#');
    const cleanPath = pathname.split('?')[0];
    const target = cleanPath ? path.posix.normalize(path.posix.join(path.posix.dirname(file), decodeURIComponent(cleanPath))) : file;
    check(fs.existsSync(path.join(root, target)), `${file}: broken file link ${url}`);
    if (fragment && target.endsWith('.html') && fs.existsSync(path.join(root, target))) {
      check(read(target).includes(`id="${decodeURIComponent(fragment)}"`), `${file}: missing fragment ${url}`);
    }
  }
}
for (const file of Object.keys(manifest.pages)) check(fs.existsSync(path.join(root, file)), 'Stale registry entry: ' + file);
const context = { window: {} };
vm.runInNewContext(read('content-index.js'), context);
const all = context.window.NORDENBOX_CONTENT_INDEX.all;
check(new Set(all.map((item) => item.href)).size === all.length, 'Duplicate feed URLs');
check(!/max-height:\s*4000px/.test(read('style.css')), 'Fixed expanded height can clip articles');
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`PASS: ${htmlFiles().length} pages; local files/fragments, metadata, canonical groups, dates, formats and feed uniqueness.`);

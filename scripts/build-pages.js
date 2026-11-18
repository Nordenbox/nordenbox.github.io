const path = require('path');
const { htmlFiles, plain, escape, read, write } = require('./site-utils');
const manifest = JSON.parse(read('content-manifest.json'));
const links = [['home', 'Home'], ['essays', 'Essays'], ['fictions', 'Fictions'], ['podcasts', 'Podcasts'], ['projects', 'Projects'], ['about', 'About']];
const header = read('templates/site-header.html').trim();
const footer = read('templates/site-footer.html').trim();
const relative = (from, to) => path.posix.relative(path.posix.dirname(from), to);
for (const file of htmlFiles()) {
  const page = manifest.pages[file];
  if (!page) throw new Error('Register page in content-manifest.json: ' + file);
  let html = read(file);
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${page.language}"`);
  if (file !== 'index.html') {
    const navigation = links.map(([key, label]) => `    <a href="${relative(file, key + '.html')}"${page.nav === key ? ' class="active" aria-current="page"' : ''}>${label}</a>`).join('\n    <span class="dot">·</span>\n');
    html = html.replace(/<header class="site-header">[\s\S]*?<\/header>/, header.replace('{{navigation}}', navigation));
    if (/<footer class="site-footer">/.test(html)) html = html.replace(/<footer class="site-footer">[\s\S]*?<\/footer>/, footer);
    else html = html.replace(/<\/body>/i, footer + '\n</body>');
  }
  // Legacy pages stay readable; local navigation points to the maintained version.
  html = html.replace(/href="([^"#?]+)([?#][^"]*)?"/g, (whole, href, suffix = '') => {
    if (/^(?:[a-z]+:|\/\/)/i.test(href)) return whole;
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), href));
    const canonical = manifest.pages[target]?.canonical;
    if (!canonical || target === 'non-fiction-entry.html') return whole;
    return `href="${relative(file, canonical)}${suffix}"`;
  });
  const oldDescription = html.match(/<meta name="description" content="([^"]*)"\s*\/?\s*>/i)?.[1];
  const lead = html.match(/<p class="lead">([\s\S]*?)<\/p>/i)?.[1];
  const project = html.match(/<section class="project">([\s\S]*?)<\/section>/i)?.[1];
  const firstParagraph = project?.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1];
  const description = page.description || plain(oldDescription || lead || firstParagraph || page.title + ' · Nordenbox').slice(0, 180);
  const canonical = manifest.origin + '/' + (page.canonical || (file === 'index.html' ? '' : file));
  const tags = [
    `<meta name="description" content="${escape(description)}">`,
    `<link rel="canonical" href="${canonical}">`,
    `<meta property="og:title" content="${escape(page.title)}">`,
    `<meta property="og:description" content="${escape(description)}">`,
    `<meta property="og:url" content="${canonical}">`,
    `<meta property="og:type" content="${page.kind === 'article' ? 'article' : 'website'}">`,
    `<meta property="og:image" content="${manifest.origin}/assets/nordenbox.jpg">`,
    '<meta name="twitter:card" content="summary">',
    ...(page.noindex ? ['<meta name="robots" content="noindex,follow">'] : [])
  ];
  html = html.replace(/\s*<meta\b[^>]*(?:name="(?:description|twitter:[^"]*|robots)"|property="og:[^"]*")[^>]*>/gi, '')
    .replace(/\s*<link\b[^>]*rel="canonical"[^>]*>/gi, '');
  html = html.replace(/<\/head>/i, '  ' + tags.join('\n  ') + '\n</head>');
  html = html.replace(/\s*<script\b[^>]*src="[^"]*article-guard\.js"[^>]*><\/script>/g, '');
  html = html.replace(/\s*<\/body>/i, '\n</body>');
  if (page.kind === 'article' && /class="project"/.test(html)) html = html.replace(/<\/body>/i, `<script defer src="${relative(file, 'article-guard.js')}"></script>\n</body>`);
  write(file, html);
}

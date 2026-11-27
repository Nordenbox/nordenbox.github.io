const { execFileSync } = require('node:child_process');
const { escape, read, write } = require('./site-utils');

const source = process.argv[2] || '/Users/nordenbox/Library/CloudStorage/Dropbox/Words/我的创作/我的文学/故国.docx';
const paragraphs = JSON.parse(execFileSync('python3', ['-c', `
import json, sys
from zipfile import ZipFile
from xml.etree import ElementTree as E
n = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
with ZipFile(sys.argv[1]) as z:
    root = E.fromstring(z.read('word/document.xml'))
    if root.findall('.//w:tbl', n) or root.findall('.//w:drawing', n):
        raise ValueError('Document contains tables or drawings; review before importing.')
    paragraphs = []
    for p in root.findall('./w:body/w:p', n):
        parts = []
        for node in p.iter():
            if node.tag == '{' + n['w'] + '}t': parts.append(node.text or '')
            elif node.tag == '{' + n['w'] + '}tab': parts.append('\\t')
            elif node.tag == '{' + n['w'] + '}br': parts.append('\\n')
        paragraphs.append(''.join(parts))
    print(json.dumps(paragraphs, ensure_ascii=False))
`, source], { encoding: 'utf8' }));

const headings = ['引子', '乍暖还寒', '物是人非', '薄汗轻衣透', '乱山平野', '卷帘西风', '明光宫殿', '向人无限依依', '庭院深深深几许', '吹箫人去玉楼空', '远岫出山催薄暮'];
const start = paragraphs.indexOf('引子');
if (start < 0 || paragraphs[paragraphs.indexOf('故国') + 1] !== '罗登') throw new Error('Unexpected document structure.');
const body = paragraphs.slice(start);
while (body.length && !body.at(-1).trim()) body.pop();
let headingIndex = 0;
const content = body.map((text) => {
  if (headings.includes(text)) {
    if (text !== headings[headingIndex]) throw new Error('Unexpected section order.');
    return `    <h3 id="part-${++headingIndex}">${escape(text)}</h3>`;
  }
  if (!text.trim()) return '    <p class="source-blank" aria-hidden="true"></p>';
  return `    <p class="plain">${escape(text).replace(/\n/g, '<br>')}</p>`;
}).join('\n');
if (headingIndex !== headings.length) throw new Error('Missing sections.');
const file = 'fictions/fiction-homeland.html';
write(file, `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>故国 · Nordenbox</title>
  <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../style.css">
  <link rel="icon" type="image/svg+xml" href="../favicon.svg">
</head>
<body>
<header class="site-header"></header>
<main class="page">
  <h2 class="section-title">故国</h2>
  <p class="lead">小说 · 罗登。雪峰寺中的旧事与重逢，牵动故国、权力与情爱。</p>
  <nav aria-label="篇内目录">
    <ol>
${headings.map((text, index) => `      <li><a href="#part-${index + 1}">${escape(text)}</a></li>`).join('\n')}
    </ol>
  </nav>
  <section class="project">
${content}
    <p><a class="back-link" href="literature.html">← Back to Literature</a></p>
  </section>
</main>
<footer class="site-footer"></footer>
</body>
</html>
`);
const manifest = JSON.parse(read('content-manifest.json'));
// Keep the first website listing date when reimporting corrections.
manifest.pages[file] = { title: '故国', language: 'zh-CN', kind: 'article', nav: 'fictions', section: 'fictions',
  date: manifest.pages[file]?.date || '2026-11-27T04:00:00.000Z', format: 'literature',
  description: '故国 — 罗登的小说。雪峰寺中的旧事与重逢，牵动故国、权力与情爱。' };
write('content-manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(`Imported 故国: ${body.length} paragraphs, ${headingIndex} sections.`);

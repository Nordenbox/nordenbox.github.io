#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const source = process.argv[2] || '/Users/nordenbox/Desktop/一个人的海滩.docx';
const output = path.join(root, 'fictions', 'fiction-one-persons-beach.html');

function decodeXml(value) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, decimal) => String.fromCodePoint(Number(decimal)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function readParagraphText(xml) {
  let text = '';
  const tokens = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:tab\b[^>]*\/\s*>|<w:br\b[^>]*\/\s*>/g;
  for (const match of xml.matchAll(tokens)) {
    if (match[1] !== undefined) text += decodeXml(match[1]);
    else text += '\n';
  }
  return text.replace(/\r/g, '').trim();
}

function readBlocks() {
  const documentXml = execFileSync('unzip', ['-p', source, 'word/document.xml'], {
    encoding: 'utf8',
    maxBuffer: 40 * 1024 * 1024,
  });
  const paragraphs = [...documentXml.matchAll(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g)]
    .map((match) => {
      const xml = match[0];
      const style = xml.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/);
      return {
        style: style ? style[1] : 'Action',
        text: readParagraphText(xml),
      };
    });

  let nonEmpty = 0;
  let pendingBlankLines = 0;
  const blocks = [];
  for (const paragraph of paragraphs) {
    if (!paragraph.text) {
      if (blocks.length) pendingBlankLines += 1;
      continue;
    }

    // The DOCX cover contains the title and author before the screenplay.
    if (nonEmpty < 2) {
      nonEmpty += 1;
      continue;
    }
    nonEmpty += 1;

    const kindMap = {
      SceneHeading: 'screenplay-scene',
      Action: 'screenplay-action',
      Character: 'screenplay-character',
      Parenthetical: 'screenplay-parenthetical',
      Dialogue: 'screenplay-dialogue',
      Transition: 'screenplay-transition',
      Shot: 'screenplay-action',
    };
    blocks.push({
      text: paragraph.text,
      kind: kindMap[paragraph.style] || 'screenplay-action',
      blankLinesBefore: pendingBlankLines,
    });
    pendingBlankLines = 0;
  }
  return blocks;
}

function renderBlocks(blocks) {
  return blocks.flatMap((block) => {
    const blanks = Array.from(
      { length: block.blankLinesBefore },
      () => '      <p class="source-blank" aria-hidden="true"></p>',
    );
    return [
      ...blanks,
      `      <p class="${block.kind}">${escapeHtml(block.text)}</p>`,
    ];
  }).join('\n');
}

const blocks = readBlocks();
if (!blocks.length) throw new Error(`No screenplay paragraphs extracted from ${source}`);

const page = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>一个人的海滩 · Nordenbox</title>
  <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:wght@400;500;600&display=swap" rel="stylesheet">
  <meta name="description" content="一个人的海滩 — 罗登电影剧本">
  <link rel="stylesheet" href="../style.css">
  <link rel="icon" type="image/svg+xml" href="../favicon.svg">
</head>
<body>

<header class="site-header">
  <div class="masthead">
    <h1 class="page-title">NORDENBOX</h1>
  </div>
  <nav class="site-nav">
    <a href="../home.html">Home</a>
    <span class="dot">·</span>
    <a href="../essays.html">Essays</a>
    <span class="dot">·</span>
    <a href="../fictions.html" class="active">Fictions</a>
    <span class="dot">·</span>
    <a href="../podcasts.html">Podcasts</a>
    <span class="dot">·</span>
    <a href="../projects.html">Projects</a>
    <span class="dot">·</span>
    <a href="../about.html">About</a>
  </nav>
</header>

<main class="page">
  <h2 class="section-title">一个人的海滩</h2>
  <p class="lead">电影剧本 · 罗登</p>

  <section class="project">
${renderBlocks(blocks)}

    <p style="margin-top: 2em;">
      <a class="back-link" href="screenplays.html">← Back to Screenplays</a>
    </p>
  </section>
</main>

<footer class="site-footer">
  <p>© 2026 Nordenbox</p>
</footer>
<script defer src="../article-guard.js"></script>

</body>
</html>
`;

fs.writeFileSync(output, page, 'utf8');
console.log(`一个人的海滩: ${blocks.length} screenplay blocks -> ${output}`);

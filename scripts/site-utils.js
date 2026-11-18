const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function htmlFiles(dir = root) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('.') || ['node_modules', 'templates'].includes(entry.name)) return [];
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? htmlFiles(full) : entry.name.endsWith('.html') ? [path.relative(root, full).split(path.sep).join('/')] : [];
  }).sort();
}
function plain(value) {
  return value.replace(/<[^>]*>/g, '').replace(/&(?:nbsp|#160);/g, ' ')
    .replace(/&(?:ldquo|rdquo);/g, '"').replace(/&(?:lsquo|rsquo|#39);/g, "'")
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
}
function escape(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function read(file) { return fs.readFileSync(path.join(root, file), 'utf8'); }
function write(file, text) { if (!fs.existsSync(path.join(root, file)) || read(file) !== text) fs.writeFileSync(path.join(root, file), text); }
module.exports = { root, htmlFiles, plain, escape, read, write };

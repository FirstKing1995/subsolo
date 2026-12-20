// Carimba a versão em tudo o que muda, para nenhum aparelho ficar com cópia velha (o mesmo processo do Cozinha Selvagem).
// Uso: node tools/versao.mjs 1.1.0
// - js/config.js e sw.js: versão; index.html: ?v= em todo js/ e css/; versao.json: a tela de título compara e se recarrega sozinha
// - creditos.html: feito do CREDITOS.md (o .md não vai para o ar)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const v = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(v || '')) { console.error('Uso: node tools/versao.mjs 1.1.0'); process.exit(1); }
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');
const gravar = (f, s) => fs.writeFileSync(path.join(raiz, f), s);

gravar('js/config.js', ler('js/config.js').replace(/VERSAO: '[^']*'/, `VERSAO: '${v}'`));
gravar('sw.js', ler('sw.js').replace(/const V = '[^']*'/, `const V = '${v}'`));
let n = 0;
gravar('index.html', ler('index.html').replace(/(src|href)="((?:js|css)\/[\w-]+\.(?:js|css))(?:\?v=[^"]*)?"/g, (_, a, f) => { n++; return `${a}="${f}?v=${v}"`; }));
gravar('versao.json', JSON.stringify({ v }) + '\n');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const linha = (s) => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/https:\/\/[^\s,;)<]*[^\s,;)<.:]/g, (u) => `<a href="${u}" rel="noopener">${u}</a>`);
const blocos = [];
for (const l of ler('CREDITOS.md').replace(/\r/g, '').split('\n')) {
  const h = /^(#+) (.*)/.exec(l), i = /^- (.*)/.exec(l), u = blocos[blocos.length - 1];
  if (!l.trim()) blocos.push(null);
  else if (h) blocos.push({ t: h[1].length === 1 ? 'h1' : 'h2', x: h[2] });
  else if (i) blocos.push({ t: 'li', x: i[1] });
  else if (u && u.t !== 'h1' && u.t !== 'h2') u.x += ' ' + l.trim();
  else blocos.push({ t: 'p', x: l.trim() });
}
let corpo = '', lista = false;
for (const b of blocos.filter(Boolean)) {
  if ((b.t === 'li') !== lista) { lista = !lista; corpo += lista ? '<ul>\n' : '</ul>\n'; }
  corpo += `<${b.t}>${linha(b.x)}</${b.t}>\n`;
}
if (lista) corpo += '</ul>\n';
gravar('creditos.html', `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Subsolo: créditos e licenças</title>
<link rel="icon" href="icons/icon-192.png" type="image/png">
<style>
body { margin: 0 auto; padding: 32px 20px 64px; max-width: 760px; font: 17px/1.6 system-ui, sans-serif; color: #f2e6d3; background: #170b08; overflow-wrap: anywhere; }
h1 { font-size: 30px; line-height: 1.2; } h2 { margin-top: 36px; font-size: 20px; color: #e0a13a; } li { margin: 8px 0; } a { color: #e0a13a; } code { color: #b59c86; }
</style>
</head>
<body>
<p><a href="./">Voltar ao jogo</a></p>
${corpo}</body>
</html>
`);
console.log('versão', v, 'carimbada em', n, 'arquivos');

/* Ícones e capa feitos com os desenhos do próprio jogo.
   Uso: abrir o jogo num servidor local que aceite PUT e rodar este arquivo no console. */
window.arte = async () => {
  const T = Game._t, cs0 = T.S.cs;
  await Promise.all([document.fonts.load('80px "Rubik Dirt"'), document.fonts.load('700 30px "Chakra Petch"')]);
  let sem = 5; const rnd = n => (sem = (sem * 16807) % 2147483647) % n;
  const novo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const bloco = (g, x, y, w, f) => { T.S.cs = w / Math.min(2, devicePixelRatio || 1); g.drawImage(f(), x, y, w, w); };
  const salva = (c, nome, tipo, q) => new Promise(r => c.toBlob(b => fetch(nome, { method: 'PUT', body: b }).then(x => r(nome + ' ' + x.status)), tipo, q));
  const fundo = (g, w, h) => { const a = g.createRadialGradient(w * .5, 0, 0, w * .5, 0, h * 1.1); a.addColorStop(0, '#5a2a18'); a.addColorStop(1, '#170b08'); g.fillStyle = a; g.fillRect(0, 0, w, h); };
  const icone = (s, m) => {
    const c = novo(s, s), g = c.getContext('2d'); fundo(g, s, s);
    const a = s * (1 - m * 2), t = a / 3, o = s * m;
    const terra = (x, y, k, ore) => bloco(g, x, y, t, () => T.earthSprite({ k, ore, seed: 8 }));
    for (let i = -1; i < 4; i++) { terra(o + i * t, o + 2 * t, 1, i === 1 ? 'ouro' : null); terra(o + i * t, o + 3 * t, 3, null); }
    bloco(g, o + t * .5, o + t * .02, t * 2, () => T.gemSprite(0));
    return c;
  };
  const out = [];
  for (const [n, s, m] of [['icon-192', 192, .06], ['icon-512', 512, .06], ['icon-maskable-512', 512, .16], ['apple-touch-icon', 180, .1]]) out.push(await salva(icone(s, m), 'icons/' + n + '.png', 'image/png'));
  const c = novo(1200, 630), g = c.getContext('2d'); fundo(g, 1200, 630);
  const w = 75, ores = ['ouro', null, 'diamante', null, null, 'topazio', null, 'ferro'];
  for (let x = 0; x < 16; x++) for (let y = 0; y < 3; y++) bloco(g, x * w, 630 - (3 - y) * w, w, () => T.earthSprite({ k: Math.min(4, y + rnd(2)), ore: ores[rnd(8)], seed: rnd(4) + 4 }));
  const alt = [2, 3, 1, 2, 1, 1, 2, 1, 1, 1, 2, 1, 2, 3, 4, 3];
  alt.forEach((n, x) => { for (let y = 0; y < n - 1; y++) bloco(g, x * w, 630 - (4 + y) * w, w, () => T.gemSprite((x * 3 + y * 2 + rnd(2)) % 7)); });
  g.textAlign = 'center'; g.font = '190px "Rubik Dirt"';
  g.fillStyle = '#7c2f1b'; g.fillText('Subsolo', 600, 218); g.fillStyle = '#e0a13a'; g.fillText('Subsolo', 600, 210);
  g.font = '700 36px "Chakra Petch"'; g.fillStyle = '#ffd98a'; g.fillText('Cave até onde a terra deixar.', 600, 278);
  out.push(await salva(c, 'arte/capa.jpg', 'image/jpeg', .88));
  T.S.cs = cs0; window.dispatchEvent(new Event('resize'));
  return out;
};

/* Cofre: as pepitas que cada escavação rende e os visuais de gema comprados com elas.
   Tudo aqui é só aparência. Nada muda a pontuação nem o ranking. */
(() => {
'use strict';
const KEY = 'subsolo-cofre';
const VALOR = { carvao: 1, ferro: 2, tnt: 2, ouro: 5, topazio: 10, diamante: 20, reliquia: 50 };
const TEMAS = [
  { id: 'classico', n: 'Lapidada', preco: 0 },
  { id: 'vitral', n: 'Vitral', preco: 120 },
  { id: 'neon', n: 'Neon', preco: 300 },
  { id: 'runa', n: 'Runa antiga', completo: true },
];
const tem = () => !!(window.Recompensa && Recompensa.premium());
const ler = () => {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!d || typeof d !== 'object') d = {};
  return { p: Math.max(0, Math.floor(Number(d.p) || 0)), temas: Array.isArray(d.temas) ? d.temas : [], usa: String(d.usa || 'classico') };
};
const gravar = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
const acha = id => TEMAS.find(t => t.id === id);
const Cofre = {
  TEMAS,
  get pepitas() { return ler().p; },
  /* quanto uma partida rende até aqui: minérios mais um por metro */
  rende(stats) { return Object.keys(VALOR).reduce((s, k) => s + VALOR[k] * (stats.ores[k] || 0), stats.depth); },
  guarda(n) { const d = ler(); d.p += Math.max(0, Math.floor(n)); gravar(d); return d.p; },
  meu(id) { const t = acha(id); return !!t && (t.completo ? tem() : !t.preco || ler().temas.includes(id)); },
  compra(id) {
    const t = acha(id), d = ler();
    if (!t || t.completo || this.meu(id) || d.p < t.preco) return false;
    d.p -= t.preco; d.temas.push(id); d.usa = id; gravar(d); return true;
  },
  usa(id) { if (!this.meu(id)) return false; const d = ler(); d.usa = id; gravar(d); return true; },
  get tema() { const id = ler().usa; return this.meu(id) ? id : 'classico'; },
};
window.Cofre = Cofre;
})();

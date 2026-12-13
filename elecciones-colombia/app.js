/* Elecciones en Colombia — motor común de las 5 páginas con mapa.
   <body data-cargo="presidencia|gobernacion|asamblea|alcaldia|concejo">. Datos en ../datos/ (generados por preparar.py).
   Alcance: toda Colombia → un departamento → un municipio → un puesto.
   Contiendas: presidencia una sola; gobernación y asamblea una por departamento; alcaldía y concejo una por municipio.
   Cuando lo que se mira abarca varias contiendas, los votos se agrupan por partido. */
import { pantallaCompleta } from "/comun/completa.js";
const CLAVE_URL = "https://ubaxnpleinqeenvkrutk.supabase.co/functions/v1/mapa-config-colombia";
const CARGO = document.body.dataset.cargo;
const PRES = CARGO === "presidencia", CORP = CARGO === "asamblea" || CARGO === "concejo";
const ANIO = PRES ? 2026 : 2023;
const SLOT = ["#257de0", "#f47230", "#00b894", "#f2a600", "#d6336c", "#2b9fb3", "#8a5a2b", "#9c36b5", "#4c8c2b", "#1f3f8f", "#c0392b", "#9aa300", "#e67ab0", "#006d5b", "#ff9f80", "#5c6bc0"], GRIS = "#8c8c8c", CBLANCO = "#cfcfcf", VIOLETA = "#6a4ce2", SIN = "#e9e9e9", BLANCO0 = "#ffffff";
const $ = (id) => document.getElementById(id);
const MOVIL = matchMedia("(max-width: 900px)"), TACTIL = matchMedia("(hover: none)");
let PC = null;                                                  // pantalla completa (comun/completa.js)
const FICHA = () => MOVIL.matches || !!PC?.activa();            // la ficha sale en el celular y en pantalla completa
const irA = (el) => (PC ? PC.ir(el) : el.scrollIntoView({ behavior: "smooth", block: "start" }));
const fmt = new Intl.NumberFormat("es-CO");
const pct = (x, d = 1) => (x == null || !isFinite(x) ? "–" : x.toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d }) + " %");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const llano = (s) => String(s).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mezcla = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
const rampa = (c) => [mezcla(c, "#ffffff", 0.8), mezcla(c, "#ffffff", 0.5), c, mezcla(c, "#000000", 0.25), mezcla(c, "#000000", 0.5)];
const cortoN = (o) => { if (PRES) return PART[o.pj]?.[1] || o.n; if (!o.sub) return o.n; const w = o.n.split(" "); return w.length >= 4 ? w[0] + " " + w[w.length - 2] : w.length === 3 ? w[0] + " " + w[1] : o.n; };
const CUERPO = { gobernacion: "gobernaciones", alcaldia: "alcaldías", asamblea: "asambleas", concejo: "concejos" }[CARGO];
const NO_ELIGE = { gobernacion: "no elige gobernador", asamblea: "no elige asamblea", alcaldia: "no elige alcalde", concejo: "no elige concejo" }[CARGO];

const cargar = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const [GEO, BASE, D] = await Promise.all([cargar("../datos/geo.json"), cargar(`../datos/base-${ANIO}.json`), cargar(`../datos/${CARGO}.json`)]);

/* ───────── Unidades: puestos → municipios → departamentos → Colombia ───────── */
function deco(r) { const out = []; let x = 0, y = 0; for (let k = 0; k < r.length; k += 2) { x += r[k]; y += r[k + 1]; out.push([x / 1e4, y / 1e4]); } return out; }
const geoDe = (g) => g.map((poli) => poli.map(deco));
const PART = D.partidos, CONT = D.contiendas;                  // CONT[c] = {a: área (depto o municipio), o: [[nombre, partido], …] de más a menos votos}
const C_DE_AREA = new Map(CONT.map((x, c) => [x.a, c]));
const UD = GEO.deps.map((d, i) => ({ n: d.n, cod: d.c, i, tipo: "dep", geo: geoDe(d.geo), ms: [], activo: false }));
const UM = GEO.muns.map((m, i) => ({ n: m.n, cod: m.c, d: m.d, i, tipo: "mun", geo: geoDe(m.geo), ps: [], activo: false }));
const P = BASE.puestos.map(([n, m, z, co, lat, lng, pr, mesas, hab, dir, cod], i) => {
  const e = D.est[i];
  return { n, m, z, co: co >= 0 ? BASE.comunas[co] : "", lat, lng, pr, mesas, hab, dir: dir || "", cod: cod || "", i, tipo: "puesto", sd: !e, c: e ? e[0] : null,
    vot: e ? e[1] : 0, val: e ? e[2] : 0, bl: e ? e[3] : 0, nul: e ? e[4] : 0, nm: e ? e[5] : 0, v: e ? e.slice(6) : [] };
});
const MT = D.munTot || {};                                      // municipios cuyos puestos no cuadran: total municipal oficial
P.forEach((p) => { if (!p.sd || MT[p.m]) { UM[p.m].ps.push(p); p.en = true; } });
function sumar(lista) {
  const cs = new Set(lista.filter((x) => !x.sd).map((x) => x.c)), c = cs.size === 1 ? [...cs][0] : null;
  const u = { hab: 0, mesas: 0, vot: 0, val: 0, bl: 0, nul: 0, nm: 0, np: 0, c };
  u.v = new Array(c == null ? PART.length : CONT[c].o.length).fill(0);
  for (const x of lista) {
    u.hab += x.hab; u.mesas += x.mesas; u.np += x.np ?? 1;
    if (x.sd) continue;
    u.vot += x.vot; u.val += x.val; u.bl += x.bl; u.nul += x.nul; u.nm += x.nm;
    if (c != null) x.v.forEach((y, j) => (u.v[j] += y));
    else if (x.c == null) x.v.forEach((y, pj) => (u.v[pj] += y));
    else { const o = CONT[x.c].o; x.v.forEach((y, j) => (u.v[o[j][1]] += y)); }
  }
  return u;
}
for (const u of UM) {
  if (!u.ps.length) continue;
  u.activo = true;
  const t = MT[u.i];
  if (t) Object.assign(u, { c: t[0], vot: t[1], val: t[2], bl: t[3], nul: t[4], nm: t[5], v: t.slice(6), hab: u.ps.reduce((s, p) => s + p.hab, 0), mesas: u.ps.reduce((s, p) => s + p.mesas, 0), np: u.ps.length, parcial: true });
  else Object.assign(u, sumar(u.ps));
  UD[u.d].ms.push(u);
}
for (const d of UD) if (d.ms.length) { d.activo = true; Object.assign(d, sumar(d.ms)); }
const NAC = { n: "Colombia", tipo: "nac", i: -1, ...sumar(UD.filter((d) => d.activo)) };
const EXT = UD.find((d) => d.cod === "EXT");

/* Opciones (candidatos, listas o partidos) de una unidad, de más a menos votos */
function opciones(u) {
  if (u._ops) return u._ops;
  const ops = u.c == null
    ? u.v.map((x, pj) => ({ j: pj, pj, n: PART[pj][1], full: PART[pj][0], sub: "", votos: x })).filter((o) => o.votos > 0)
    : CONT[u.c].o.map(([nom, pj], j) => ({ j, pj, n: nom || PART[pj][1], full: PART[pj][0], sub: nom && !PRES ? PART[pj][1] : "", votos: u.v[j] }));
  ops.sort((a, b) => b.votos - a.votos || a.j - b.j);
  return (u._ops = ops);
}

/* ───────── Estado ───────── */
const estado = { dep: null, municipio: null, puesto: null, fichaU: null, metrica: "ganador", cand: null, nivel: "mun", tabla: "mun",
  orden: { k: "vot", dir: -1 }, candTodos: false, candBusca: "", unidad: "pct", ocultarCeros: false };
{
  const h = new URLSearchParams(location.hash.slice(1)), num = (k) => (h.has(k) ? +h.get(k) : NaN);
  const p = P[num("p")], m = UM[num("m")], d = UD[num("d")];
  if (p && !p.sd && UM[p.m].activo) { estado.puesto = p.i; estado.municipio = p.m; estado.dep = UM[p.m].d; }
  else if (m?.activo) { estado.municipio = m.i; estado.dep = m.d; }
  else if (m && UD[m.d].activo) estado.dep = m.d;
  else if (d?.activo) estado.dep = d.i;
  if (["dep", "mun", "puesto"].includes(h.get("n"))) estado.nivel = estado.tabla = h.get("n");
}
const enMun = () => estado.municipio != null;
const enDep = () => estado.dep != null;
const alcance = () => (enMun() ? UM[estado.municipio] : enDep() ? UD[estado.dep] : NAC);
const unico = () => alcance().c != null;                       // todo lo que se mira es una sola contienda
const nombreAlcance = () => (enMun() ? UM[estado.municipio].n : enDep() ? UD[estado.dep].n : "toda Colombia");

/* ───────── Colores: hasta 16 con color propio (los demás en gris, pero siempre con su nombre en listas y leyenda), siempre el mismo para la misma opción dentro de lo que se mira ───────── */
let PCOL = new Map(), _pcol = null;
function contiendasEn() {
  return CONT.map((x, c) => ({ ...x, c })).filter((x) => D.ambito === "nac" || !enDep()
    || (D.ambito === "dep" ? x.a === estado.dep : UM[x.a].d === estado.dep && (!enMun() || x.a === estado.municipio)));
}
function ganadas() { const g = new Map(); for (const x of contiendasEn()) { const pj = x.o[0][1]; g.set(pj, (g.get(pj) || 0) + 1); } return g; }
function colores() {
  const k = `${estado.dep}|${estado.municipio}`;
  if (k === _pcol) return;
  _pcol = k; PCOL = new Map();
  if (PRES) return;
  const A = alcance();
  if (CORP || A.c != null) { opciones(A).slice(0, SLOT.length).forEach((o, i) => PCOL.set(o.pj, SLOT[i])); return; }
  const g = ganadas(), min = g.size > 8 ? 2 : 1, vot = new Map(opciones(A).map((o) => [o.pj, o.votos]));
  [...g].filter(([, n]) => n >= min).sort((a, b) => b[1] - a[1] || (vot.get(b[0]) || 0) - (vot.get(a[0]) || 0)).slice(0, SLOT.length).forEach(([pj], i) => PCOL.set(pj, SLOT[i]));
}
function colorDe(o, u) {
  if (PRES) return SLOT[o.j] || GRIS;
  if (CORP) return PCOL.get(o.pj) || GRIS;
  if (u?.c != null && unico()) return SLOT[o.j] || GRIS;        // un solo departamento (gobernación) o municipio (alcaldía): sus candidatos
  return PCOL.get(o.pj) || GRIS;                                 // varias contiendas: partido del ganador
}

/* ───────── Votos por candidato (asamblea y concejo): un archivo por departamento, se carga al entrar ───────── */
const aMapa = (arr) => { const m = new Map(); for (let k = 0; k < arr.length; k += 2) m.set(arr[k], arr[k + 1]); return m; };
const CD = new Map();
function cargarCand(di) {
  if (!CORP || di == null || UD[di] === EXT || CD.has(di)) return;
  CD.set(di, null);
  cargar(`../datos/cand/${CARGO}-${UD[di].cod}.json`).then((x) => {
    CD.set(di, { cands: x.cands, mun: new Map(Object.entries(x.mun).map(([k, v]) => [+k, aMapa(v)])), est: new Map(Object.entries(x.est).map(([k, v]) => [+k, aMapa(v)])) });
    resolverPendiente(); todo(false);
  }).catch(() => CD.delete(di));
}
const cd = () => (enDep() ? CD.get(estado.dep) : null);
const areaCand = () => (CARGO === "asamblea" ? estado.dep : estado.municipio);
function infoCand(ci, area = areaCand()) {
  const [n, opc] = cd().cands[area][ci];
  return { n, opc, pj: CONT[C_DE_AREA.get(area)].o[opc][1] };
}
function votosCand(u, ci) {
  const x = cd();
  if (ci == null || !x) return null;
  if (u.tipo === "puesto") return u.sd ? null : x.est.get(u.i)?.get(ci) || 0;
  if (u.tipo === "mun") return x.mun.get(u.i)?.get(ci) || 0;
  if (u.tipo === "dep") return u.ms.reduce((s, m) => s + (x.mun.get(m.i)?.get(ci) || 0), 0);
  return null;
}
function candidatos() {                                         // → [{n, pj, votos, ci, area, donde}] o null si se está cargando
  const p = estado.puesto != null ? P[estado.puesto] : null;
  if (!enDep()) return D.top.map(([n, pj, votos, a]) => ({ n, pj, votos, ci: null, area: a, donde: CARGO === "asamblea" ? UD[a].n : `${UM[a].n} (${UD[UM[a].d].n})` }));
  const x = cd();
  if (!x) return null;
  const acc = new Map(), sumarEn = (mapa, area) => { for (const [ci, v] of mapa || []) { const k = area * 1e5 + ci; acc.set(k, (acc.get(k) || 0) + v); } };
  const areaDe = (mi) => (CARGO === "asamblea" ? estado.dep : mi);
  if (p) sumarEn(x.est.get(p.i), areaDe(p.m));
  else if (enMun()) sumarEn(x.mun.get(estado.municipio), areaDe(estado.municipio));
  else UD[estado.dep].ms.forEach((m) => sumarEn(x.mun.get(m.i), areaDe(m.i)));
  return [...acc].map(([k, votos]) => { const area = Math.floor(k / 1e5), ci = k % 1e5; return { ...infoCand(ci, area), votos, ci, area, donde: CARGO === "concejo" && !enMun() ? UM[area].n : "" }; })
    .sort((a, b) => b.votos - a.votos);
}
function resolverPendiente() {                                  // candidato elegido en la lista nacional: se busca al cargar su departamento
  const q = estado._pend, x = cd();
  if (!q || !x || areaCand() !== q.area) return;
  const ci = q.ci != null ? (x.cands[q.area]?.[q.ci] ? q.ci : -1)
    : (x.cands[q.area] || []).findIndex(([n, opc]) => n === q.n && CONT[C_DE_AREA.get(q.area)].o[opc][1] === q.pj);
  estado._pend = null;
  if (ci >= 0) { estado.metrica = "cand"; estado.cand = ci; ordenarPorOpcion(); }
}
function candNombre() { try { return infoCand(estado.cand).n; } catch { return "candidato"; } }

/* ───────── Métricas para colorear ───────── */
function metricas() {
  const L = [], A = alcance(), uno = A.c != null;
  if (PRES || (!CORP && uno)) {
    L.push(["ganador", "Quién ganó"]); opciones(A).forEach((o) => L.push(["op:" + o.j, "% " + o.n]));
    if (!PRES) L.push(["fuerza", "% del ganador"]);
    L.push(["margen", "Ventaja del ganador sobre el 2.º"]);
  } else if (!CORP) L.push(["ganador", "Partido del ganador"], ["fuerza", "% del ganador"], ["margen", "Ventaja del ganador sobre el 2.º"]);
  else {
    L.push(["ganador", "Lista más votada"]);
    opciones(A).forEach((o) => L.push(["par:" + o.pj, "% " + o.n]));
    if (uno && areaCand() != null) L.push(["cand", "% de un candidato…"]);
  }
  L.push(["particip", "Participación"], ["blanco", "Voto en blanco"], ["nulos", "Votos nulos"], ["nomarc", "Tarjetas no marcadas"]);
  return L;
}
function valor(u, m) {
  if (u.sd) return null;
  if (m === "particip") return u.hab ? (u.vot / u.hab) * 100 : null;     // 14 puestos donde nadie votó: 0 %
  if (!u.vot) return null;
  if (m === "blanco") return u.val ? (u.bl / u.val) * 100 : null;
  if (m === "nulos") return (u.nul / u.vot) * 100;
  if (m === "nomarc") return (u.nm / u.vot) * 100;
  if (!u.val) return null;
  const ops = opciones(u);
  if (m === "fuerza") return (ops[0].votos / u.val) * 100;
  if (m === "margen") return ((ops[0].votos - (ops[1]?.votos || 0)) / u.val) * 100;
  if (esOpcion(m)) { const v = votosDe(u, m); return v == null ? null : (v / u.val) * 100; }
  return null;
}
const esOpcion = (m) => m.startsWith("op:") || m.startsWith("par:") || m === "cand";
function votosDe(u, m) {
  if (u.sd) return null;
  if (m.startsWith("op:")) return u.c == null ? null : u.v[+m.slice(3)];
  if (m.startsWith("par:")) { const pj = +m.slice(4); if (u.c == null) return u.v[pj] ?? 0; const j = CONT[u.c].o.findIndex((o) => o[1] === pj); return j < 0 ? null : u.v[j]; }
  if (m === "cand") return votosCand(u, estado.cand);
  return null;
}
const enVotos = () => estado.unidad === "votos" && esOpcion(estado.metrica);
const medida = (u) => (enVotos() ? votosDe(u, estado.metrica) : valor(u, estado.metrica));
const esCero = (u) => esOpcion(estado.metrica) && votosDe(u, estado.metrica) === 0;
const oculto = (u) => estado.ocultarCeros && esCero(u);
const etiqueta = () => metricas().find((x) => x[0] === estado.metrica)?.[1] || "";
function nombreOpcion() { return estado.metrica === "cand" ? candNombre() : etiqueta().replace(/^% /, ""); }
function tituloMetrica() { return esOpcion(estado.metrica) ? (enVotos() ? "Votos de " : "% de ") + nombreOpcion() : etiqueta(); }
function tonoOpcion() {
  const m = estado.metrica, A = alcance();
  if (m.startsWith("op:")) { const o = opciones(A).find((x) => x.j === +m.slice(3)); const c = o && colorDe(o, A); return c && c !== GRIS ? c : VIOLETA; }
  if (m.startsWith("par:")) return PCOL.get(+m.slice(4)) || VIOLETA;
  if (m === "cand" && estado.cand != null) { try { return PCOL.get(infoCand(estado.cand).pj) || VIOLETA; } catch { return VIOLETA; } }
  return VIOLETA;
}
const enMapa = (u) => (u.tipo === "puesto" ? u.lat != null : u.geo.length > 0);
function escala(todas) {
  const m = estado.metrica;
  if (m === "ganador") return null;
  // la escala se arma solo con lo que se ve en el mapa: los consulados y países del exterior (sin mapa)
  // tienen poquísimos votos (1 de 2 = 50 %) y estiraban los rangos hasta valores que no aparecían
  const unidades = todas.some(enMapa) ? todas.filter(enMapa) : todas;
  const op = esOpcion(m), votos = enVotos(), cero = (u) => op && votosDe(u, m) === 0;
  const ceros = op ? unidades.filter(cero).length : 0, nulas = unidades.filter((u) => !u.sd && !cero(u) && medida(u) == null);
  const nulos = nulas.length > 0, nadie = nulos && nulas.every((u) => !u.vot);
  const vals = unidades.filter((u) => !cero(u)).map(medida).filter((v) => v != null && isFinite(v));
  const hue = op ? tonoOpcion() : VIOLETA, R5 = rampa(hue);
  if (!vals.length) return { R: [], lo: 0, hi: 0, cortes: [], d: 0, votos, ceros, nulos, hue, de: (u) => (cero(u) ? BLANCO0 : SIN) };
  let mn = Infinity, mx = -Infinity, umx = null;
  for (const u of unidades) { if (cero(u)) continue; const v = medida(u); if (v == null || !isFinite(v)) continue; if (v < mn) mn = v; if (v > mx) { mx = v; umx = u; } }
  // cortes por cuantiles redondeados (cada color con una cantidad pareja de lugares); el último rango queda abierto («X o más»)
  // y la leyenda dice dónde está el máximo: un puñado de puestos pequeños ya no estira la escala hasta valores que casi nadie tiene
  const o = [...vals].sort((a, b) => a - b), q = (x) => o[Math.min(o.length - 1, Math.floor(x * o.length))];
  const red = votos ? (x) => { if (x < 10) return Math.max(1, Math.round(x)); const e = 10 ** Math.floor(Math.log10(x)); return (Math.round((x / e) * 2) / 2) * e; }
    : (x) => (x < 1 ? Math.max(0.1, Math.round(x * 10) / 10) : x < 10 ? Math.round(x * 2) / 2 : Math.round(x));
  const cortes = [...new Set([0.2, 0.4, 0.6, 0.8].map((x) => red(q(x))))].filter((c) => c > mn && c <= mx);
  const lo = votos ? mn : Math.floor(mn * 10) / 10, hi = votos ? mx : Math.ceil(mx * 10) / 10, d = votos ? 0 : 1;
  const n = cortes.length + 1, R = Array.from({ length: n }, (_, i) => R5[n === 1 ? 2 : Math.round((i * 4) / (n - 1))]);
  const de = (u) => { if (cero(u)) return BLANCO0; const v = medida(u); return v == null ? SIN : R[cortes.filter((c) => v >= c - 1e-9).length]; };
  return { R, lo, hi, cortes, d, votos, ceros, nulos, nadie, hue, de, abierto: cortes.length > 0, max: umx && { u: umx, v: mx } };
}
function filasEscala(e) {
  if (e.votos) {
    const n = e.R.length;
    return e.R.map((c, i) => { const a = i ? e.cortes[i - 1] : e.lo, b = i === n - 1 ? e.hi : e.cortes[i] - 1;
      return { c, t: i === n - 1 && e.abierto ? `${fmt.format(a)} votos o más` : b > a ? `${fmt.format(a)} – ${fmt.format(b)} votos` : `${fmt.format(a)} voto${a === 1 ? "" : "s"}` }; });
  }
  const lim = [e.lo, ...e.cortes, e.hi], n = e.R.length, p = (v) => pct(v, Number.isInteger(v) ? 0 : e.d);   // «64 %», «0,9 %»
  return e.R.map((c, i) => ({ c, t: i === n - 1 && e.abierto ? `${p(lim[i])} o más` : `${p(lim[i])} – ${p(lim[i + 1])}` }));
}
function colorUnidad(u) {
  if (u.sd) return SIN;
  if (estado._esc) return estado._esc.de(u);
  const o = opciones(u)[0];
  return o && u.val ? colorDe(o, u) : SIN;
}

/* ───────── Qué se ve ───────── */
const depVisibles = () => UD.filter((d) => d.activo);
const munVisibles = () => (enDep() ? UD[estado.dep].ms : UM.filter((u) => u.activo));
function puestosVisibles() {
  if (enMun()) return UM[estado.municipio].ps;
  if (enDep()) return UD[estado.dep].ms.flatMap((m) => m.ps);
  return UM.filter((u) => u.activo).flatMap((m) => m.ps);
}
function nivelVisto() {
  if (enMun()) return "puesto";
  if (enDep()) return estado.nivel === "puesto" ? "puesto" : "mun";
  return estado.nivel === "dep" ? "dep" : estado.nivel === "puesto" ? "puesto" : "mun";
}
const NOMBRE_NIVEL = { dep: "departamento", mun: "municipio", puesto: "puesto" };
const unidadesMapa = () => ({ puesto: puestosVisibles, mun: munVisibles, dep: depVisibles })[nivelVisto()]();

/* ───────── Leyenda ───────── */
function itemsGanador() {
  // solo lo que de verdad aparece pintado: quien gana en al menos un lugar del mapa, de más a menos lugares ganados
  const n = new Map(), muestra = new Map();
  for (const u of unidadesMapa()) { if (u.sd || !u.val || oculto(u)) continue; const o = opciones(u)[0]; if (!o) continue;
    const k = PRES || CORP || (u.c != null && unico()) ? (PRES ? "j" + o.j : CORP ? "p" + o.pj : "j" + o.j) : "p" + o.pj;
    n.set(k, (n.get(k) || 0) + 1); if (!muestra.has(k)) muestra.set(k, [o, u]); }
  const it = [...n].sort((a, b) => b[1] - a[1]).map(([k, c]) => { const [o, u] = muestra.get(k); const multi = !PRES && !CORP && !(u.c != null && unico());
    return { n: multi ? PART[o.pj][1] : MOVIL.matches ? cortoN(o) : o.n, c: colorDe(o, u), k: c }; });
  const conColor = it.filter((x) => x.c !== GRIS), grises = it.filter((x) => x.c === GRIS);
  return grises.length ? [...conColor, { n: `${fmt.format(grises.length)} ${CORP ? "listas" : !PRES && !unico() ? "partidos o coaliciones" : "candidatos"} más (toca un lugar gris para ver cuál)`, c: GRIS }] : conColor;
}
function pintarLeyenda() {
  const L = $("leyenda"), e = estado._esc, nv = nivelVisto(), pts = nv === "puesto"; L.hidden = false;
  const titulo = e ? tituloMetrica() : (CORP ? "Lista más votada en cada " : !PRES && !unico() ? "Partido del ganador en cada " : "Ganador en cada ") + NOMBRE_NIVEL[nv];
  const que = { puesto: "puestos", mun: "municipios", dep: "departamentos" }[nv], blanco = `background:#fff;border:1px solid #8c8c8c`;
  const queN = e?.ceros === 1 ? que.slice(0, -1) : que;                          // «1 municipio», «2 municipios»
  const ceros = e && e.ceros ? (estado.ocultarCeros ? `Ocultos: ${fmt.format(e.ceros)} ${queN} sin votos` : `Sin ningún voto (${fmt.format(e.ceros)} ${queN})`) : "";
  const cargando = estado.metrica === "cand" && !cd();
  const mx = e?.max && !cargando && (e.max.u.tipo !== "puesto" || estado.puesto !== e.max.u.i) ? e.max : null, um = mx?.u;
  const dondeMax = !mx ? "" : um.tipo === "puesto" ? `${um.n} (${UM[um.m].n})` : um.tipo === "mun" && !enDep() && um.n !== UD[um.d].n ? `${um.n} (${UD[um.d].n})` : um.n;
  const valMax = !mx ? "" : e.votos ? `${fmt.format(mx.v)} votos` : pct(mx.v, 1);
  const lineaMax = (corta) => !mx ? "" : `<button type="button" class="ley-max" id="ley-max" title="Ir a ${esc(dondeMax)}">${corta ? "Máx." : "Máximo:"} <b>${valMax}</b> en ${esc(dondeMax)}${!e.votos && esOpcion(estado.metrica) && !corta ? ` <small>· ${fmt.format(um.val)} votos válidos</small>` : ""} ›</button>`;
  const irMax = () => { const b = $("ley-max"); if (b) b.onclick = () => (um.tipo === "puesto" ? irAPuesto(um.i) : um.tipo === "mun" ? entrarMunicipio(um.i, true, true) : entrarDep(um.i, true, true)); };
  if (MOVIL.matches) {
    const hueco = pts ? `<span><i class="hueco"></i>aprox.</span>` : "";
    if (!e) { L.innerHTML = `<div class="ley-linea">${itemsGanador().map((x) => `<span><i style="background:${x.c}"></i>${esc(x.n)}</span>`).join("")}${hueco}</div>`; return; }
    // cada color con su rango debajo (antes: una sola barra «0 % … máximo» que hacía creer que los colores se repartían parejo)
    const cortas = filasEscala(e).map((x) => x.t.replace(/\s?%/g, "").replace(/ votos?/g, "").replace(/ – /g, "–"));
    L.innerHTML = `<b>${esc(titulo)}${e.votos || titulo.includes("%") ? "" : " (%)"}</b>` + (cargando ? "<div>Cargando…</div>" : e.R.length ? `<div class="ley-escala" style="grid-template-columns:repeat(${e.R.length},minmax(0,1fr))">${e.R.map((c, i) => `<span><i style="background:${c}"></i><small>${esc(cortas[i])}</small></span>`).join("")}</div>` : "")
      + (e.ceros ? `<div class="ley-linea">${estado.ocultarCeros ? `<span>${esc(ceros)}</span>` : `<span><i style="${blanco}"></i>0 votos (${fmt.format(e.ceros)})</span>`}</div>` : "")
      + lineaMax(true);
    irMax(); return;
  }
  const pie = pts ? `<div class="ley-pie">Tamaño del círculo = votantes del puesto.<br><span class="ley-fila" style="display:inline-flex"><i class="hueco"></i>Ubicación aproximada</span></div>` : "";
  const forma = pts ? "redondo" : "";
  if (!e) { L.innerHTML = `<b>${esc(titulo)}</b>` + itemsGanador().map((x) => `<div class="ley-fila"><i class="${forma}" style="background:${x.c}"></i><span>${esc(x.n)}</span></div>`).join("") + pie; return; }
  L.innerHTML = `<b>${esc(titulo)}</b>` + (cargando ? `<div class="ley-fila">Cargando votos por puesto…</div>` : filasEscala(e).map((x) => `<div class="ley-fila"><i class="${forma}" style="background:${x.c}"></i>${esc(x.t)}</div>`).join(""))
    + (e.ceros ? (estado.ocultarCeros ? `<div class="ley-fila" style="color:var(--tinta2)">${esc(ceros)}</div>` : `<div class="ley-fila"><i class="${forma}" style="${blanco}"></i>${esc(ceros)}</div>`) : "")
    + (e.nulos && !cargando ? `<div class="ley-fila"><i class="${forma}" style="background:${SIN};border:1px solid #ccc"></i>${e.nadie ? "Nadie votó aquí" : esOpcion(estado.metrica) ? "No se presentó aquí" : "Sin datos"}</div>` : "") + lineaMax(false) + pie;
  irMax();
}

/* ───────── Barras de resultados ───────── */
function barra(n, sub, c, v, max, metrica, texto, votos) {
  const tag = metrica ? "button" : "div";
  return `<${tag} class="barra"${metrica ? ` type="button" data-metrica="${metrica}" title="Ver en el mapa"` : ""}><span class="nom"><span class="punto" style="background:${c}"></span><span>${esc(n)}${sub ? `<small>${esc(sub)}</small>` : ""}</span></span><div class="riel"><div class="relleno" style="width:${max ? (v / max) * 100 : 0}%;background:${c}"></div></div><span class="val">${texto ?? pct(v)}${votos != null ? `<small>${fmt.format(votos)}</small>` : ""}</span></${tag}>`;
}
function metricaDe(o, u) {
  const ids = new Set(metricas().map((x) => x[0]));
  if (ids.has("par:" + o.pj) && (CORP || u.c == null)) return "par:" + o.pj;
  return u.c != null && ids.has("op:" + o.j) ? "op:" + o.j : null;
}
const VISIBLES = 15;
function plegar(html, total, que) {
  if (total <= 30) return html.join("");                  // una sola contienda (máx. 25 listas): todas a la vista
  return html.slice(0, VISIBLES).join("") + `<details class="mas-barras"><summary>Ver ${que} restantes (${fmt.format(total - VISIBLES)})</summary>${html.slice(VISIBLES).join("")}</details>`;
}
function barrasDe(u) {
  const ops = opciones(u), val = u.val || 1;
  const filas = ops.map((o) => ({ n: o.n, sub: o.sub, c: colorDe(o, u), v: (o.votos / val) * 100, m: metricaDe(o, u), x: o.votos }));
  const max = Math.max(...filas.map((f) => f.v), (u.bl / val) * 100);
  const html = filas.map((f) => barra(f.n, f.sub, f.c, f.v, max, f.m, null, f.x));
  return plegar(html, html.length, u.c == null ? "los partidos" : CORP ? "las listas" : "los candidatos") + barra("Voto en blanco", "", CBLANCO, (u.bl / val) * 100, max, "blanco", null, u.bl);
}
function ganadasBarras() {
  const filas = [...ganadas()].sort((a, b) => b[1] - a[1] || PART[a[0]][1].localeCompare(PART[b[0]][1], "es")).map(([pj, n]) => ({ n: PART[pj][1], c: PCOL.get(pj) || GRIS, v: n }));
  const max = Math.max(...filas.map((f) => f.v));
  return plegar(filas.map((f) => barra(f.n, "", f.c, f.v, max, null, `${f.v}`)), filas.length, "los partidos y coaliciones");
}

/* ───────── Recuadro «votos de la opción elegida» ───────── */
function foco(lista, u) {
  const m = estado.metrica;
  if (!esOpcion(m)) return "";
  const nom = esc(nombreOpcion()), v = votosDe(u, m);
  if (v == null) return m === "cand" && !cd() ? `<div class="foco">Cargando los votos de ${nom}…</div>` : `<div class="foco"><b>${nom}</b> no se presentó aquí.</div>`;
  let extra = "";
  if (lista.length > 1) {
    const xs = lista.filter((x) => !x.sd).map((x) => votosDe(x, m)), pres = xs.filter((x) => x != null), con = pres.filter((x) => x > 0).length;
    const que = lista[0].tipo === "puesto" ? "puestos" : lista[0].tipo === "mun" ? "municipios" : "departamentos", donde = pres.length < xs.length ? " donde se presentó" : "";
    extra = !pres.length ? "" : con === pres.length ? `<small>Obtuvo votos en los ${fmt.format(con)} ${que}${donde}.</small>`
      : `<small>Obtuvo votos en <b>${fmt.format(con)}</b> de ${fmt.format(pres.length)} ${que}${donde}; en <b>${fmt.format(pres.length - con)}</b> no sacó ningún voto.</small>`;
  }
  return `<div class="foco"><span class="punto" style="background:${estado._esc?.hue || GRIS}"></span><b>${nom}</b>: <b>${fmt.format(v)} votos</b> · ${pct((v / (u.val || 1)) * 100)} de los válidos${extra}</div>`;
}

/* ───────── Resumen (municipio, departamento o toda Colombia) ───────── */
function pintarResumen() {
  const A = alcance(), um = enMun() ? A : null, ud = enDep() ? UD[estado.dep] : null, nv = nivelVisto();
  const lista = unidadesMapa();
  const titulo = um ? um.n : ud ? ud.n : "Toda Colombia";
  const ops = opciones(A), g = ops[0];
  const entero = PRES ? !ud : D.ambito === "dep" ? !!ud && !um : !!um;   // lo que se mira es la contienda completa
  let linea;
  if (A.c != null && g) linea = `${CORP ? "Lista más votada" : entero ? "Ganó" : "Más votado aquí"}: <b>${esc(g.n)}</b>${g.sub ? ` (${esc(g.sub)})` : ""} con ${pct((g.votos / A.val) * 100)} · ventaja de ${pct(((g.votos - (ops[1]?.votos || 0)) / A.val) * 100)} sobre ${esc(ops[1]?.n || "nadie")}`;
  else if (!CORP) { const cs = contiendasEn(); linea = `${fmt.format(cs.length)} ${CUERPO} en disputa · ${fmt.format(cs.reduce((s, x) => s + x.o.length, 0))} candidatos`; }
  else { const cs = contiendasEn(); linea = `${fmt.format(cs.length)} ${CUERPO} · ${fmt.format(new Set(cs.flatMap((x) => x.o.map((o) => o[1]))).size)} partidos y movimientos con lista`; }
  const ganPorPartido = !PRES && !CORP && A.c == null;
  const ext = PRES && !ud && EXT?.activo ? `<p class="nota" style="margin:8px 0 0">Incluye el exterior: ${fmt.format(EXT.vot)} votantes en ${fmt.format(EXT.ms.length)} países (no salen en el mapa; míralos eligiendo «Exterior» en Departamento).</p>` : "";
  const nPts = (ud ? ud.ms : UM.filter((u) => u.activo)).reduce((s, m) => s + m.ps.filter((p) => p.lat != null).length, 0);
  const otroNivel = !um && (nv === "puesto" ? ["mun", "Ver el mapa por municipio"] : ["puesto", `📍 Ver los ${fmt.format(nPts)} puestos de votación en el mapa`]);
  const solo = um && ud.ms.length === 1;
  $("resumen").innerHTML = `${um && !solo ? `<button class="volver" id="volver">← Volver a ${esc(ud.n)}</button>` : ud ? `<button class="volver" id="volver">← Volver a toda Colombia</button>` : ""}
    <h2>${esc(titulo)}${um && um.n !== ud.n ? `<small class="donde"> · ${esc(ud.n)}</small>` : ""}</h2>
    <p class="nota">${linea}</p>
    ${foco(lista, A)}
    <div class="cifras">
      <div class="cifra"><small>Votantes</small><b>${fmt.format(A.vot)}</b></div>
      <div class="cifra"><small>Participación</small><b>${A.hab ? pct((A.vot / A.hab) * 100) : "–"}</b></div>
      <div class="cifra"><small>Puestos · mesas</small><b>${fmt.format(A.np)} · ${fmt.format(A.mesas)}</b></div>
    </div>
    ${ganPorPartido ? `<h3 class="h3">${CARGO === "alcaldia" ? "Alcaldías" : "Gobernaciones"} ganadas por partido</h3>${ganadasBarras()}
      <p class="nota" style="margin:10px 0 0">Muchos ganaron con coaliciones o movimientos con nombre propio, no con la etiqueta de un partido nacional. Elige un ${CARGO === "alcaldia" ? "municipio" : "departamento"} para ver a sus candidatos.</p>`
      : `<h3 class="h3">${A.c == null ? `Votos por partido (suma de ${CUERPO})` : CORP ? "Votos por lista (% de los votos válidos)" : "% de los votos válidos"}</h3>${barrasDe(A)}`}
    <p class="nota" style="margin:8px 0 0">Votos válidos: ${fmt.format(A.val)} (incluye el voto en blanco). Nulos: ${pct((A.nul / A.vot) * 100)} y tarjetas no marcadas: ${pct((A.nm / A.vot) * 100)} de los votantes.${!ganPorPartido ? " Toca una barra para verla en el mapa." : ""}</p>
    ${um?.parcial ? `<div class="aviso-aprox">La Registraduría no publicó los votos por puesto de este concejo (solo el total del municipio). Por eso los puestos salen en gris.</div>` : ""}
    ${ext}
    ${otroNivel && !(ud === EXT) ? `<p style="margin:12px 0 0"><button class="boton" id="ir-nivel" data-v="${otroNivel[0]}">${esc(otroNivel[1])}</button></p>` : ""}`;
  const v = $("volver");
  if (v) v.onclick = () => (um && !solo ? salirMunicipio() : salirDep());
  const ir = $("ir-nivel");
  if (ir) ir.onclick = () => { ponerNivel(ir.dataset.v); if (!PC?.activa()) $("mapa-caja").scrollIntoView({ behavior: "smooth", block: "start" }); };
  enlazarBarras($("resumen"));
}
function enlazarBarras(caja) {
  caja.querySelectorAll("button.barra[data-metrica]").forEach((b) => (b.onclick = () => {
    estado.metrica = b.dataset.metrica; $("f-metrica").value = estado.metrica; ordenarPorOpcion(); todo(false);
    if (MOVIL.matches || window.scrollY > $("mapa-caja").offsetTop + 200) $("mapa-caja").scrollIntoView({ behavior: "smooth", block: "start" });
  }));
}

/* ───────── Candidatos más votados (asamblea y concejo) ───────── */
function pintarCands() {
  const caja = $("cands");
  if (!CORP || estado.dep != null && UD[estado.dep] === EXT) { caja.hidden = true; return; }
  caja.hidden = false;
  const p = estado.puesto != null ? P[estado.puesto] : null;
  const donde = p ? p.n : nombreAlcance();
  const cs = candidatos();
  let cuerpo;
  if (!cs) cuerpo = `<p class="nota">Cargando candidatos…</p>`;
  else {
    const q = llano(estado.candBusca.trim());
    const filtr = q ? cs.filter((c) => llano(c.n + " " + PART[c.pj][1] + " " + c.donde).includes(q)) : cs;
    const ver = estado.candTodos || q ? filtr.slice(0, 400) : filtr.slice(0, 10);
    cuerpo = `<table class="cands"><tbody>${ver.map((c) => `<tr data-k="${cs.indexOf(c)}" title="Ver sus votos en el mapa" class="${estado.metrica === "cand" && c.ci != null && estado.cand === c.ci && c.area === areaCand() ? "sel" : ""}"><td>${cs.indexOf(c) + 1}</td><td><span class="punto" style="background:${PCOL.get(c.pj) || GRIS}"></span>${esc(c.n)}<small>${esc(PART[c.pj][1])}${c.donde ? " · " + esc(c.donde) : ""}</small></td><td>${fmt.format(c.votos)}</td></tr>`).join("")}</tbody></table>
      ${!ver.length ? `<p class="nota">Ningún candidato coincide.</p>` : ""}
      ${!q && filtr.length > 10 ? `<button class="mas" id="cands-mas">${estado.candTodos ? "Ver solo los 10 primeros" : `Ver los ${fmt.format(Math.min(filtr.length, 400))} candidatos`}</button>` : ""}`;
    caja._cs = cs;
  }
  const nota = !enDep() ? `Los ${fmt.format(D.top.length)} candidatos con más votos preferentes del país${CARGO === "concejo" ? " (cada uno en el concejo de su municipio)" : " (cada uno en la asamblea de su departamento)"}. Toca uno para ver dónde sacó sus votos.`
    : `Votos preferentes de cada candidato${CARGO === "concejo" && !enMun() && !p ? " en el concejo de su municipio" : ""}. Las listas también reciben votos «solo por el partido».`;
  caja.innerHTML = `<div class="cab-tabla" style="margin-bottom:4px"><h2 style="margin:0">Candidatos más votados · ${esc(donde)}</h2></div>
    <p class="nota">${nota}</p>
    <input type="search" id="cands-q" placeholder="Buscar candidato, partido o lugar…" aria-label="Buscar candidato" value="${esc(estado.candBusca)}" style="width:100%;margin-bottom:6px">
    ${cuerpo}`;
  const qi = $("cands-q"); qi.oninput = () => { estado.candBusca = qi.value; const pos = qi.selectionStart; pintarCands(); const n = $("cands-q"); n.focus(); n.setSelectionRange(pos, pos); };
  const mas = $("cands-mas"); if (mas) mas.onclick = () => { estado.candTodos = !estado.candTodos; pintarCands(); };
  caja.querySelectorAll("tr[data-k]").forEach((tr) => (tr.onclick = () => verCandidato(caja._cs[+tr.dataset.k])));
}
function verCandidato(c) {
  if (CARGO === "asamblea") { if (estado.dep !== c.area) entrarDep(c.area, false); }
  else if (estado.municipio !== c.area) entrarMunicipio(c.area, false);
  estado.puesto = null; estado.fichaU = null;
  if (c.ci == null) estado._pend = { area: c.area, n: c.n, pj: c.pj, ci: c.k };
  else { estado.metrica = "cand"; estado.cand = c.ci; }
  resolverPendiente();
  if (!enMun()) { ponerNivel("puesto", true); estado.tabla = "puesto"; }
  if (estado.metrica === "cand") ordenarPorOpcion();
  todo(true);
  $("mapa-caja").scrollIntoView({ behavior: "smooth", block: "start" });
}
function ordenarPorOpcion() { if (esOpcion(estado.metrica)) estado.orden = { k: "mv", dir: -1 }; }

/* ───────── Detalle del puesto ───────── */
const AVISO = { a: "⚠️ Ubicación aproximada: este puesto no aparece con coordenadas en la lista oficial (es nuevo o cambió de nombre); se muestra cerca de los demás puestos de su zona.",
  x: "Este puesto no tiene ubicación en el mapa." };
function pintarPuesto() {
  const p = estado.puesto != null ? P[estado.puesto] : null, caja = $("puesto");
  if (!p) { caja.hidden = true; return; }
  const um = UM[p.m];
  caja.hidden = false;
  if (p.sd) {
    caja.innerHTML = `<button class="volver" id="cerrar-puesto">✕ Cerrar puesto</button><h2>📍 ${esc(p.n)}</h2><p class="nota">${esc(um.n)} · ${esc(UD[um.d].n)} · zona ${esc(p.z)}</p>
      <div class="aviso-aprox">La Registraduría no publicó los votos de este puesto para el concejo. Mira el total del municipio.</div>`;
  } else {
    const g = opciones(p)[0], dato = (t, v) => `<div><small>${t}</small><b>${v}</b></div>`;
    caja.innerHTML = `<button class="volver" id="cerrar-puesto">✕ Cerrar puesto</button>
      <h2>📍 ${esc(p.n)}</h2>
      <p class="nota" style="margin-bottom:4px">${esc(lugarDe(um))}${p.co ? " · " + esc(p.co) : ""} · zona ${esc(p.z)}</p>
      ${p.dir ? `<p class="nota" style="margin-bottom:4px">📌 ${esc(p.dir)}</p>` : ""}
      <p class="nota">${CORP ? "Lista más votada" : "Ganó en este puesto"}: <b>${esc(g.n)}</b> con ${pct((g.votos / (p.val || 1)) * 100)} (${fmt.format(g.votos)} votos)</p>
      ${foco([p], p)}
      <div class="cifras"><div class="cifra"><small>Votantes</small><b>${fmt.format(p.vot)}</b></div>
        <div class="cifra"><small>Participación</small><b>${p.hab ? pct((p.vot / p.hab) * 100) : "–"}</b></div>
        <div class="cifra"><small>Mesas</small><b>${p.mesas}</b></div></div>
      <h3 class="h3">${PRES ? "Votos de cada candidato" : CORP ? "Votos por lista" : "Votos de cada candidato"} (% de los válidos)</h3>
      ${barrasDe(p)}
      <div class="datos-puesto">${dato("Habilitados", fmt.format(p.hab))}${dato("Votantes", fmt.format(p.vot))}${dato("Votos válidos", fmt.format(p.val))}${dato("En blanco", `${fmt.format(p.bl)} · ${pct((p.bl / (p.val || 1)) * 100)}`)}${dato("Nulos", `${fmt.format(p.nul)} · ${pct((p.nul / (p.vot || 1)) * 100)}`)}${dato("No marcadas", `${fmt.format(p.nm)} · ${pct((p.nm / (p.vot || 1)) * 100)}`)}${p.cod ? dato("Código del puesto", esc(p.cod)) : ""}</div>
      ${p.lat != null && p.pr === "e" ? `<p style="margin:10px 0 0"><a class="enlace" href="https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}" target="_blank" rel="noopener">Ver el sitio en Google Maps ↗</a></p>` : ""}
      ${AVISO[p.pr] && um.d !== EXT?.i ? `<div class="aviso-aprox">${AVISO[p.pr]}</div>` : ""}`;
  }
  $("cerrar-puesto").onclick = () => { estado.puesto = null; todo(false); };
  enlazarBarras(caja);
}

/* ───────── Ficha (celular y pantalla completa) ───────── */
const unidadFicha = () => (estado.puesto != null ? P[estado.puesto] : estado.fichaU ? (estado.fichaU.tipo === "dep" ? UD : UM)[estado.fichaU.i] : null);
function pintarFicha() {
  const f = $("ficha"), u = unidadFicha(), ver = FICHA() && !!u;
  f.hidden = !ver; $("mapa-caja").classList.toggle("con-ficha", ver);
  if (!ver) return;
  const p = u.tipo === "puesto" ? u : null;
  const lugar = p ? `${esc(UM[p.m].n)}${p.co ? " · " + esc(p.co) : ""}` : u.tipo === "mun" ? esc(UD[u.d].n) : `${u.ms.length} municipios`;
  const cerrar = `<button class="ficha-x" type="button" aria-label="Cerrar">×</button>`;
  if (u.sd) {
    f.innerHTML = `<div class="ficha-cab"><h3>📍 ${esc(u.n)}</h3>${cerrar}</div><p class="meta">${lugar} · sin votos publicados por puesto</p>`;
  } else {
    const ops = opciones(u), val = u.val || 1;
    const todas = ops.map((o) => ({ n: cortoN(o), c: colorDe(o, u), v: (o.votos / val) * 100, x: o.votos }));
    const blanco = { n: "Blanco", c: CBLANCO, v: (u.bl / val) * 100, x: u.bl }, verN = 6;
    const partes = [...todas.slice(0, verN), blanco], masN = Math.max(0, todas.length - verN);
    const vo = esOpcion(estado.metrica) ? votosDe(u, estado.metrica) : null;
    const dest = !estado._esc ? "" : esOpcion(estado.metrica)
      ? `<p class="meta foco-mini"><b>${esc(nombreOpcion())}: ${vo == null ? "no se presentó" : `${fmt.format(vo)} votos · ${pct(valor(u, estado.metrica))}`}</b></p>`
      : `<p class="meta"><b>${esc(etiqueta())}: ${pct(valor(u, estado.metrica))}</b></p>`;
    const botones = u.tipo === "dep" ? `<div style="display:flex;gap:8px"><button class="ficha-mas oscuro" type="button" id="ficha-entrar">Ver sus ${u.ms.length} municipios</button><button class="ficha-mas" type="button" id="ficha-detalle">Detalle ↓</button></div>`
      : u.tipo === "mun" ? `<div style="display:flex;gap:8px"><button class="ficha-mas oscuro" type="button" id="ficha-entrar">Ver sus ${u.ps.length} puestos</button><button class="ficha-mas" type="button" id="ficha-detalle">Detalle ↓</button></div>`
      : `<button class="ficha-mas" type="button" id="ficha-detalle">Ver detalle completo ↓</button>`;
    f.innerHTML = `<div class="ficha-cab"><h3>${p ? "📍 " : ""}${esc(u.n)}</h3>${cerrar}</div>
      <p class="meta">${lugar} · ${fmt.format(u.vot)} votantes · particip. ${u.hab ? pct((u.vot / u.hab) * 100) : "–"}${p && p.pr === "a" ? " · ubicación aproximada" : ""}</p>${p?.dir ? `<p class="meta">📌 ${esc(p.dir)}</p>` : ""}${dest}
      <div class="apilada" role="img" aria-label="Reparto de los votos válidos">${[...todas, blanco].filter((o) => o.v >= 0.2).map((o) => `<i style="flex:${o.v} 0 0;background:${o.c}"></i>`).join("")}</div>
      <div class="ficha-vals">${partes.map((o) => `<span><span class="punto" style="background:${o.c}"></span>${esc(o.n.length > 22 ? o.n.slice(0, 21) + "…" : o.n)} <b>${pct(o.v)}</b> <small>(${fmt.format(o.x)})</small></span>`).join("")}${masN ? `<span class="ficha-mas-n">+ ${masN} más con sus votos en «Detalle»</span>` : ""}</div>
      ${botones}`;
    $("ficha-detalle").onclick = () => {
      if (u.tipo === "dep") { entrarDep(u.i, false); setTimeout(() => irA($("resumen")), 50); }
      else if (u.tipo === "mun") { entrarMunicipio(u.i, false); setTimeout(() => irA($("resumen")), 50); }
      else irA($("puesto"));
    };
    const en = $("ficha-entrar");
    if (en) en.onclick = () => (u.tipo === "dep" ? entrarDep(u.i, true) : entrarMunicipio(u.i, true));
  }
  f.querySelector(".ficha-x").onclick = () => { estado.puesto = null; estado.fichaU = null; todo(false); };
}

/* ───────── Tabla (departamentos, municipios o puestos) ───────── */
const MAX_FILAS = 600;
function modosTabla() { return enMun() ? ["puesto"] : enDep() ? ["mun", "puesto"] : ["dep", "mun", "puesto"]; }
function columnas(modo) {
  const A = alcance();
  const tops = A.c != null ? opciones(A).slice(0, 4).map((o) => ({ k: CORP ? "par:" + o.pj : "op:" + o.j, t: cortoN(o), title: o.n })) : [];
  return [
    { k: "n", t: enDep() && UD[estado.dep] === EXT ? { mun: "País", puesto: "Consulado" }[modo] : { dep: "Departamento", mun: "Municipio", puesto: "Puesto" }[modo], izq: true },
    modo === "mun" && !enDep() && { k: "dep", t: "Departamento", izq: true },
    modo === "puesto" && !enMun() && { k: "mun", t: enDep() && UD[estado.dep] === EXT ? "País" : "Municipio", izq: true },
    modo === "puesto" && { k: "mesas", t: "Mesas" },
    { k: "vot", t: "Votantes" }, { k: "particip", t: "Particip." },
    ...(esOpcion(estado.metrica) ? (() => { const n = nombreOpcion(), c = cortoN({ n, sub: estado.metrica === "cand" || !CORP ? "x" : "" }); return [{ k: "mv", t: "Votos " + c, title: "Votos de " + n }, { k: "mp", t: "% " + c, title: "% de " + n }]; })() : []),
    { k: "gan", t: CORP ? "Lista más votada" : "Ganador", izq: true }, { k: "fuerza", t: "% ganador" }, { k: "margen", t: "Ventaja" },
    ...tops.filter((t) => t.k !== estado.metrica), { k: "blanco", t: "En blanco" },
  ].filter(Boolean);
}
function celda(u, k) {
  if (k === "n") return u.n;
  if (k === "dep") return UD[u.d].n;
  if (k === "mun") return UM[u.m].n;
  if (k === "mesas") return u.mesas;
  if (k === "vot") return u.sd ? null : u.vot;
  if (k === "gan") return u.val ? opciones(u)[0].n : "";
  if (k === "mv") return votosDe(u, estado.metrica);
  if (k === "mp") return valor(u, estado.metrica);
  return valor(u, k);
}
function filasTabla(modo) {
  const filas0 = { dep: depVisibles, mun: munVisibles, puesto: puestosVisibles }[modo]();
  const q = llano($("buscar").value.trim()).split(/\s+/).filter(Boolean);
  const texto = (u) => llano(u.tipo === "dep" ? u.n : u.tipo === "mun" ? u.n + " " + UD[u.d].n : `${u.n} ${u.co} ${UM[u.m].n} ${u.dir}`);
  return filas0.filter((u) => !oculto(u)).filter((u) => !q.length || q.every((x) => texto(u).includes(x)))
    .sort((a, b) => { const A = celda(a, estado.orden.k), B = celda(b, estado.orden.k); return (typeof A === "string" ? A.localeCompare(B, "es") : (A ?? -1) - (B ?? -1)) * estado.orden.dir; });
}
function tabla() {
  const modos = modosTabla();
  if (!modos.includes(estado.tabla)) estado.tabla = enDep() ? "mun" : "dep";
  const modo = enMun() ? "puesto" : estado.tabla, cols = columnas(modo);
  if (!cols.some((c) => c.k === estado.orden.k)) estado.orden = { k: "vot", dir: -1 };
  const filas = filasTabla(modo);
  const ver = filas.slice(0, MAX_FILAS);
  const ext = enDep() && UD[estado.dep] === EXT;
  $("t-titulo").textContent = { dep: `Departamentos (${filas.length})`, mun: `${ext ? "Países" : "Municipios"} (${fmt.format(filas.length)})`, puesto: `${ext ? "Consulados" : "Puestos de votación"} (${fmt.format(filas.length)})` }[modo];
  $("t-sel").querySelector('[data-v="mun"]').textContent = ext ? "Países" : "Municipios"; $("t-sel").querySelector('[data-v="puesto"]').textContent = ext ? "Consulados" : "Puestos";
  $("t-sel").hidden = modos.length < 2;
  $("t-sel").querySelectorAll("button").forEach((b) => { b.hidden = !modos.includes(b.dataset.v); b.setAttribute("aria-pressed", String(b.dataset.v === modo)); });
  $("buscar").placeholder = { dep: "Buscar departamento…", mun: "Buscar municipio…", puesto: "Buscar puesto, barrio o municipio…" }[modo];
  $("t-mas").hidden = filas.length <= MAX_FILAS;
  $("t-mas").textContent = `Se muestran los primeros ${fmt.format(MAX_FILAS)} de ${fmt.format(filas.length)} según el orden elegido. Usa el buscador o elige un departamento para ver el resto.`;
  const sel = modo === "puesto" ? estado.puesto : modo === "mun" ? (estado.fichaU?.tipo === "mun" ? estado.fichaU.i : null) : estado.fichaU?.tipo === "dep" ? estado.fichaU.i : null;
  $("t-datos").innerHTML = `<thead><tr>${cols.map((c) => `<th data-k="${c.k}" class="${c.izq ? "izq" : ""}" ${c.title ? `title="${esc(c.title)}"` : ""} aria-sort="${c.k === estado.orden.k ? (estado.orden.dir > 0 ? "ascending" : "descending") : "none"}">${esc(c.t)}${c.k === estado.orden.k ? (estado.orden.dir > 0 ? " ▲" : " ▼") : ""}</th>`).join("")}</tr></thead><tbody>` +
    ver.map((u) => {
      const g = u.val ? opciones(u)[0] : null;
      return `<tr data-id="${u.i}" class="${sel === u.i ? "sel" : ""}">${cols.map((c) => {
        if (c.k === "n") return `<td class="izq">${u.pr === "a" ? "◌ " : ""}${esc(u.n)}${u.tipo === "puesto" && u.co ? `<small>${esc(u.co)}</small>` : ""}</td>`;
        if (c.k === "dep" || c.k === "mun") return `<td class="izq">${esc(celda(u, c.k))}</td>`;
        if (c.k === "mesas") return `<td>${u.mesas}</td>`;
        if (c.k === "vot") return `<td>${u.sd ? "–" : fmt.format(u.vot)}</td>`;
        if (c.k === "mv") { const x = votosDe(u, estado.metrica); return `<td class="mv">${x == null ? "–" : x === 0 ? '<span class="cero">0</span>' : fmt.format(x)}</td>`; }
        if (c.k === "gan") return `<td class="izq" style="min-width:150px">${g ? `<span class="punto" style="background:${colorDe(g, u)}"></span>${esc(g.n)}${g.sub && u.c != null && !unico() ? `<small>${esc(g.sub)}</small>` : ""}` : u.sd ? '<span class="cero">sin datos</span>' : ""}</td>`;
        return `<td>${pct(celda(u, c.k))}</td>`;
      }).join("")}</tr>`;
    }).join("") + "</tbody>";
  $("t-datos").querySelectorAll("th").forEach((th) => (th.onclick = () => {
    const nk = th.dataset.k;
    estado.orden = { k: nk, dir: estado.orden.k === nk ? -estado.orden.dir : ["n", "dep", "mun", "gan"].includes(nk) ? 1 : -1 }; tabla();
  }));
  $("t-datos").querySelectorAll("tbody tr").forEach((tr) => (tr.onclick = () => {
    const i = +tr.dataset.id;
    if (modo === "dep") entrarDep(i, true, true); else if (modo === "mun") entrarMunicipio(i, true, true); else elegir(i, true);
  }));
}
$("buscar").oninput = tabla;
$("t-sel").querySelectorAll("button").forEach((b) => (b.onclick = () => { estado.tabla = b.dataset.v; tabla(); }));

/* ───────── Buscador de puestos (y municipios) ───────── */
const lugarDe = (um) => (um.n === UD[um.d].n ? um.n : `${um.n} · ${UD[um.d].n}`);       // «Bogotá D.C.» una sola vez
let _idx = null;
const indice = () => _idx || (_idx = P.map((p) => (p.en ? llano(`${p.n} ${p.co} ${UM[p.m].n} ${UD[UM[p.m].d].n} ${p.dir}`) : null)));
function buscar(q) {
  const ts = llano(q).split(/\s+/).filter(Boolean), q0 = ts.join(" ");
  if (!ts.length) return [];
  const ok = (t) => ts.every((x) => t.includes(x)), empieza = (t) => (llano(t).startsWith(q0) ? 1 : 0);
  const muns = UM.filter((u) => u.activo && ok(llano(u.n + " " + UD[u.d].n))).sort((a, b) => empieza(b.n) - empieza(a.n) || b.hab - a.hab).slice(0, 3);
  const idx = indice(), ps = [], enNombre = (p) => (ok(llano(p.n)) ? 1 : 0);          // primero los que lo tienen en el nombre; luego los más grandes
  for (let i = 0; i < P.length; i++) if (idx[i] && ok(idx[i])) ps.push(P[i]);
  ps.sort((a, b) => enNombre(b) - enNombre(a) || b.hab - a.hab);
  return [...muns.map((u) => ({ tipo: "mun", u })), ...ps.slice(0, 14 - muns.length).map((u) => ({ tipo: "puesto", u }))];
}
const bq = $("b-puesto"), bl = $("b-lista");
let bRes = [], bSel = -1;
function pintarBusqueda() {
  const q = bq.value.trim();
  bRes = q.length >= 2 ? buscar(q) : [];
  bl.hidden = q.length < 2; bq.setAttribute("aria-expanded", String(!bl.hidden));
  bl.innerHTML = bRes.length ? bRes.map((r, k) => `<li role="option" data-k="${k}" class="${k === bSel ? "activo" : ""}" aria-selected="${k === bSel}">${r.tipo === "mun"
    ? `🏙️ <b>${esc(r.u.n)}</b><small>${r.u.n === UD[r.u.d].n ? "" : esc(UD[r.u.d].n) + " · "}municipio · ${fmt.format(r.u.ps.length)} puestos</small>`
    : `📍 <b>${esc(r.u.n)}</b><small>${esc(lugarDe(UM[r.u.m]))}${r.u.co ? " · " + esc(r.u.co) : ""}${r.u.dir ? " · " + esc(r.u.dir) : ""}</small>`}</li>`).join("")
    : `<li class="vacio">No encontré puestos con «${esc(q)}». Prueba con otra palabra del nombre o el municipio.</li>`;
  bl.querySelectorAll("li[data-k]").forEach((li) => { li.onpointerdown = (e) => e.preventDefault(); li.onclick = () => elegirBusqueda(+li.dataset.k); });
}
function elegirBusqueda(k) {
  const r = bRes[k];
  if (!r) return;
  bq.value = ""; bl.hidden = true; bSel = -1; bq.setAttribute("aria-expanded", "false"); bq.blur();
  if (r.tipo === "mun") entrarMunicipio(r.u.i, true, true);
  else irAPuesto(r.u.i);
}
function irAPuesto(i) {
  const p = P[i];
  estado.dep = UM[p.m].d; estado.municipio = p.m; estado.puesto = i; estado.fichaU = null; estado.candTodos = false;
  cargarCand(estado.dep); ajustarMetrica(); todo(true); centrarPuesto();
  $("mapa-caja").scrollIntoView({ behavior: "smooth", block: "start" });
}
bq.oninput = () => { bSel = -1; pintarBusqueda(); };
bq.onfocus = () => { if (bq.value.trim().length >= 2) pintarBusqueda(); };
bq.onblur = () => setTimeout(() => { bl.hidden = true; bq.setAttribute("aria-expanded", "false"); }, 200);
bq.onkeydown = (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); bSel = Math.max(0, Math.min(bRes.length - 1, bSel + (e.key === "ArrowDown" ? 1 : -1))); pintarBusqueda(); }
  else if (e.key === "Enter") { e.preventDefault(); elegirBusqueda(bSel >= 0 ? bSel : 0); }
  else if (e.key === "Escape") { bl.hidden = true; bq.setAttribute("aria-expanded", "false"); }
};

/* ───────── Buscador de candidatos por nombre (todos los cargos): dónde están sus votantes, puesto por puesto ─────────
   Presidencia, gobernación y alcaldía: candidatos de cada contienda. Asamblea y concejo: índice nacional aparte
   (datos/cand/<cargo>-indice.json, de indice_candidatos.py), que se baja solo al tocar el buscador. */
const BC = true;
let IDXCORP = null, _cargandoIdx = null;
function cargarIndice() {
  if (!CORP || IDXCORP || _cargandoIdx) return;
  _cargandoIdx = cargar(`../datos/cand/${CARGO}-indice.json`).then((x) => { IDXCORP = x; _idxC = null; if (document.activeElement === bcq) pintarBusquedaCand(); pintarCandElegido(); if (AP) pintarPartido(); })
    .catch(() => { _cargandoIdx = null; });
}
if (BC) {
  const caja = document.createElement("div");
  caja.className = "buscador ancho-movil";
  caja.innerHTML = `<label for="bc-q">🙋 Buscar candidato por nombre</label>
    <input type="search" id="bc-q" placeholder="Escribe tu nombre o el de un candidato…" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="bc-lista" aria-autocomplete="list">
    <ul id="bc-lista" role="listbox" aria-label="Candidatos" hidden></ul>`;
  $("b-puesto").closest(".buscador").after(caja);
  const sel = document.createElement("div");                     // «Viendo a …» va encima del mapa (la barra de filtros es fija)
  sel.id = "bc-sel"; sel.className = "bc-sel"; sel.hidden = true;
  $("mapa-caja").before(sel);
}
let _idxC = null;
function indiceCand() {                                           // [{c, j, a, n, pj, u, votos, puesto, t}]
  if (_idxC) return _idxC;
  if (CORP) {
    if (!IDXCORP) return [];
    _idxC = IDXCORP.f.map(([n, a, ci, opc, votos, pos]) => {
      const pj = CONT[C_DE_AREA.get(a)].o[opc][1], lugar = CARGO === "asamblea" ? UD[a].n : lugarDe(UM[a]);
      return { a, ci, n, pj, lugar, votos, pos, de: IDXCORP.n[a], t: llano(`${n} ${PART[pj][0]} ${PART[pj][1]} ${lugar}`), tn: llano(n) };
    });
    return _idxC;
  }
  _idxC = [];
  CONT.forEach((x, c) => {
    const u = PRES ? NAC : D.ambito === "dep" ? UD[x.a] : UM[x.a];
    if (!u || (!PRES && !u.activo) || u.c !== c) return;
    const orden = opciones(u);
    x.o.forEach(([nom, pj], j) => {
      if (!nom) return;
      const lugar = PRES ? "" : D.ambito === "dep" ? u.n : lugarDe(u);
      _idxC.push({ c, j, a: x.a, n: nom, pj, u, lugar, votos: u.v[j] || 0, puesto: orden.findIndex((o) => o.j === j) + 1,
        t: llano(`${nom} ${PART[pj][0]} ${PART[pj][1]} ${lugar}`), tn: llano(nom) });
    });
  });
  return _idxC;
}
function buscarCand(q) {
  const ts = llano(q).split(/\s+/).filter(Boolean), q0 = ts.join(" ");
  if (!ts.length) return [];
  const enNombre = (r) => (ts.every((x) => r.tn.includes(x)) ? 1 : 0), empieza = (r) => (r.tn.startsWith(q0) ? 1 : 0);
  return indiceCand().filter((r) => ts.every((x) => r.t.includes(x)))
    .sort((a, b) => empieza(b) - empieza(a) || enNombre(b) - enNombre(a) || b.votos - a.votos).slice(0, 15);
}
const cargoDe = (r) => (PRES ? "Presidencia" : ({ gobernacion: "Gobernación", asamblea: "Asamblea", alcaldia: "Alcaldía", concejo: "Concejo" })[CARGO] + " de " + r.lugar);
const bcq = $("bc-q"), bcl = $("bc-lista");
let bcRes = [], bcSel = -1;
function pintarBusquedaCand() {
  const q = bcq.value.trim();
  bcRes = q.length >= 2 ? buscarCand(q) : [];
  bcl.hidden = q.length < 2; bcq.setAttribute("aria-expanded", String(!bcl.hidden));
  if (CORP && !IDXCORP) { cargarIndice(); bcl.innerHTML = `<li class="vacio">Cargando los candidatos de todo el país…</li>`; return; }
  const detalle = (r) => CORP ? `${fmt.format(r.votos)} votos preferentes · n.º ${r.pos} de ${fmt.format(r.de)} candidatos`
    : `${fmt.format(r.votos)} votos (${pct(r.u.val ? (r.votos / r.u.val) * 100 : null)}) · ${r.puesto === 1 ? "🏆 ganó" : r.puesto + ".º lugar"}`;
  bcl.innerHTML = bcRes.length ? bcRes.map((r, k) => `<li role="option" data-k="${k}" class="${k === bcSel ? "activo" : ""}" aria-selected="${k === bcSel}">🙋 <b>${esc(r.n)}</b><small>${esc(cargoDe(r))} · ${esc(PART[r.pj][1])} · ${detalle(r)}</small></li>`).join("")
    : `<li class="vacio">No encontré candidatos con «${esc(q)}». Prueba solo con un nombre o un apellido.</li>`;
  bcl.querySelectorAll("li[data-k]").forEach((li) => { li.onpointerdown = (e) => e.preventDefault(); li.onclick = () => elegirCand(bcRes[+li.dataset.k]); });
}
function elegirCand(r) {
  if (!r) return;
  bcq.value = ""; bcl.hidden = true; bcSel = -1; bcq.setAttribute("aria-expanded", "false"); bcq.blur();
  if (CORP) { verCandidato({ area: r.a, n: r.n, pj: r.pj, ci: null, k: r.ci }); return; }
  estado._elegida = true;
  if (!PRES) { if (D.ambito === "dep") entrarDep(r.a, false); else entrarMunicipio(r.a, false); }
  estado.puesto = null; estado.fichaU = null;
  estado.metrica = "op:" + r.j;
  if (!enMun()) { ponerNivel("puesto", true); estado.tabla = "puesto"; }
  ordenarPorOpcion(); todo(true);
  $("mapa-caja").scrollIntoView({ behavior: "smooth", block: "start" });
}
function pintarCandElegido() {                                   // recuadro «Viendo a …» con enlace para compartir
  const box = $("bc-sel");
  if (!box) return;
  if (CORP) {
    const ver = estado.metrica === "cand" && estado.cand != null && cd() && areaCand() != null;
    box.hidden = !ver;
    if (!ver) return;
    const A = alcance(), area = CARGO === "asamblea" ? UD[estado.dep] : UM[estado.municipio];
    box.innerHTML = `<span>Viendo a <b>${esc(candNombre())}</b> · ${fmt.format(votosCand(A, estado.cand) || 0)} votos preferentes${A === area ? "" : " en " + esc(nombreAlcance())}</span>${botonesSel()}`;
    enlazarSel();
    return;
  }
  const A = alcance(), j = estado.metrica.startsWith("op:") ? +estado.metrica.slice(3) : null;
  const r = j != null && A.c != null ? indiceCand().find((x) => x.c === A.c && x.j === j) : null;
  box.hidden = !r;
  if (!r) return;
  box.innerHTML = `<span>Viendo a <b>${esc(r.n)}</b> · ${fmt.format(A.v[j] || 0)} votos${A === r.u ? "" : " en " + esc(nombreAlcance())}</span>${botonesSel()}`;
  enlazarSel();
}
const botonesSel = () => `<button type="button" id="bc-copiar" title="Copiar el enlace de este mapa">🔗 Copiar enlace</button><button type="button" id="bc-quitar" title="Dejar de ver a este candidato" aria-label="Quitar">✕</button>`;
function enlazarSel() {
  $("bc-copiar").onclick = async () => {
    const b = $("bc-copiar");
    try { await navigator.clipboard.writeText(location.href); b.textContent = "✅ Copiado"; } catch { prompt("Copia este enlace:", location.href); }
    setTimeout(() => { if (b.isConnected) b.textContent = "🔗 Copiar enlace"; }, 2000);
  };
  $("bc-quitar").onclick = () => { estado.metrica = "ganador"; estado.cand = null; estado.ocultarCeros = false; todo(false); };
}
if (BC) {
  bcq.oninput = () => { bcSel = -1; pintarBusquedaCand(); };
  bcq.onfocus = () => { cargarIndice(); if (bcq.value.trim().length >= 2) pintarBusquedaCand(); };
  bcq.onblur = () => setTimeout(() => { bcl.hidden = true; bcq.setAttribute("aria-expanded", "false"); }, 200);
  bcq.onkeydown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); bcSel = Math.max(0, Math.min(bcRes.length - 1, bcSel + (e.key === "ArrowDown" ? 1 : -1))); pintarBusquedaCand(); }
    else if (e.key === "Enter") { e.preventDefault(); elegirCand(bcRes[bcSel >= 0 ? bcSel : 0]); }
    else if (e.key === "Escape") { bcl.hidden = true; bcq.setAttribute("aria-expanded", "false"); }
  };
}

/* ───────── Descargar la tabla (CSV que abre Excel: «;» y coma decimal) ───────── */
function descargar() {
  const modo = enMun() ? "puesto" : estado.tabla, filas = filasTabla(modo), A = alcance(), uno = A.c != null;
  const ops = uno ? CONT[A.c].o.map(([nom, pj], j) => ({ j, n: nom || PART[pj][1] })) : [];
  const extra = esOpcion(estado.metrica) && (!uno || estado.metrica === "cand");
  const dec = (x) => (x == null || !isFinite(x) ? "" : x.toFixed(2).replace(".", ","));
  const cab = [...({ puesto: ["Departamento", "Municipio", "Comuna o localidad", "Zona", "Puesto", "Dirección", "Código", "Mesas"], mun: ["Departamento", "Municipio", "Puestos", "Mesas"], dep: ["Departamento", "Puestos", "Mesas"] })[modo],
    "Habilitados", "Votantes", "Participación (%)", "Votos válidos", "Votos en blanco", "Nulos", "No marcados",
    ...(uno ? ops.flatMap((o) => [`${o.n} (votos)`, `${o.n} (%)`]) : [CORP ? "Lista más votada" : "Ganador", "Votos del ganador", "% del ganador"]),
    ...(extra ? [`${nombreOpcion()} (votos)`, `${nombreOpcion()} (%)`] : [])];
  const lineas = filas.map((u) => {
    const lugar = { puesto: () => [UD[UM[u.m].d].n, UM[u.m].n, u.co, u.z, u.n, u.dir, u.cod, u.mesas], mun: () => [UD[u.d].n, u.n, u.ps.length, u.mesas], dep: () => [u.n, u.np, u.mesas] }[modo]();
    if (u.sd) return [...lugar, u.hab, "", "", "", "", "", ""];
    const g = u.val ? opciones(u)[0] : null;
    return [...lugar, u.hab, u.vot, dec(u.hab ? (u.vot / u.hab) * 100 : null), u.val, u.bl, u.nul, u.nm,
      ...(uno ? ops.flatMap((o) => [u.v[o.j], dec(u.val ? (u.v[o.j] / u.val) * 100 : null)]) : [g?.n ?? "", g?.votos ?? "", dec(g && u.val ? (g.votos / u.val) * 100 : null)]),
      ...(extra ? [votosDe(u, estado.metrica) ?? "", dec(valor(u, estado.metrica))] : [])];
  });
  const celdaCSV = (x) => { const t = String(x ?? ""); return /[";\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const texto = "\ufeff" + [cab, ...lineas].map((r) => r.map(celdaCSV).join(";")).join("\r\n");
  const nombre = `${CARGO}-${ANIO}-${llano(nombreAlcance()).replace(/[^a-z0-9]+/g, "-")}-${{ puesto: "puestos", mun: "municipios", dep: "departamentos" }[modo]}.csv`;
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" })); a.download = nombre;
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
$("t-csv").onclick = descargar;

/* ───────── Mapa ───────── */
let mapa = null, capaDep = null, capaMun = null, capaP = null;
let _zoom = 6;                                                                   // de lejos los círculos se achican (ciudades con cientos de puestos)
function radio(v) {                                                               // área ∝ votantes
  const f = Math.min(1, Math.max(0.2, 2 ** (_zoom - 12))), piso = _zoom < 7 ? 1.7 : _zoom < 9 ? 2.6 : MOVIL.matches ? 4 : 3.5;
  return Math.max(piso, ((MOVIL.matches ? 4.5 : 3) + Math.sqrt(v) / 9) * f);
}
function puntoDe(p) {                                                             // cómo se dibuja un puesto (null = no se ve)
  if ((enMun() ? p.m !== estado.municipio : enDep() && UM[p.m].d !== estado.dep) || oculto(p)) return null;
  const sel = estado.puesto === p.i, hov = estado._hoverP === p.i, c = colorUnidad(p), aprox = p.pr === "a", cero = esCero(p), sd = p.sd;
  const r = radio(p.vot || p.hab * 0.5) + (sel ? 2 : 0);
  return { r, arriba: sel || hov, abajo: cero || sd, relleno: aprox || cero ? "#ffffff" : c, opac: cero || sd ? 1 : aprox ? 0.9 : 0.88,
    borde: sel || hov ? "#191919" : cero || sd ? "#7a7a7a" : aprox ? c : "#ffffff", grosor: sel ? 3 : hov || aprox ? 2 : cero ? 1.5 : r < 2.7 ? 0.5 : 1 };
}
const hoverM = (u) => estado._hoverM === u.i || (estado.fichaU?.tipo === "mun" && estado.fichaU.i === u.i);
function estiloMun(f) {
  const u = UM[f.getProperty("i")], nv = nivelVisto();
  if (enDep() && u.d !== estado.dep) return { visible: false };
  if (!enDep() && nv === "dep") return { visible: false };
  if (!u.activo) return { fillColor: "#d9d9d9", fillOpacity: 0.55, strokeColor: "#bdbdbd", strokeWeight: 0.5, zIndex: 0, cursor: "default" };
  if (enMun()) { const s = u.i === estado.municipio; return { fillColor: "#191919", fillOpacity: s ? 0 : 0.1, strokeColor: s ? "#191919" : "#9a9a9a", strokeWeight: s ? 2.5 : 0.8, zIndex: s ? 2 : 1, clickable: !s }; }
  if (nv === "puesto") return { fillColor: "#191919", fillOpacity: 0.03, strokeColor: "#8c8c8c", strokeWeight: 0.8, clickable: true };
  const hov = hoverM(u), fino = !enDep();
  if (oculto(u)) return { fillColor: "#191919", fillOpacity: 0.04, strokeColor: "#b5b5b5", strokeWeight: 0.5, cursor: "pointer" };
  const cero = esCero(u);
  return { fillColor: colorUnidad(u), fillOpacity: cero ? 0.95 : 0.85, strokeColor: hov ? "#191919" : cero ? "#9a9a9a" : "#ffffff", strokeWeight: hov ? 2.5 : fino ? 0.4 : 1, zIndex: hov ? 3 : 1, cursor: "pointer" };
}
function estiloDep(f) {
  const u = UD[f.getProperty("i")], nv = nivelVisto();
  if (enDep()) {
    if (u.i === estado.dep) return { fillOpacity: 0, strokeColor: "#191919", strokeWeight: 2.5, clickable: false, zIndex: 5 };
    return { fillColor: "#191919", fillOpacity: 0.07, strokeColor: "#9a9a9a", strokeWeight: 0.8, zIndex: 1, cursor: u.activo ? "pointer" : "default" };
  }
  if (nv === "mun" || nv === "puesto") return { fillOpacity: 0, strokeColor: "#3d3d3d", strokeWeight: nv === "puesto" ? 0.8 : 1.1, clickable: false, zIndex: 5 };
  if (!u.activo) return { fillColor: "#d9d9d9", fillOpacity: 0.55, strokeColor: "#bdbdbd", strokeWeight: 0.6, cursor: "default" };
  const hov = estado._hoverD === u.i || (estado.fichaU?.tipo === "dep" && estado.fichaU.i === u.i), cero = esCero(u);
  if (oculto(u)) return { fillColor: "#191919", fillOpacity: 0.04, strokeColor: "#b5b5b5", strokeWeight: 0.6, cursor: "pointer" };
  return { fillColor: colorUnidad(u), fillOpacity: cero ? 0.95 : 0.85, strokeColor: hov ? "#191919" : cero ? "#9a9a9a" : "#ffffff", strokeWeight: hov ? 2.5 : 1, zIndex: hov ? 3 : 1, cursor: "pointer" };
}
function tip(e, u) {
  const t = $("tip"), caja = $("mapa-caja").getBoundingClientRect();
  if (!u.activo && u.tipo !== "puesto") {
    t.innerHTML = `<h3>${esc(u.n)}</h3><div class="meta">${u.tipo === "mun" ? esc(UD[u.d].n) + " · " : ""}${esc(CARGO === "gobernacion" || CARGO === "asamblea" ? (u.cod === "11001" || u.cod === "11" ? "Bogotá no elige gobernador ni asamblea" : NO_ELIGE) : "Área no municipalizada: " + NO_ELIGE)}</div>`;
  } else if (u.sd) {
    t.innerHTML = `<h3>${esc(u.n)}</h3><div class="meta">${esc(UM[u.m].n)} · ${u.mesas} mesas · la Registraduría no publicó los votos de este puesto</div>`;
  } else {
    const ops = opciones(u), val = u.val || 1;
    const vo = esOpcion(estado.metrica) ? votosDe(u, estado.metrica) : null;
    const dest = !estado._esc ? "" : esOpcion(estado.metrica)
      ? `<div class="dest">${esc(nombreOpcion())}: ${vo == null ? "no se presentó aquí" : vo === 0 ? "<b>0 votos</b> (ninguno aquí)" : `<b>${fmt.format(vo)} votos</b> · ${pct(valor(u, estado.metrica))}`}</div>`
      : `<div class="dest">${esc(etiqueta())}: <b>${pct(valor(u, estado.metrica))}</b></div>`;
    const verT = ops.length <= 16 ? ops.length : 12, masT = ops.length - verT;
    const lugar = u.tipo === "puesto" ? `${esc(UM[u.m].n)}${enDep() || UM[u.m].n === UD[UM[u.m].d].n ? "" : " (" + esc(UD[UM[u.m].d].n) + ")"}${u.co ? " · " + esc(u.co) : ""} · ${u.mesas} ${u.mesas === 1 ? "mesa" : "mesas"} · ` : u.tipo === "mun" ? esc(UD[u.d].n) + " · " : `${u.ms.length} municipios · `;
    t.innerHTML = `<h3>${esc(u.n)}</h3><div class="meta">${lugar}${fmt.format(u.vot)} votantes · particip. ${u.hab ? pct((u.vot / u.hab) * 100) : "–"}${u.pr === "a" ? " · ubicación aproximada" : ""}</div>${dest}
      <table>${ops.slice(0, verT).map((o) => `<tr><td><span class="punto" style="background:${colorDe(o, u)}"></span>${esc(o.n)}${o.sub && !CORP ? `<br><small style="margin-left:15px">${esc(o.sub)}</small>` : ""}</td><td><b>${pct((o.votos / val) * 100)}</b><small> ${fmt.format(o.votos)}</small></td></tr>`).join("")}
      ${masT ? `<tr><td colspan="2"><small>+ ${fmt.format(masT)} ${CORP ? "listas" : u.c == null ? "partidos" : "candidatos"} más: haz clic para ver a todos con sus votos</small></td></tr>` : ""}
      <tr><td><span class="punto" style="background:${CBLANCO}"></span>Voto en blanco</td><td><b>${pct((u.bl / val) * 100)}</b><small> ${fmt.format(u.bl)}</small></td></tr></table>
      ${u.tipo === "dep" ? `<div class="meta" style="margin:6px 0 0">Clic para ver sus ${u.ms.length} municipios</div>` : u.tipo === "mun" && !enMun() && nivelVisto() === "mun" ? `<div class="meta" style="margin:6px 0 0">Clic para ver sus ${u.ps.length} puestos</div>` : ""}`;
  }
  t.hidden = false;
  const x = e.domEvent.clientX - caja.left, y = e.domEvent.clientY - caja.top;
  t.style.left = Math.max(8, Math.min(x + 16, caja.width - t.offsetWidth - 8)) + "px";
  t.style.top = Math.max(8, y + t.offsetHeight + 20 > caja.height ? y - t.offsetHeight - 12 : y + 16) + "px";
}
function extenderGeo(b, geo) { geo.forEach((poli) => poli[0].forEach(([x, y]) => b.extend({ lat: y, lng: x }))); }
function encuadrar() {
  if (!mapa) return;
  const b = new google.maps.LatLngBounds();
  if (enMun()) {
    const ps = UM[estado.municipio].ps.filter((p) => p.lat != null);
    if (ps.length > 1) ps.forEach((p) => b.extend({ lat: p.lat, lng: p.lng })); else extenderGeo(b, UM[estado.municipio].geo);
    if (ps.length === 1) b.extend({ lat: ps[0].lat, lng: ps[0].lng });
  } else if (enDep()) extenderGeo(b, UD[estado.dep].geo);
  else { b.extend({ lat: -4.25, lng: -79.1 }); b.extend({ lat: 12.5, lng: -66.85 }); }
  if (b.isEmpty()) return;
  mapa.fitBounds(b, MOVIL.matches ? 10 : 30);
  google.maps.event.addListenerOnce(mapa, "idle", () => {
    if (mapa.getZoom() > 16) mapa.setZoom(16);
    if (!MOVIL.matches) return;                                 // celular: si cabe en el siguiente zoom, se acerca uno más
    const z = mapa.getZoom(), d = $("mapa"), ne = b.getNorthEast(), sw = b.getSouthWest();
    if (z >= 15) return;
    const yM = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI), k = 256 * 2 ** (z + 1);
    const w = ((ne.lng() - sw.lng()) / 360) * k, h = (yM(ne.lat()) - yM(sw.lat())) * k;
    if (w <= d.clientWidth * 1.03 && h <= d.clientHeight * 1.03) { mapa.setCenter(b.getCenter()); mapa.setZoom(z + 1); }
  });
}
/* Los puestos se dibujan en un lienzo propio (no en google.maps.Data): 14 mil círculos en milisegundos.
   El clic y el «pasar por encima» se resuelven por distancia al centro de cada círculo. */
function crearCapaPuestos() {
  const PTS = P.filter((p) => p.en && p.lat != null).sort((a, b) => b.vot - a.vot);   // los grandes primero (quedan debajo)
  const WX = new Float64Array(P.length), WY = new Float64Array(P.length);              // coordenadas «de mundo» (Mercator, 0–256)
  PTS.forEach((p) => { WX[p.i] = ((p.lng + 180) / 360) * 256; const s = Math.sin((p.lat * Math.PI) / 180); WY[p.i] = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256; });
  const A = new google.maps.LatLng(0, -74), B = new google.maps.LatLng(0, -64);
  class Capa extends google.maps.OverlayView {
    constructor() {
      super();
      this.cv = document.createElement("canvas"); this.cv.style.cssText = "position:absolute;left:0;top:0;pointer-events:none";
      this.ctx = this.cv.getContext("2d"); this.orden = []; this.rad = []; this._raf = 0;
    }
    onAdd() { this.getPanes().overlayMouseTarget.appendChild(this.cv); }
    onRemove() { this.cv.remove(); }
    draw() { this.pintar(); }
    marco() {                                                     // de coordenadas de mundo a píxeles del contenedor
      const pr = this.getProjection();
      if (!pr) return null;
      const a = pr.fromLatLngToContainerPixel(A), b = pr.fromLatLngToContainerPixel(B);
      if (!a || !b) return null;
      const k = (b.x - a.x) / ((10 / 360) * 256), ax = (106 / 360) * 256;   // lng −74 → x de mundo = 106/360·256
      return { pr, k, x0: a.x - ax * k, y0: a.y - 128 * k };
    }
    pedir() { if (!this._raf) this._raf = requestAnimationFrame(() => { this._raf = 0; this.pintar(); }); }
    pintar() {
      const m = this.marco();
      if (!m) return;
      const div = mapa.getDiv(), W = div.clientWidth, H = div.clientHeight, mg = 0.35, dpr = Math.min(2, window.devicePixelRatio || 1);
      const L = -W * mg, T = -H * mg, CW = W * (1 + 2 * mg), CH = H * (1 + 2 * mg);
      const d = m.pr.fromLatLngToDivPixel(A), c = m.pr.fromLatLngToContainerPixel(A);   // del contenedor al panel que se mueve con el mapa
      const cv = this.cv, ctx = this.ctx;
      cv.style.left = `${d.x - c.x + L}px`; cv.style.top = `${d.y - c.y + T}px`; cv.style.width = `${CW}px`; cv.style.height = `${CH}px`;
      const w = Math.round(CW * dpr), h = Math.round(CH * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
      this.orden = []; this.rad = [];
      if (nivelVisto() !== "puesto") return;
      ctx.setTransform(dpr, 0, 0, dpr, -L * dpr, -T * dpr);
      const capas = [[], [], []];
      for (const p of PTS) {
        const x = m.x0 + WX[p.i] * m.k, y = m.y0 + WY[p.i] * m.k;
        if (x < L - 30 || y < T - 30 || x > L + CW + 30 || y > T + CH + 30) continue;
        const e = puntoDe(p);
        if (e) capas[e.arriba ? 2 : e.abajo ? 0 : 1].push([p.i, x, y, e]);
      }
      for (const capa of capas) for (const [i, x, y, e] of capa) {
        ctx.beginPath(); ctx.arc(x, y, e.r, 0, 2 * Math.PI);
        ctx.globalAlpha = e.opac; ctx.fillStyle = e.relleno; ctx.fill();
        ctx.globalAlpha = 1; ctx.lineWidth = e.grosor; ctx.strokeStyle = e.borde; ctx.stroke();
        this.orden.push(i); this.rad.push(e.r + e.grosor / 2);
      }
    }
    bajo(latLng) {                                                // el puesto que está bajo el puntero (el de más arriba)
      if (!this.orden.length || !latLng) return null;
      const m = this.marco();
      if (!m) return null;
      const q = m.pr.fromLatLngToContainerPixel(latLng), extra = TACTIL.matches ? 8 : 1.5;
      for (let j = this.orden.length - 1; j >= 0; j--) {
        const i = this.orden[j], dx = m.x0 + WX[i] * m.k - q.x, dy = m.y0 + WY[i] * m.k - q.y, r = this.rad[j] + extra;
        if (dx * dx + dy * dy <= r * r) return i;
      }
      return null;
    }
  }
  const capa = new Capa();
  capa.setMap(mapa);
  return capa;
}
function avisoMapa() {
  const a = $("aviso-mapa"), ext = enDep() && UD[estado.dep] === EXT;
  a.hidden = !ext;
  if (ext) a.textContent = "Los consulados del exterior no aparecen en el mapa: míralos en la tabla de abajo.";
}
async function iniciarMapa() {
  let r, x;
  try { r = await fetch(CLAVE_URL, { cache: "no-store" }); x = await r.json(); }
  catch { $("mapa-msg").textContent = "No se pudo cargar el mapa. El resumen y la tabla sí funcionan."; return; }
  if (r.status === 429) { $("mapa-msg").innerHTML = "<b>El mapa alcanzó su límite de visitas de hoy.</b><br>Vuelve mañana para verlo. Mientras tanto, el resumen y la tabla de abajo sí funcionan."; return; }
  if (!x?.clave) { $("mapa-msg").textContent = "No se pudo cargar el mapa (clave no disponible). El resumen y la tabla sí funcionan."; return; }
  window.gm_authFailure = () => { $("mapa-msg").hidden = false; $("mapa-msg").textContent = "Google Maps rechazó la clave. El resumen y la tabla sí funcionan."; };
  await new Promise((ok, mal) => {
    window.__mapaListo = ok;
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(x.clave)}&v=weekly&language=es&region=CO&callback=__mapaListo`;
    s.async = true; s.onerror = mal; document.head.append(s);
  });
  mapa = new google.maps.Map($("mapa"), { center: { lat: 4.6, lng: -74 }, zoom: 5, mapTypeControl: !MOVIL.matches, streetViewControl: false, isFractionalZoomEnabled: true, fullscreenControl: false, clickableIcons: false,
    ...(MOVIL.matches ? { gestureHandling: "greedy", cameraControl: false, zoomControl: false } : {}),
    mapTypeControlOptions: { mapTypeIds: ["roadmap", "hybrid"] },
    styles: [{ featureType: "poi", stylers: [{ visibility: "off" }] }, { featureType: "transit", stylers: [{ visibility: "off" }] }] });
  $("mapa-msg").hidden = true;
  capaMun = new google.maps.Data({ map: mapa });
  capaMun.addGeoJson({ type: "FeatureCollection", features: UM.filter((u) => u.geo.length).map((u) => ({ type: "Feature", properties: { i: u.i }, geometry: { type: "MultiPolygon", coordinates: u.geo } })) });
  capaMun.setStyle(estiloMun);
  capaDep = new google.maps.Data({ map: mapa });
  capaDep.addGeoJson({ type: "FeatureCollection", features: UD.filter((u) => u.geo.length).map((u) => ({ type: "Feature", properties: { i: u.i }, geometry: { type: "MultiPolygon", coordinates: u.geo } })) });
  capaDep.setStyle(estiloDep);
  capaP = crearCapaPuestos();
  _zoom = mapa.getZoom() ?? 6;
  mapa.addListener("zoom_changed", () => { _zoom = mapa.getZoom(); capaP.pedir(); });
  mapa.addListener("idle", () => capaP.pedir());
  PC = pantallaCompleta(mapa, $("mapa-caja"), (si) => { if (!si && !MOVIL.matches) estado.fichaU = null; todo(false); });
  const sinTip = () => TACTIL.matches;
  let _evP = null;
  const clicPuesto = (e) => {                                     // true si el clic cayó en un puesto (y ya se atendió)
    if (_evP && e.domEvent === _evP) return true;
    const i = capaP.bajo(e.latLng);
    if (i == null) return false;
    _evP = e.domEvent; elegir(i, false); return true;
  };
  const moverPuesto = (e) => {                                    // true si el puntero está sobre un puesto
    if (sinTip()) return false;
    const i = capaP.bajo(e.latLng);
    if (i !== estado._hoverP) { estado._hoverP = i; capaP.pedir(); if (i == null) $("tip").hidden = true; }
    if (i != null) tip(e, P[i]);
    return i != null;
  };
  mapa.addListener("mousemove", moverPuesto);
  mapa.addListener("click", clicPuesto);
  mapa.addListener("mouseout", () => { if (estado._hoverP != null) { estado._hoverP = null; capaP.pedir(); $("tip").hidden = true; } });
  capaMun.addListener("mouseover", (e) => {
    if (sinTip()) return;
    if (moverPuesto(e)) return;
    const u = UM[e.feature.getProperty("i")];
    if (!u.activo) { tip(e, u); return; }
    if (enMun() || nivelVisto() === "puesto") return;
    estado._hoverM = u.i; capaMun.overrideStyle(e.feature, estiloMun(e.feature)); tip(e, u);
  });
  capaMun.addListener("mousemove", (e) => { if (moverPuesto(e)) return; const u = UM[e.feature.getProperty("i")]; if (!sinTip() && (!u.activo || (!enMun() && nivelVisto() === "mun"))) tip(e, u); else if (nivelVisto() === "puesto") $("tip").hidden = true; });
  capaMun.addListener("mouseout", (e) => { estado._hoverM = null; capaMun.revertStyle(e.feature); $("tip").hidden = true; });
  capaMun.addListener("click", (e) => {
    if (clicPuesto(e)) return;
    const u = UM[e.feature.getProperty("i")];
    if (!u.activo || u.i === estado.municipio) return;
    if (FICHA() && !enMun() && nivelVisto() === "mun") { estado.fichaU = estado.fichaU?.tipo === "mun" && estado.fichaU.i === u.i ? null : { tipo: "mun", i: u.i }; estado.puesto = null; todo(false); }
    else entrarMunicipio(u.i, true);
  });
  capaDep.addListener("mouseover", (e) => {
    if (moverPuesto(e)) return;
    const u = UD[e.feature.getProperty("i")];
    if (sinTip() || enDep() || nivelVisto() !== "dep") return;
    estado._hoverD = u.i; capaDep.overrideStyle(e.feature, estiloDep(e.feature)); tip(e, u);
  });
  capaDep.addListener("mousemove", (e) => { if (moverPuesto(e)) return; if (!sinTip() && !enDep() && nivelVisto() === "dep") tip(e, UD[e.feature.getProperty("i")]); });
  capaDep.addListener("mouseout", (e) => { estado._hoverD = null; capaDep.revertStyle(e.feature); $("tip").hidden = true; });
  capaDep.addListener("click", (e) => {
    if (clicPuesto(e)) return;
    const u = UD[e.feature.getProperty("i")];
    if (!u.activo || u.i === estado.dep) return;
    if (FICHA() && !enDep()) { estado.fichaU = estado.fichaU?.tipo === "dep" && estado.fichaU.i === u.i ? null : { tipo: "dep", i: u.i }; estado.puesto = null; todo(false); }
    else entrarDep(u.i, true);
  });
  avisoMapa();
  encuadrar();
  if (estado.puesto != null) centrarPuesto();
}
function centrarPuesto() {
  if (!mapa || estado.puesto == null) return;
  const p = P[estado.puesto];
  if (p.lat == null) return;
  google.maps.event.addListenerOnce(mapa, "idle", () => { mapa.panTo({ lat: p.lat, lng: p.lng }); if (mapa.getZoom() < 14) mapa.setZoom(15); });
  mapa.panTo({ lat: p.lat, lng: p.lng });
}

/* ───────── Navegación ───────── */
function elegir(i, desdeTabla) {
  estado.puesto = estado.puesto === i ? null : i; estado.fichaU = null;
  if (estado.puesto != null && desdeTabla && !enMun()) { estado.municipio = P[i].m; estado.dep = UM[P[i].m].d; ajustarMetrica(); }
  todo(false);
  if (desdeTabla && estado.puesto != null) { centrarPuesto(); if (!PC?.activa()) $("mapa-caja").scrollIntoView({ behavior: "smooth", block: MOVIL.matches ? "center" : "start" }); }
  else if (estado.puesto != null && !FICHA()) $("puesto").scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function entrarDep(i, mover, desdeTabla) {
  if (UD[i].ms.length === 1 && UD[i] !== EXT) return entrarMunicipio(UD[i].ms[0].i, mover, desdeTabla);   // Bogotá: un solo municipio
  if (estado.dep !== i) estado.candBusca = "";
  estado.dep = i; estado.municipio = null; estado.puesto = null; estado.fichaU = null; estado.candTodos = false;
  if (estado.nivel === "dep") estado.nivel = "mun";
  cargarCand(i); ajustarMetrica(); todo(mover);
  if (desdeTabla) $("mapa-caja").scrollIntoView({ behavior: "smooth", block: "start" });
}
function entrarMunicipio(i, mover, desdeTabla) {
  estado.dep = UM[i].d; estado.municipio = i; estado.puesto = null; estado.fichaU = null; estado.candTodos = false;
  cargarCand(estado.dep); ajustarMetrica(); todo(mover);
  if (desdeTabla) $("mapa-caja").scrollIntoView({ behavior: "smooth", block: "start" });
}
function salirMunicipio() { estado.municipio = null; estado.puesto = null; estado.fichaU = null; ajustarMetrica(); todo(true); }
function salirDep() { estado.dep = null; estado.municipio = null; estado.puesto = null; estado.fichaU = null; estado.candBusca = ""; ajustarMetrica(); todo(true); }
function ajustarMetrica() {
  colores();
  const ahora = alcance().c;
  if (ahora !== estado._cAntes) {
    if (estado.metrica.startsWith("op:") && !PRES) estado.metrica = "ganador";
    if (estado.metrica === "cand") { estado.cand = null; if (ahora == null) estado.metrica = "ganador"; }
  }
  if (!PRES && !CORP && !estado._elegida && ahora !== estado._cAntes) estado.metrica = ahora == null ? "margen" : "ganador";   // varias contiendas: casi todos ganan con coaliciones propias → la ventaja dice más
  if (!metricas().some((x) => x[0] === estado.metrica)) estado.metrica = "ganador";
  estado._cAntes = ahora;
}
function ponerNivel(v, sinPintar) {
  estado.nivel = v; estado.fichaU = null;
  if (modosTabla().includes(v)) estado.tabla = v;
  if (!sinPintar) todo(false);
}

/* ───────── Filtros ───────── */
for (const d of UD.filter((d) => d.activo)) $("f-dep").append(new Option(d.n, String(d.i)));
function llenarMunicipios() {
  const s = $("f-municipio"), clave = String(estado.dep);
  if (s.dataset.clave !== clave) {
    s.length = 1; s.dataset.clave = clave;
    if (enDep()) for (const u of UD[estado.dep].ms) s.append(new Option(u.n, String(u.i)));
    else for (const d of UD.filter((d) => d.activo && d !== EXT)) { const g = document.createElement("optgroup"); g.label = d.n; d.ms.forEach((u) => g.append(new Option(u.n, String(u.i)))); s.append(g); }
    s.options[0].textContent = enDep() ? "Todos" : "Todos (elige uno)";
  }
  s.value = estado.municipio == null ? "" : String(estado.municipio);
  $("f-dep").value = estado.dep == null ? "" : String(estado.dep);
}
function llenarMetricas() {
  const s = $("f-metrica"); s.innerHTML = "";
  for (const [k, t] of metricas()) s.append(new Option(t, k));
  s.value = estado.metrica;
  const c = $("f-cand-caja"), sc = $("f-cand");
  c.hidden = estado.metrica !== "cand";
  if (estado.metrica !== "cand") return;
  const x = cd(), area = areaCand(), C = C_DE_AREA.get(area);
  const lista = x && x.cands[area] ? x.cands[area].map(([n, opc], ci) => ({ ci, n, pj: CONT[C].o[opc][1] })) : [];
  const clave = CARGO + ":" + area + ":" + lista.length;
  if (sc.dataset.clave !== clave) {
    sc.innerHTML = ""; sc.dataset.clave = clave;
    if (!lista.length) sc.append(new Option("Cargando candidatos…", ""));
    for (const pj of [...new Set(lista.map((x) => x.pj))]) { const g = document.createElement("optgroup"); g.label = PART[pj][1]; lista.filter((x) => x.pj === pj).forEach((x) => g.append(new Option(x.n, x.ci))); sc.append(g); }
  }
  if (estado.cand == null && lista.length) estado.cand = lista[0].ci;
  sc.value = estado.cand ?? "";
}
function llenarNivel() {
  const pv = MOVIL.matches && !enDep() ? "Puesto" : "Puesto de votación";
  const caja = $("f-nivel-caja"), s = $("f-nivel"), ops = enMun() || (enDep() && UD[estado.dep] === EXT) ? [] : enDep() ? [["mun", "Municipio"], ["puesto", pv]] : [["dep", "Departamento"], ["mun", "Municipio"], ["puesto", pv]];
  caja.hidden = !ops.length;
  const clave = ops.map((o) => o.join(":")).join();
  if (s.dataset.clave !== clave) { s.dataset.clave = clave; s.innerHTML = ops.map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join(""); s.querySelectorAll("button").forEach((b) => (b.onclick = () => ponerNivel(b.dataset.v))); }
  const nv = nivelVisto();
  s.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === nv)));
}
$("f-dep").onchange = (e) => (e.target.value === "" ? salirDep() : entrarDep(+e.target.value, true));
$("f-municipio").onchange = (e) => (e.target.value === "" ? salirMunicipio() : entrarMunicipio(+e.target.value, true));
$("f-metrica").onchange = (e) => { estado.metrica = e.target.value; estado._elegida = true; if (estado.metrica === "cand") estado.cand = null; ordenarPorOpcion(); todo(false); };
$("f-cand").onchange = (e) => { estado.cand = e.target.value === "" ? null : +e.target.value; if (!enMun()) { ponerNivel("puesto", true); estado.tabla = "puesto"; } ordenarPorOpcion(); todo(false); };
$("f-unidad").querySelectorAll("button").forEach((b) => (b.onclick = () => { estado.unidad = b.dataset.v; todo(false); }));
$("f-ceros").onchange = (e) => { estado.ocultarCeros = e.target.checked; todo(false); };

function escribirHash() {
  const h = new URLSearchParams();
  if (estado.dep != null) h.set("d", estado.dep);
  if (enMun()) h.set("m", estado.municipio);
  else if (estado.nivel !== "mun") h.set("n", estado.nivel);
  if (AP && ap.q !== AP_DEF) h.set("pa", ap.q);
  const base = h.toString();
  if (estado.puesto != null) h.set("p", estado.puesto);
  if (estado.metrica.startsWith("op:")) h.set("o", estado.metrica.slice(3));
  if (estado.metrica === "cand" && estado.cand != null) h.set("k", estado.cand);
  const s = h.toString();
  history.replaceState(null, "", s ? "#" + s : location.pathname + location.search);
  document.querySelectorAll(".cargos a").forEach((a) => { const t = +a.dataset.anio === ANIO ? s : base; a.hash = t ? "#" + t : ""; });
}
/* ───────── Análisis de un partido (abajo): sus primeros candidatos y sus resultados en cada lugar donde se presentó ─────────
   El partido se elige escribiendo su nombre; entran todas las variantes que lo contienen (solo o en coalición) y se pueden quitar.
   Sigue el alcance elegido (Colombia, un departamento o un municipio). Asamblea y concejo usan el índice nacional de candidatos. */
const AP = !PRES;
const PAL_VACIAS = new Set(["y", "de", "del", "la", "el", "los", "las", "por", "en", "e", "partido", "politico", "movimiento"]);
const tokensPartido = (q) => llano(q).replace(/&/g, " ").split(/[^a-z0-9ñ]+/).filter((x) => x && !PAL_VACIAS.has(x));
const AP_DEF = PART.some((x) => /dignidad\s*(&|y)\s*compromiso/i.test(x[0])) ? "Dignidad & Compromiso" : "";
const ap = { q: new URLSearchParams(location.hash.slice(1)).get("pa") ?? AP_DEF, fuera: new Set(), todosC: false, todosL: false,
  ordC: { k: "votos", dir: -1 }, ordL: { k: "pct", dir: -1 } };
const AP_SUBE = new Set(["n", "lugar", "pos", "enLista"]);       // textos y puestos: primero de menor a mayor (A→Z, 1.º primero)
function ordenarAP(arr, o) {
  const v = (r) => r[o.k];
  return [...arr].sort((a, b) => {
    const x = v(a), y = v(b);
    const c = typeof x === "string" ? x.localeCompare(y, "es") : x == null ? (y == null ? 0 : 1) : y == null ? -1 : (x - y);
    return (typeof x === "string" || (x != null && y != null) ? c * o.dir : c) || b.votos - a.votos;
  });
}
function variantesPartido() {                                   // [{pj, votos}] de más a menos votos en todo el país
  const ts = tokensPartido(ap.q);
  if (!ts.length) return [];
  const tot = new Map(NAC.c == null ? NAC.v.map((v, pj) => [pj, v]) : []);
  return PART.map((x, pj) => ({ pj, t: llano(x[0] + " " + x[1]).replace(/&/g, " ") }))
    .filter((x) => ts.every((t) => x.t.split(/[^a-z0-9ñ]+/).includes(t)))
    .map((x) => ({ pj: x.pj, votos: tot.get(x.pj) || 0 })).sort((a, b) => b.votos - a.votos);
}
function filasPartido() {                                       // una fila por contienda (y lista) del partido dentro del alcance
  const pjs = new Set(variantesPartido().map((x) => x.pj).filter((pj) => !ap.fuera.has(pj))), filas = [];
  if (!pjs.size) return { pjs, filas };
  for (const x of contiendasEn()) {
    const u = D.ambito === "dep" ? UD[x.a] : UM[x.a];
    if (!u?.activo || u.c !== x.c) continue;
    const ops = opciones(u);
    x.o.forEach(([nom, pj], j) => {
      if (!pjs.has(pj)) return;
      const lugar = D.ambito === "dep" ? u.n : lugarDe(u), pos = ops.findIndex((o) => o.j === j) + 1;
      filas.push({ c: x.c, a: x.a, j, pj, n: nom, u, lugar, votos: u.v[j] || 0, pct: u.val ? ((u.v[j] || 0) / u.val) * 100 : null, pos, de: ops.length });
    });
  }
  return { pjs, filas };
}
function candidatosPartido(pjs) {                               // asamblea y concejo: candidatos de las listas del partido, con su n.º dentro de la lista
  if (!IDXCORP) return null;
  const enAlcance = (a) => (CARGO === "asamblea" ? !enDep() || a === estado.dep : enMun() ? a === estado.municipio : !enDep() || UM[a].d === estado.dep);
  const grupos = new Map();
  for (const [n, a, ci, opc, votos] of IDXCORP.f) {
    if (!enAlcance(a)) continue;
    const c = C_DE_AREA.get(a), pj = CONT[c].o[opc][1];
    if (!pjs.has(pj)) continue;
    const k = a * 1000 + opc; if (!grupos.has(k)) grupos.set(k, []);
    const u = CARGO === "asamblea" ? UD[a] : UM[a];
    grupos.get(k).push({ n, a, ci, pj, votos, pct: u.val ? (votos / u.val) * 100 : null, lugar: CARGO === "asamblea" ? UD[a].n : lugarDe(UM[a]) });
  }
  const out = [];
  for (const g of grupos.values()) { g.sort((x, y) => y.votos - x.votos); g.forEach((r, k) => out.push({ ...r, enLista: k + 1, deLista: g.length })); }
  return out.sort((x, y) => y.votos - x.votos);
}
function pintarPartido() {
  const caja = $("partido");
  if (!caja) return;
  const vars = variantesPartido(), { pjs, filas } = filasPartido(), A = alcance();
  const total = filas.reduce((s, f) => s + f.votos, 0), ganadas = filas.filter((f) => f.pos === 1).length;
  const nombreP = ap.q.trim() || "un partido";
  const variantes = vars.length > 1 ? `<details class="ap-var"><summary>Incluye ${vars.length - ap.fuera.size} de ${vars.length} nombres con «${esc(nombreP)}» (solo o en coalición) · cambiar</summary>
      ${vars.map((v) => `<label><input type="checkbox" data-pj="${v.pj}" ${ap.fuera.has(v.pj) ? "" : "checked"}> ${esc(PART[v.pj][1])}${v.votos ? ` <small>${fmt.format(v.votos)} votos en el país</small>` : ""}</label>`).join("")}</details>` : "";
  // Cuadro 1: sus primeros (candidatos) y cuadro 2: el partido en cada lugar. Las columnas se ordenan tocando su título, como la tabla de arriba.
  const cuantos = 15;
  const th = (o, k, t, izq) => `<th data-o="${k}" class="${izq ? "izq" : ""}" title="Ordenar por ${esc(t.toLowerCase())}" aria-sort="${o.k === k ? (o.dir > 0 ? "ascending" : "descending") : "none"}">${esc(t)}${o.k === k ? (o.dir > 0 ? " ▲" : " ▼") : ""}</th>`;
  const mas = (id, todos, n, que) => n > cuantos ? `<button type="button" class="boton-sec" id="${id}" style="margin-top:8px">${todos ? "Ver solo los primeros " + cuantos : `Ver los ${fmt.format(n)} ${que}`}</button>` : "";
  const nomL = (r) => `${esc(r.lugar)}${vars.length > 1 ? " · " + esc(PART[r.pj][1]) : ""}`;
  let c1;
  if (CORP) {
    const cs0 = candidatosPartido(pjs);
    if (cs0 == null) { cargarIndice(); c1 = `<p class="nota">Cargando los candidatos…</p>`; }
    else if (!cs0.length) c1 = `<p class="nota">No hay candidatos con voto preferente de este partido aquí (puede haber listas cerradas, sin voto por candidato).</p>`;
    else {
      const cs = ordenarAP(cs0, ap.ordC), ver = ap.todosC ? cs : cs.slice(0, cuantos), o = ap.ordC;
      c1 = `<div class="tabla-caja"><table class="datos" id="ap-c"><thead><tr><th class="izq">#</th>${th(o, "n", "Candidato", 1)}${th(o, "lugar", "Dónde", 1)}${th(o, "votos", "Votos")}${th(o, "pct", "%")}${th(o, "enLista", "En su lista")}</tr></thead><tbody>
        ${ver.map((r, k) => `<tr data-k="${k}"><td class="izq">${k + 1}</td><td class="izq">${esc(r.n)}</td><td class="izq"><small>${nomL(r)}</small></td><td>${fmt.format(r.votos)}</td><td>${pct(r.pct, 2)}</td><td>${r.enLista === 1 ? "🥇 1.º" : r.enLista + ".º"}<small>de ${r.deLista}</small></td></tr>`).join("")}</tbody></table></div>
        ${mas("ap-mas-c", ap.todosC, cs.length, "candidatos")}`;
      caja._cs = ver;
    }
  } else {
    const cs = ordenarAP(filas.filter((f) => f.n), ap.ordC), ver = ap.todosC ? cs : cs.slice(0, cuantos), o = ap.ordC;
    c1 = !cs.length ? `<p class="nota">Este partido no tuvo candidatos aquí.</p>` : `<div class="tabla-caja"><table class="datos" id="ap-c"><thead><tr><th class="izq">#</th>${th(o, "n", "Candidato", 1)}${th(o, "lugar", "Dónde", 1)}${th(o, "votos", "Votos")}${th(o, "pct", "%")}${th(o, "pos", "Quedó")}</tr></thead><tbody>
      ${ver.map((r, k) => `<tr data-k="${k}"><td class="izq">${k + 1}</td><td class="izq">${esc(r.n)}</td><td class="izq"><small>${nomL(r)}</small></td><td>${fmt.format(r.votos)}</td><td>${pct(r.pct)}</td><td>${r.pos === 1 ? "🏆 Ganó" : r.pos + ".º"}<small>de ${r.de}</small></td></tr>`).join("")}</tbody></table></div>
      ${mas("ap-mas-c", ap.todosC, cs.length, "candidatos")}`;
    caja._cs = ver;
  }
  const lug = ordenarAP(filas, ap.ordL), verL = ap.todosL ? lug : lug.slice(0, cuantos), oL = ap.ordL;
  const c2 = !filas.length ? `<p class="nota">No se presentó aquí.</p>` : `
    <div class="cifras"><div class="cifra"><small>Votos ${CORP ? "de sus listas" : "de sus candidatos"}</small><b>${fmt.format(total)}</b></div>
      <div class="cifra"><small>% de los válidos</small><b>${pct(A.val ? (total / A.val) * 100 : null)}</b></div>
      <div class="cifra"><small>${CORP ? "Lista más votada en" : "Ganó en"}</small><b>${ganadas} de ${filas.length}</b></div></div>
    <div class="tabla-caja"><table class="datos" id="ap-l"><thead><tr><th class="izq">#</th>${th(oL, "lugar", "Dónde", 1)}${th(oL, "votos", "Votos")}${th(oL, "pct", "%")}${th(oL, "pos", "Puesto")}</tr></thead><tbody>
      ${verL.map((f, k) => `<tr data-k="${k}"><td class="izq">${k + 1}</td><td class="izq">${esc(f.lugar)}${vars.length > 1 ? `<small>${esc(PART[f.pj][1])}</small>` : ""}</td><td>${fmt.format(f.votos)}</td><td>${pct(f.pct)}</td><td>${f.pos === 1 ? "🏆 1.º" : f.pos + ".º"}<small>de ${f.de}</small></td></tr>`).join("")}</tbody></table></div>
    ${mas("ap-mas-l", ap.todosL, lug.length, "lugares")}`;
  caja._ls = verL;
  const enfocado = document.activeElement?.id === "ap-q", posCursor = enfocado ? $("ap-q").selectionStart : 0;
  caja.innerHTML = `<div class="cab-tabla"><div><h2>🔎 Análisis de un partido · ${esc(nombreAlcance())}</h2>
      <p class="nota" style="margin:0">Escribe el nombre del partido. Ordena tocando el título de cada columna (votos, %, puesto…). Toca una fila para verla en el mapa.</p></div>
      <div class="derecha"><input type="search" id="ap-q" list="ap-lista" value="${esc(ap.q)}" placeholder="Ej.: Dignidad & Compromiso" aria-label="Partido" style="min-width:240px"></div></div>
    <datalist id="ap-lista">${[...new Set(PART.map((x) => x[1]))].sort((a, b) => a.localeCompare(b, "es")).slice(0, 2000).map((n) => `<option value="${esc(n)}">`).join("")}</datalist>
    ${variantes}
    ${!tokensPartido(ap.q).length ? `<p class="nota">Escribe el nombre de un partido para verlo.</p>` : !vars.length ? `<p class="nota">No encontré un partido con «${esc(ap.q)}».</p>` : `
    <div class="ap-grid">
      <div><h3 class="h3">🥇 Sus primeros: ${CORP ? "sus candidatos por voto preferente" : "sus candidatos"}</h3>${c1}</div>
      <div><h3 class="h3">📊 ${esc(nombreP)} en cada ${D.ambito === "dep" ? "departamento" : "municipio"} donde se presentó</h3>${c2}</div>
    </div>`}`;
  const q = $("ap-q");
  let t = null;
  q.oninput = () => { clearTimeout(t); t = setTimeout(() => { ap.q = q.value; ap.fuera.clear(); ap.todosC = ap.todosL = false; pintarPartido(); escribirHash(); }, 350); };
  if (enfocado) { q.focus(); q.setSelectionRange(posCursor, posCursor); }
  caja.querySelectorAll(".ap-var input").forEach((i) => (i.onchange = () => { const pj = +i.dataset.pj; i.checked ? ap.fuera.delete(pj) : ap.fuera.add(pj); pintarPartido(); caja.querySelector(".ap-var").open = true; }));
  caja.querySelectorAll("th[data-o]").forEach((h) => (h.onclick = () => {
    const o = h.closest("table").id === "ap-c" ? ap.ordC : ap.ordL, k = h.dataset.o;
    if (o.k === k) o.dir = -o.dir; else { o.k = k; o.dir = AP_SUBE.has(k) ? 1 : -1; }
    pintarPartido();
  }));
  const mc = $("ap-mas-c"); if (mc) mc.onclick = () => { ap.todosC = !ap.todosC; pintarPartido(); };
  const ml = $("ap-mas-l"); if (ml) ml.onclick = () => { ap.todosL = !ap.todosL; pintarPartido(); };
  caja.querySelectorAll("#ap-c tbody tr").forEach((tr) => (tr.onclick = () => {
    const r = caja._cs[+tr.dataset.k];
    if (CORP) verCandidato({ area: r.a, n: r.n, pj: r.pj, ci: null, k: r.ci }); else elegirCand(r);
  }));
  caja.querySelectorAll("#ap-l tbody tr").forEach((tr) => (tr.onclick = () => verLugarPartido(caja._ls[+tr.dataset.k])));
}
function verLugarPartido(f) {
  estado._elegida = true;
  if (D.ambito === "dep") entrarDep(f.a, false); else entrarMunicipio(f.a, false);
  estado.puesto = null; estado.fichaU = null;
  estado.metrica = CORP ? "par:" + f.pj : "op:" + f.j;
  if (!metricas().some((x) => x[0] === estado.metrica)) estado.metrica = "ganador";
  if (!enMun()) { ponerNivel("puesto", true); estado.tabla = "puesto"; }
  ordenarPorOpcion(); todo(true);
  $("mapa-caja").scrollIntoView({ behavior: "smooth", block: "start" });
}
if (AP) {
  const sec = document.createElement("section");
  sec.className = "tarjeta ancho"; sec.id = "partido"; sec.setAttribute("aria-label", "Análisis de un partido");
  document.querySelector("main").append(sec);
  if (CORP) new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { cargarIndice(); o.disconnect(); } }, { rootMargin: "400px" }).observe(sec);
}

function todo(mover) {
  colores();
  llenarMunicipios(); llenarMetricas(); llenarNivel();
  $("f-unidad-caja").hidden = $("f-ceros-caja").hidden = !esOpcion(estado.metrica);
  $("f-ceros-caja").querySelector("span").textContent = `Ocultar ${({ puesto: "puestos", mun: "municipios", dep: "departamentos" })[nivelVisto()]} sin votos`;
  $("f-unidad").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === estado.unidad)));
  $("f-ceros").checked = estado.ocultarCeros;
  estado._esc = escala(unidadesMapa());
  pintarLeyenda(); pintarResumen(); pintarPuesto(); pintarCands(); pintarFicha(); tabla(); escribirHash(); avisoMapa(); pintarCandElegido(); if (AP) pintarPartido();
  if (capaP) { capaP.pedir(); capaMun.setStyle(estiloMun); capaDep.setStyle(estiloDep); }
  if (mover) encuadrar();
  PC?.actualizar();
}
MOVIL.addEventListener("change", () => todo(false));
const nP = UM.filter((u) => u.activo && u.d !== EXT?.i).reduce((s, u) => s + u.ps.length, 0);
$("sub").textContent = `${fmt.format(nP)} puestos${EXT?.activo ? ` en Colombia + ${fmt.format(EXT.ms.reduce((s, m) => s + m.ps.length, 0))} en el exterior` : ""} · ${fmt.format(NAC.mesas)} mesas · ${fmt.format(NAC.hab)} habilitados · ${fmt.format(NAC.vot)} votantes (${pct((NAC.vot / NAC.hab) * 100)})`;
if (enDep()) cargarCand(estado.dep);
ajustarMetrica();
{ const o = new URLSearchParams(location.hash.slice(1)).get("o");          // enlace compartido de un candidato
  if (o != null && metricas().some((x) => x[0] === "op:" + o)) { estado.metrica = "op:" + o; estado._elegida = true; ordenarPorOpcion(); }
  const k = new URLSearchParams(location.hash.slice(1)).get("k");
  if (CORP && k != null && areaCand() != null) { estado._pend = { area: areaCand(), ci: +k }; resolverPendiente(); } }
todo(false);
iniciarMapa();

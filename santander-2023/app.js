/* Elecciones territoriales 2023 · Santander — motor común de las 4 páginas.
   <body data-cargo="gobernacion|asamblea|alcaldia|concejo">. Datos: ../base.json (municipios + puestos ubicados) y ../<cargo>.json.
   Gobernación y Asamblea: una sola contienda departamental. Alcaldía y Concejo: una contienda por municipio
   (en todo Santander y por provincia se agrupan por partido). */
const CLAVE_URL = "https://ubaxnpleinqeenvkrutk.supabase.co/functions/v1/mapa-config";
const CARGO = document.body.dataset.cargo;
const DEP = CARGO === "gobernacion" || CARGO === "asamblea";      // candidatos o listas iguales en todo el departamento
const CORP = CARGO === "asamblea" || CARGO === "concejo";          // corporaciones: listas de partido + voto preferente
const SLOT = ["#257de0", "#f47230", "#00b894", "#f2a600"], GRIS = "#8c8c8c", CBLANCO = "#cfcfcf", VIOLETA = "#6a4ce2", SIN = "#e9e9e9", BLANCO0 = "#ffffff";
const $ = (id) => document.getElementById(id);
import { pantallaCompleta } from "/comun/completa.js";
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
const cortoN = (o) => { if (!o.sub) return o.n; const w = o.n.split(" "); return w.length >= 4 ? w[0] + " " + w[w.length - 2] : w.length === 3 ? w[0] + " " + w[1] : o.n; };
const NOMBRE = { gobernacion: "Gobernación", asamblea: "Asamblea", alcaldia: "Alcaldía", concejo: "Concejo" }[CARGO];

const [base, D] = await Promise.all([fetch("../base.json").then((r) => r.json()), fetch(`../${CARGO}.json`).then((r) => r.json())]);
const PART = D.partidos;                                            // [nombre completo, nombre corto], ordenados por votos
const CAMPOS = ["hab", "mesas", "vot", "val", "bl", "nul", "nm"];
const P = base.puestos.map((p, i) => { const e = D.est[i]; return { ...p, i, tipo: "puesto", vot: e[0], val: e[1], bl: e[2], nul: e[3], nm: e[4], v: e.slice(5), c: DEP ? 0 : p.m }; });
const UM = base.municipios.map((m, i) => ({ ...m, i, tipo: "mun", ps: [] }));
P.forEach((p) => UM[p.m].ps.push(p));
function sumar(lista, porPartido) {
  const c = DEP ? 0 : porPartido ? null : lista[0]?.c ?? null;
  const u = { hab: 0, mesas: 0, vot: 0, val: 0, bl: 0, nul: 0, nm: 0, np: lista.length, c };
  u.v = new Array(c == null ? PART.length : D.contiendas[c].length).fill(0);
  for (const p of lista) {
    for (const k of CAMPOS) u[k] += p[k];
    if (c == null) p.v.forEach((x, j) => (u.v[D.contiendas[p.c][j][1]] += x)); else p.v.forEach((x, j) => (u.v[j] += x));
  }
  return u;
}
UM.forEach((u) => Object.assign(u, sumar(u.ps, false)));
const TOTAL = sumar(P, !DEP);
const PROVS = [...new Set(UM.map((m) => m.prov))].sort((a, b) => a.localeCompare(b, "es"));

/* Opciones (candidatos o listas) de una unidad, de más a menos votos */
function opciones(u) {
  if (u._ops) return u._ops;
  const ops = u.c == null
    ? u.v.map((x, pj) => ({ j: pj, pj, n: PART[pj][1], full: PART[pj][0], sub: "", votos: x })).filter((o) => o.votos > 0)
    : D.contiendas[u.c].map(([nom, pj], j) => ({ j, pj, n: nom || PART[pj][1], full: PART[pj][0], sub: nom ? PART[pj][1] : "", votos: u.v[j] }));
  ops.sort((a, b) => b.votos - a.votos || a.j - b.j);
  return (u._ops = ops);
}

/* ───────── Colores: solo 4 con color propio (el resto gris), siempre el mismo para la misma opción ───────── */
const PCOL = new Map();          // partido → color (concejo y alcaldía en todo Santander)
const GANA_ALC = new Map();      // alcaldía: partido → alcaldías ganadas
if (CARGO === "alcaldia") {
  UM.forEach((u) => { const o = opciones(u)[0]; GANA_ALC.set(o.pj, (GANA_ALC.get(o.pj) || 0) + 1); });
  [...GANA_ALC].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || TOTAL.v[b[0]] - TOTAL.v[a[0]]).slice(0, 4).forEach(([pj], k) => PCOL.set(pj, SLOT[k]));
} else if (CARGO === "concejo") for (let k = 0; k < 4; k++) PCOL.set(k, SLOT[k]);
const local = () => estado.municipio != null;
function colorDe(o, u) {
  if (DEP) return SLOT[o.j] || GRIS;
  if (CARGO === "concejo" || u?.c == null || !local()) return PCOL.get(o.pj) || GRIS;
  return SLOT[o.j] || GRIS;                                      // alcaldía dentro de un municipio: sus candidatos
}

/* ───────── Estado ───────── */
const estado = { provincia: "", municipio: null, puesto: null, fichaMun: null, metrica: CARGO === "alcaldia" ? "margen" : "ganador", cand: null,
  nivel: "mun", tabla: "mun", orden: { k: "vot", dir: -1 }, candTodos: false, candBusca: "", unidad: "pct", ocultarCeros: false };
{
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.has("p") && P[+h.get("p")]) { estado.puesto = +h.get("p"); estado.municipio = P[estado.puesto].m; }
  else if (h.has("m") && UM[+h.get("m")]) estado.municipio = +h.get("m");
}

/* Votos por candidato (asamblea y concejo): por municipio ya vienen; por puesto se cargan aparte */
const aMapa = (arr) => { const m = new Map(); for (let k = 0; k < arr.length; k += 2) m.set(arr[k], arr[k + 1]); return m; };
const CM = CARGO === "asamblea" ? D.candMun.map(aMapa) : null;
let CAND = null;
const cargaCand = CORP ? fetch(`../${CARGO}-cand.json`).then((r) => r.json()).then((x) => { x.est = x.est.map(aMapa); CAND = x; _idxC = null; todo(false); if (document.activeElement?.id === "bc-q") pintarBusquedaCand(); }) : null;
function infoCand(mi, ci) {                                       // → {n, pj}
  const [n, opc] = CARGO === "asamblea" ? D.cands[ci] : CAND.mun[mi][ci];
  return { n, pj: D.contiendas[CARGO === "asamblea" ? 0 : mi][opc][1], opc };
}
function votosCand(u, ci) {
  if (ci == null) return null;
  if (u.tipo === "mun" && CM) return CM[u.i].get(ci) || 0;
  if (!CAND) return null;
  if (u.tipo === "puesto") return CAND.est[u.i].get(ci) || 0;
  return u.ps.reduce((s, p) => s + (CAND.est[p.i].get(ci) || 0), 0);
}
function candidatos(lista, esPuesto) {                            // lista de puestos → [{n, pj, votos, mi}]
  const acc = new Map();
  if (CM && !esPuesto) {
    const ms = new Set(lista.map((p) => p.m));
    for (const mi of ms) for (const [ci, v] of CM[mi]) acc.set(ci, (acc.get(ci) || 0) + v);
    return [...acc].map(([ci, v]) => ({ ...infoCand(0, ci), votos: v, ci })).sort((a, b) => b.votos - a.votos);
  }
  if (!CAND) return null;
  for (const p of lista) for (const [ci, v] of CAND.est[p.i]) { const k = DEP ? ci : p.m * 1e5 + ci; acc.set(k, (acc.get(k) || 0) + v); }
  return [...acc].map(([k, v]) => { const mi = DEP ? 0 : Math.floor(k / 1e5), ci = DEP ? k : k % 1e5; return { ...infoCand(mi, ci), votos: v, ci, mi }; })
    .sort((a, b) => b.votos - a.votos);
}

/* ───────── Métricas para colorear ───────── */
function metricas() {
  const L = [], um = local() ? UM[estado.municipio] : null;
  if (CARGO === "gobernacion") { L.push(["ganador", "Quién ganó"]); opciones(TOTAL).forEach((o) => L.push(["op:" + o.j, "% " + o.n])); L.push(["margen", "Ventaja del ganador sobre el 2.º"]); }
  if (CARGO === "asamblea") { L.push(["ganador", "Lista más votada"]); opciones(TOTAL).forEach((o) => L.push(["op:" + o.j, "% " + o.n])); L.push(["cand", "% de un candidato…"]); }
  if (CARGO === "alcaldia") {
    L.push(["ganador", um ? "Quién ganó" : "Partido del ganador"], ["fuerza", "% del ganador"], ["margen", "Ventaja del ganador sobre el 2.º"]);
    if (um) opciones(um).forEach((o) => L.push(["op:" + o.j, "% " + o.n]));
  }
  if (CARGO === "concejo") {
    L.push(["ganador", "Lista más votada"]);
    if (um) { opciones(um).forEach((o) => L.push(["op:" + o.j, "% " + o.n])); L.push(["cand", "% de un candidato…"]); }
    else opciones(TOTAL).slice(0, 15).forEach((o) => L.push(["par:" + o.pj, "% " + o.n]));
  }
  L.push(["particip", "Participación"], ["blanco", "Voto en blanco"], ["nulos", "Votos nulos"], ["nomarc", "Tarjetas no marcadas"]);
  return L;
}
function valor(u, m) {
  if (m === "particip") return u.hab ? (u.vot / u.hab) * 100 : null;
  if (m === "blanco") return u.val ? (u.bl / u.val) * 100 : null;
  if (m === "nulos") return u.vot ? (u.nul / u.vot) * 100 : null;
  if (m === "nomarc") return u.vot ? (u.nm / u.vot) * 100 : null;
  if (!u.val) return null;
  const ops = opciones(u);
  if (m === "fuerza") return (ops[0].votos / u.val) * 100;
  if (m === "margen") return ((ops[0].votos - (ops[1]?.votos || 0)) / u.val) * 100;
  if (m.startsWith("op:")) return (u.v[+m.slice(3)] / u.val) * 100;
  if (m.startsWith("par:") || m === "cand") { const v = votosDe(u, m); return v == null ? null : (v / u.val) * 100; }
  return null;
}
/* Votos (no %) de la opción que se está mirando: candidato, lista o partido */
const esOpcion = (m) => m.startsWith("op:") || m.startsWith("par:") || m === "cand";
function votosDe(u, m) {
  if (m.startsWith("op:")) return u.v[+m.slice(3)];
  if (m.startsWith("par:")) { const pj = +m.slice(4); if (u.c == null) return u.v[pj]; const j = D.contiendas[u.c].findIndex((o) => o[1] === pj); return j < 0 ? null : u.v[j]; }
  if (m === "cand") return votosCand(u, estado.cand);
  return null;
}
const enVotos = () => estado.unidad === "votos" && esOpcion(estado.metrica);
const medida = (u) => (enVotos() ? votosDe(u, estado.metrica) : valor(u, estado.metrica));
const esCero = (u) => esOpcion(estado.metrica) && votosDe(u, estado.metrica) === 0;
const oculto = (u) => estado.ocultarCeros && esCero(u);
function nombreOpcion() { return estado.metrica === "cand" ? candNombre() : etiqueta().replace(/^% /, ""); }
function tituloMetrica() { return esOpcion(estado.metrica) ? (enVotos() ? "Votos de " : "% de ") + nombreOpcion() : etiqueta(); }
const etiqueta = () => metricas().find((x) => x[0] === estado.metrica)?.[1] || "";
function escala(unidades) {
  const m = estado.metrica;
  if (m === "ganador") return null;
  const op = esOpcion(m), votos = enVotos();
  const ceros = op ? unidades.filter((u) => votosDe(u, m) === 0).length : 0, nulos = unidades.some((u) => medida(u) == null);
  const vals = unidades.filter((u) => !(op && votosDe(u, m) === 0)).map(medida).filter((v) => v != null && isFinite(v));
  let hue = VIOLETA;
  if (m.startsWith("op:")) { const o = opciones(local() ? UM[estado.municipio] : TOTAL).find((x) => x.j === +m.slice(3)); if (o && colorDe(o, local() ? UM[estado.municipio] : TOTAL) !== GRIS) hue = colorDe(o, local() ? UM[estado.municipio] : TOTAL); }
  if (m.startsWith("par:")) hue = PCOL.get(+m.slice(4)) || VIOLETA;
  if (m === "cand" && estado.cand != null) { try { const pj = infoCand(estado.municipio ?? 0, estado.cand).pj; hue = CARGO === "asamblea" ? (SLOT[D.contiendas[0].findIndex((o) => o[1] === pj)] || VIOLETA) : PCOL.get(pj) || VIOLETA; } catch { /* sin datos aún */ } }
  const R5 = rampa(hue), cero = (u) => op && votosDe(u, m) === 0;
  if (!vals.length) return { R: [], lo: 0, hi: 0, cortes: [], d: 0, votos, ceros, nulos, hue, de: (u) => (cero(u) ? BLANCO0 : SIN) };
  let mn = Infinity, mx = -Infinity, umx = null;
  for (const u of unidades) { if (cero(u)) continue; const v = medida(u); if (v == null || !isFinite(v)) continue; if (v < mn) mn = v; if (v > mx) { mx = v; umx = u; } }
  // cortes por cuantiles redondeados para todo; el último rango queda abierto («X o más») y la leyenda dice dónde está el máximo
  const o = [...vals].sort((a, b) => a - b), q = (x) => o[Math.min(o.length - 1, Math.floor(x * o.length))];
  const red = votos ? (x) => { if (x < 10) return Math.max(1, Math.round(x)); const e = 10 ** Math.floor(Math.log10(x)); return (Math.round((x / e) * 2) / 2) * e; }
    : (x) => (x < 1 ? Math.max(0.1, Math.round(x * 10) / 10) : x < 10 ? Math.round(x * 2) / 2 : Math.round(x));
  const cortes = [...new Set([0.2, 0.4, 0.6, 0.8].map((x) => red(q(x))))].filter((c) => c > mn && c <= mx);
  const lo = votos ? mn : Math.floor(mn * 10) / 10, hi = votos ? mx : Math.ceil(mx * 10) / 10, d = votos ? 0 : 1;
  const n = cortes.length + 1, R = Array.from({ length: n }, (_, i) => R5[n === 1 ? 2 : Math.round((i * 4) / (n - 1))]);
  const de = (u) => { if (cero(u)) return BLANCO0; const v = medida(u); return v == null ? SIN : R[cortes.filter((c) => v >= c - 1e-9).length]; };
  return { R, lo, hi, cortes, d, votos, ceros, nulos, hue, de, abierto: cortes.length > 0, max: umx && { u: umx, v: mx } };
}
function filasEscala(e) {                                       // [{c, t}] para la leyenda
  if (e.votos) {
    const n = e.R.length;
    return e.R.map((c, i) => { const a = i ? e.cortes[i - 1] : e.lo, b = i === n - 1 ? e.hi : e.cortes[i] - 1;
      return { c, t: i === n - 1 && e.abierto ? `${fmt.format(a)} votos o más` : b > a ? `${fmt.format(a)} – ${fmt.format(b)} votos` : `${fmt.format(a)} voto${a === 1 ? "" : "s"}` }; });
  }
  const lim = [e.lo, ...e.cortes, e.hi], n = e.R.length, p = (v) => pct(v, Number.isInteger(v) ? 0 : e.d);
  return e.R.map((c, i) => ({ c, t: i === n - 1 && e.abierto ? `${p(lim[i])} o más` : `${p(lim[i])} – ${p(lim[i + 1])}` }));
}
function colorUnidad(u) {
  if (estado._esc) return estado._esc.de(u);
  const o = opciones(u)[0];
  return o && u.val ? colorDe(o, u) : SIN;
}

/* ───────── Qué se ve ───────── */
const enProv = (u) => !estado.provincia || u.prov === estado.provincia;
const munVisibles = () => UM.filter(enProv);
function puestosVisibles() {
  if (local()) return UM[estado.municipio].ps;
  return P.filter((p) => enProv(UM[p.m]));
}
const verPuestos = () => local() || estado.nivel === "puesto";
const unidadesMapa = () => (verPuestos() ? puestosVisibles() : munVisibles());

/* ───────── Leyenda ───────── */
function itemsGanador() {
  const u = local() ? UM[estado.municipio] : TOTAL;
  if (DEP || (CARGO === "alcaldia" && local())) {
    const ops = opciones(u), top = ops.slice(0, 4).map((o) => ({ n: MOVIL.matches ? cortoN(o) : o.n, c: colorDe(o, u) }));
    return ops.length > 4 ? [...top, { n: CARGO === "asamblea" ? "Otros partidos" : "Otros candidatos", c: GRIS }] : top;
  }
  const top = [...PCOL].map(([pj, c]) => ({ n: PART[pj][1], c }));
  return [...top, { n: CARGO === "alcaldia" ? "Otros partidos, coaliciones y movimientos" : "Otros partidos", c: GRIS }];
}
function pintarLeyenda() {
  const L = $("leyenda"), e = estado._esc, pts = verPuestos(); L.hidden = false;
  const titulo = e ? tituloMetrica() : (CORP ? "Lista más votada en cada " : CARGO === "alcaldia" && !local() ? "Partido del ganador en cada " : "Ganador en cada ") + (pts ? "puesto" : "municipio");
  const que = pts ? "puestos" : "municipios", blanco = `background:#fff;border:1px solid #8c8c8c`;
  const queN = e?.ceros === 1 ? que.slice(0, -1) : que;
  const ceros = e && e.ceros ? (estado.ocultarCeros ? `Ocultos: ${fmt.format(e.ceros)} ${queN} sin votos` : `Sin ningún voto (${fmt.format(e.ceros)} ${queN})`) : "";
  const cargando = esOpcion(estado.metrica) && estado.metrica === "cand" && !CAND && pts;
  const mx = e?.max && !cargando && (e.max.u.tipo !== "puesto" || estado.puesto !== e.max.u.i) ? e.max : null, um = mx?.u;
  const dondeMax = !mx ? "" : um.tipo === "puesto" ? `${um.n} (${UM[um.m].n})` : um.n;
  const valMax = !mx ? "" : e.votos ? `${fmt.format(mx.v)} votos` : pct(mx.v, 1);
  const lineaMax = (corta) => !mx ? "" : `<button type="button" class="ley-max" id="ley-max" title="Ir a ${esc(dondeMax)}">${corta ? "Máx." : "Máximo:"} <b>${valMax}</b> en ${esc(dondeMax)}${!e.votos && esOpcion(estado.metrica) && !corta && um.val ? ` <small>· ${fmt.format(um.val)} votos válidos</small>` : ""} ›</button>`;
  const irMax = () => { const b = $("ley-max"); if (b) b.onclick = () => (um.tipo === "puesto" ? elegir(um.i, true) : entrarMunicipio(um.i, true, true)); };
  if (MOVIL.matches) {
    const hueco = pts ? `<span><i class="hueco"></i>aprox.</span>` : "";
    if (!e) { L.innerHTML = `<div class="ley-linea">${itemsGanador().map((x) => `<span><i style="background:${x.c}"></i>${esc(x.n)}</span>`).join("")}${hueco}</div>`; return; }
    // cada color con su rango debajo (antes: una sola barra «mínimo … máximo»)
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
    + (e.nulos && !cargando ? `<div class="ley-fila"><i class="${forma}" style="background:${SIN};border:1px solid #ccc"></i>No se presentó aquí</div>` : "") + lineaMax(false) + pie;
  irMax();
}
function candNombre() { try { return infoCand(estado.municipio ?? 0, estado.cand).n; } catch { return "candidato"; } }

/* ───────── Barras de resultados ───────── */
function barra(n, sub, c, v, max, metrica, texto, votos) {
  const tag = metrica ? "button" : "div";
  return `<${tag} class="barra"${metrica ? ` type="button" data-metrica="${metrica}" title="Ver en el mapa"` : ""}><span class="nom"><span class="punto" style="background:${c}"></span><span>${esc(n)}${sub ? `<small>${esc(sub)}</small>` : ""}</span></span><div class="riel"><div class="relleno" style="width:${max ? (v / max) * 100 : 0}%;background:${c}"></div></div><span class="val">${texto ?? pct(v)}${votos != null ? `<small>${fmt.format(votos)}</small>` : ""}</span></${tag}>`;
}
function barrasDe(u, cuantas = 8) {
  const ops = opciones(u), top = ops.slice(0, cuantas), resto = ops.slice(cuantas), val = u.val || 1;
  const filas = top.map((o) => ({ n: o.n, sub: o.sub, c: colorDe(o, u), v: (o.votos / val) * 100, m: metricaDe(o, u), x: o.votos }));
  if (resto.length) { const x = resto.reduce((s, o) => s + o.votos, 0); filas.push({ n: `Otros (${resto.length})`, sub: "", c: GRIS, v: (x / val) * 100, x }); }
  filas.push({ n: "Voto en blanco", sub: "", c: CBLANCO, v: (u.bl / val) * 100, m: "blanco", x: u.bl });
  const max = Math.max(...filas.map((f) => f.v));
  return filas.map((f) => barra(f.n, f.sub, f.c, f.v, max, f.m, null, f.x)).join("");
}
function metricaDe(o, u) {
  const ids = new Set(metricas().map((x) => x[0]));
  if (u.c == null) return ids.has("par:" + o.pj) ? "par:" + o.pj : null;
  return ids.has("op:" + o.j) ? "op:" + o.j : null;
}
function alcaldiasGanadas(muns) {
  const g = new Map(); muns.forEach((u) => { const o = opciones(u)[0]; g.set(o.pj, (g.get(o.pj) || 0) + 1); });
  const con = [...g].filter(([pj]) => PCOL.has(pj)).sort((a, b) => b[1] - a[1]), resto = [...g].filter(([pj]) => !PCOL.has(pj));
  const filas = con.map(([pj, n]) => ({ n: PART[pj][1], c: PCOL.get(pj), v: n }));
  if (resto.length) filas.push({ n: "Otros partidos, coaliciones y movimientos", sub: `${resto.length} distintos`, c: GRIS, v: resto.reduce((s, x) => s + x[1], 0) });
  const max = Math.max(...filas.map((f) => f.v));
  return filas.map((f) => barra(f.n, f.sub, f.c, f.v, max, null, `${f.v}`)).join("");
}

/* ───────── Recuadro «votos de la opción elegida» (para que cada candidato vea sus votos) ───────── */
function foco(lista, u) {
  const m = estado.metrica;
  if (!esOpcion(m)) return "";
  const nom = esc(nombreOpcion());
  let v, xs = null;
  if (m === "cand" && CM && lista.length > 1) { v = 0; new Set(lista.map((p) => p.m)).forEach((mi) => (v += CM[mi].get(estado.cand) || 0)); }
  else { xs = lista.map((p) => votosDe(p, m)); v = xs.every((x) => x == null) ? null : xs.reduce((s, x) => s + (x || 0), 0); }
  if (v == null) return m === "cand" && !CAND ? `<div class="foco">Cargando los votos de ${nom}…</div>` : `<div class="foco"><b>${nom}</b> no se presentó aquí.</div>`;
  if (lista.length > 1 && !xs && CAND) xs = lista.map((p) => votosDe(p, m));
  let extra = "";
  if (lista.length > 1 && xs) {
    const pres = xs.filter((x) => x != null), con = pres.filter((x) => x > 0).length;
    extra = con === pres.length ? `<small>Obtuvo votos en los ${fmt.format(con)} puestos${pres.length < xs.length ? " donde se presentó" : ""}.</small>`
      : `<small>Obtuvo votos en <b>${fmt.format(con)}</b> de ${fmt.format(pres.length)} puestos${pres.length < xs.length ? " donde se presentó" : ""}; en <b>${fmt.format(pres.length - con)}</b> no sacó ningún voto.</small>`;
  }
  return `<div class="foco"><span class="punto" style="background:${estado._esc?.hue || GRIS}"></span><b>${nom}</b>: <b>${fmt.format(v)} votos</b> · ${pct((v / (u.val || 1)) * 100)} de los válidos${extra}</div>`;
}

/* ───────── Resumen (municipio, provincia o todo Santander) ───────── */
function pintarResumen() {
  const um = local() ? UM[estado.municipio] : null;
  const muns = um ? [um] : munVisibles(), ps = um ? um.ps : puestosVisibles();
  const u = um || sumar(ps, !DEP);
  const titulo = um ? um.n : estado.provincia ? `Provincia ${estado.provincia}` : "Todo Santander";
  const ops = opciones(u), g = ops[0];
  let linea;
  if (um || DEP) linea = `${CORP ? "Lista más votada" : "Ganó"}: <b>${esc(g.n)}</b>${g.sub ? ` (${esc(g.sub)})` : ""} con ${pct((g.votos / u.val) * 100)} · ventaja de ${pct(((g.votos - (ops[1]?.votos || 0)) / u.val) * 100)} sobre ${esc(ops[1]?.n || "nadie")}`;
  else if (CARGO === "alcaldia") linea = `${muns.length} alcaldías en disputa · ${fmt.format(muns.reduce((s, m) => s + D.contiendas[m.i].length, 0))} candidatos`;
  else linea = `${muns.length} concejos · ${fmt.format(new Set(muns.flatMap((m) => D.contiendas[m.i].map((o) => o[1]))).size)} partidos y movimientos con lista`;
  const porPartido = !DEP && !um;
  $("resumen").innerHTML = `${um || estado.provincia ? `<button class="volver" id="volver">← ${um && estado.provincia ? `Volver a la provincia ${esc(estado.provincia)}` : "Volver a todo Santander"}</button>` : ""}
    <h2>${esc(titulo)}</h2>
    <p class="nota">${linea}</p>
    ${foco(ps, u)}
    <div class="cifras">
      <div class="cifra"><small>Votantes</small><b>${fmt.format(u.vot)}</b></div>
      <div class="cifra"><small>Participación</small><b>${pct((u.vot / u.hab) * 100)}</b></div>
      <div class="cifra"><small>Puestos · mesas</small><b>${fmt.format(ps.length)} · ${fmt.format(u.mesas)}</b></div>
    </div>
    ${CARGO === "alcaldia" && porPartido ? `<h3 style="font-size:14px;margin:0 0 4px">Alcaldías ganadas por partido</h3>${alcaldiasGanadas(muns)}
      <p class="nota" style="margin:10px 0 0">La mayoría de alcaldes ganó con coaliciones o movimientos con nombre propio, no con la etiqueta de un partido nacional. Elige un municipio para ver a sus candidatos.</p>`
      : `<h3 style="font-size:14px;margin:0 0 4px">${porPartido ? "Votos por partido (suma de todos los concejos)" : CORP ? "Votos por lista (% de los votos válidos)" : "% de los votos válidos"}</h3>${barrasDe(u, porPartido ? 10 : 9)}`}
    <p class="nota" style="margin:8px 0 0">Votos válidos: ${fmt.format(u.val)} (incluye el voto en blanco). Nulos: ${pct((u.nul / u.vot) * 100)} y tarjetas no marcadas: ${pct((u.nm / u.vot) * 100)} de los votantes.${CARGO !== "alcaldia" || !porPartido ? " Toca una barra para verla en el mapa." : ""}</p>
    ${um ? "" : `<p style="margin:12px 0 0"><button class="boton" id="ir-puestos">${estado.nivel === "puesto" ? "Ver el mapa por municipio" : "Ver todos los puestos en el mapa"}</button></p>`}`;
  const v = $("volver");
  if (v) v.onclick = () => (um ? salirMunicipio() : (estado.provincia = "", $("f-provincia").value = "", llenarMunicipios(), todo(true)));
  const ir = $("ir-puestos");
  if (ir) ir.onclick = () => { ponerNivel(estado.nivel === "puesto" ? "mun" : "puesto"); $("mapa-caja").scrollIntoView({ behavior: "smooth", block: "start" }); };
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
  if (!CORP) { caja.hidden = true; return; }
  caja.hidden = false;
  const p = estado.puesto != null ? P[estado.puesto] : null, um = local() ? UM[estado.municipio] : null;
  const lista = p ? [p] : um ? um.ps : puestosVisibles();
  const donde = p ? p.n : um ? um.n : estado.provincia ? `Provincia ${estado.provincia}` : "todo Santander";
  const cs = candidatos(lista, !!p);
  let cuerpo;
  if (!cs) cuerpo = `<p class="nota">Cargando candidatos…</p>`;
  else {
    const q = llano(estado.candBusca.trim());
    const filtr = q ? cs.filter((c) => llano(c.n + " " + PART[c.pj][1]).includes(q)) : cs;
    const ver = estado.candTodos || q ? filtr.slice(0, 400) : filtr.slice(0, 10);
    const conMun = !DEP && !um && !p;
    cuerpo = `<table class="cands"><tbody>${ver.map((c) => `<tr data-ci="${c.ci}" data-mi="${c.mi ?? ""}" title="Ver sus votos en el mapa" class="${estado.metrica === "cand" && estado.cand === c.ci && (DEP || c.mi === estado.municipio) ? "sel" : ""}"><td>${cs.indexOf(c) + 1}</td><td><span class="punto" style="background:${(CARGO === "asamblea" ? SLOT[D.contiendas[0].findIndex((o) => o[1] === c.pj)] : PCOL.get(c.pj)) || GRIS}"></span>${esc(c.n)}<small>${esc(PART[c.pj][1])}${conMun ? " · " + esc(UM[c.mi].n) : ""}</small></td><td>${fmt.format(c.votos)}</td></tr>`).join("")}</tbody></table>
      ${!ver.length ? `<p class="nota">Ningún candidato coincide.</p>` : ""}
      ${!q && filtr.length > 10 ? `<button class="mas" id="cands-mas">${estado.candTodos ? "Ver solo los 10 primeros" : `Ver los ${fmt.format(Math.min(filtr.length, 400))} candidatos`}</button>` : ""}`;
  }
  caja.innerHTML = `<div class="cab-tabla" style="margin-bottom:4px"><h2 style="margin:0">Candidatos más votados · ${esc(donde)}</h2></div>
    <p class="nota">Votos preferentes de cada candidato${CARGO === "concejo" && !um && !p ? " en el concejo de su municipio" : ""}. Las listas también reciben votos «solo por el partido».</p>
    <input type="search" id="cands-q" placeholder="Buscar candidato o partido…" aria-label="Buscar candidato" value="${esc(estado.candBusca)}" style="width:100%;margin-bottom:6px">
    ${cuerpo}`;
  const qi = $("cands-q"); qi.oninput = () => { estado.candBusca = qi.value; const pos = qi.selectionStart; pintarCands(); const n = $("cands-q"); n.focus(); n.setSelectionRange(pos, pos); };
  const mas = $("cands-mas"); if (mas) mas.onclick = () => { estado.candTodos = !estado.candTodos; pintarCands(); };
  caja.querySelectorAll("tr[data-ci]").forEach((tr) => (tr.onclick = () => verCandidato(+tr.dataset.ci, tr.dataset.mi === "" ? null : +tr.dataset.mi)));
}
function verCandidato(ci, mi) {
  if (CARGO === "concejo" && mi != null && estado.municipio !== mi) entrarMunicipio(mi, true);
  estado.metrica = "cand"; estado.cand = ci; estado.puesto = null; estado.fichaMun = null;
  if (!local()) { ponerNivel("puesto", true); estado.tabla = "puesto"; }
  ordenarPorOpcion(); todo(false);
  $("mapa-caja").scrollIntoView({ behavior: "smooth", block: "start" });
}
function ordenarPorOpcion() { if (esOpcion(estado.metrica)) estado.orden = { k: "mv", dir: -1 }; }

/* ───────── Detalle del puesto ───────── */
function pintarPuesto() {
  const p = estado.puesto != null ? P[estado.puesto] : null, caja = $("puesto");
  if (!p) { caja.hidden = true; return; }
  const ops = opciones(p), g = ops[0], um = UM[p.m];
  caja.hidden = false;
  caja.innerHTML = `<button class="volver" id="cerrar-puesto">✕ Cerrar puesto</button>
    <h2>📍 ${esc(p.n)}</h2>
    <p class="nota">${esc(um.n)} · Provincia ${esc(um.prov)} · zona ${esc(p.z)} · ${CORP ? "lista más votada" : "ganó"} <b>${esc(g.n)}</b></p>
    ${foco([p], p)}
    <div class="cifras"><div class="cifra"><small>Votantes</small><b>${fmt.format(p.vot)}</b></div>
      <div class="cifra"><small>Participación</small><b>${pct((p.vot / p.hab) * 100)}</b></div>
      <div class="cifra"><small>Mesas</small><b>${p.mesas}</b></div></div>
    ${barrasDe(p, 9)}
    <p class="nota" style="margin:8px 0 0">${fmt.format(p.hab)} habilitados · nulos ${pct((p.nul / p.vot) * 100)} · no marcadas ${pct((p.nm / p.vot) * 100)}</p>
    ${p.pr === "a" ? '<div class="aviso-aprox">⚠️ Ubicación aproximada: no se encontró el sitio exacto en Google Maps; se muestra cerca de la cabecera municipal.</div>'
      : p.lugar ? `<div class="aviso-aprox">Ubicado en Google Maps como: ${esc(p.lugar)}</div>` : p.pr === "c" ? '<div class="aviso-aprox">Puesto de la cabecera municipal.</div>' : ""}`;
  $("cerrar-puesto").onclick = () => { estado.puesto = null; todo(false); };
  enlazarBarras(caja);
}

/* ───────── Ficha del celular (abajo del mapa) ───────── */
function pintarFicha() {
  const f = $("ficha"), p = estado.puesto != null ? P[estado.puesto] : null, um = !p && estado.fichaMun != null ? UM[estado.fichaMun] : null;
  const u = p || um, ver = FICHA() && !!u;
  f.hidden = !ver; $("mapa-caja").classList.toggle("con-ficha", ver);
  if (!ver) return;
  const ops = opciones(u), val = u.val || 1;
  const partes = [...ops.slice(0, 4).map((o) => ({ n: cortoN(o), c: colorDe(o, u), v: (o.votos / val) * 100, x: o.votos }))];
  const resto = ops.slice(4).reduce((s, o) => s + o.votos, 0);
  if (resto) partes.push({ n: "Otros", c: GRIS, v: (resto / val) * 100, x: resto });
  partes.push({ n: "Blanco", c: CBLANCO, v: (u.bl / val) * 100, x: u.bl });
  const vo = esOpcion(estado.metrica) ? votosDe(u, estado.metrica) : null;
  const dest = !estado._esc ? "" : esOpcion(estado.metrica)
    ? `<p class="meta foco-mini"><b>${esc(nombreOpcion())}: ${vo == null ? "no se presentó" : `${fmt.format(vo)} votos · ${pct(valor(u, estado.metrica))}`}</b></p>`
    : `<p class="meta"><b>${esc(etiqueta())}: ${pct(valor(u, estado.metrica))}</b></p>`;
  f.innerHTML = `<div class="ficha-cab"><h3>${p ? "📍 " : ""}${esc(u.n)}</h3><button class="ficha-x" type="button" aria-label="Cerrar">×</button></div>
    <p class="meta">${p ? esc(UM[p.m].n) + " · " : "Provincia " + esc(um.prov) + " · "}${fmt.format(u.vot)} votantes · particip. ${pct((u.vot / u.hab) * 100)}${p && p.pr === "a" ? " · ubicación aproximada" : ""}</p>${dest}
    <div class="apilada" role="img" aria-label="Reparto de los votos válidos">${partes.filter((o) => o.v >= 0.2).map((o) => `<i style="flex:${o.v} 0 0;background:${o.c}"></i>`).join("")}</div>
    <div class="ficha-vals">${partes.map((o) => `<span><span class="punto" style="background:${o.c}"></span>${esc(o.n.length > 22 ? o.n.slice(0, 21) + "…" : o.n)} <b>${pct(o.v)}</b> <small>(${fmt.format(o.x)})</small></span>`).join("")}</div>
    ${um ? `<div style="display:flex;gap:8px"><button class="ficha-mas" type="button" id="ficha-entrar" style="background:var(--tinta);color:#fff;border-color:var(--tinta)">Ver sus ${um.ps.length} puestos</button><button class="ficha-mas" type="button" id="ficha-detalle">Detalle ↓</button></div>`
      : `<button class="ficha-mas" type="button" id="ficha-detalle">Ver detalle completo ↓</button>`}`;
  f.querySelector(".ficha-x").onclick = () => { estado.puesto = null; estado.fichaMun = null; todo(false); };
  $("ficha-detalle").onclick = () => {
    if (um) { entrarMunicipio(um.i, false); setTimeout(() => irA($("resumen")), 50); }
    else irA($("puesto"));
  };
  if (um) $("ficha-entrar").onclick = () => entrarMunicipio(um.i, true);
}

/* ───────── Tabla (municipios o puestos) ───────── */
function columnas(modo) {
  const ref = local() ? UM[estado.municipio] : TOTAL;
  const tops = DEP || local() ? opciones(ref).slice(0, 4).map((o) => ({ k: "op:" + o.j, t: cortoN(o), title: o.n })) : [];
  return [
    { k: "n", t: modo === "mun" ? "Municipio" : "Puesto", izq: true },
    modo === "mun" ? { k: "prov", t: "Provincia", izq: true } : !local() && { k: "mun", t: "Municipio", izq: true },
    modo === "puesto" && { k: "mesas", t: "Mesas" },
    { k: "vot", t: "Votantes" }, { k: "particip", t: "Particip." },
    ...(esOpcion(estado.metrica) ? (() => { const n = nombreOpcion(), c = cortoN({ n, sub: estado.metrica === "cand" || !CORP ? "x" : "" }); return [{ k: "mv", t: "Votos " + c, title: "Votos de " + n }, { k: "mp", t: "% " + c, title: "% de " + n }]; })() : []),
    { k: "gan", t: CORP ? "Lista más votada" : "Ganador", izq: true }, { k: "fuerza", t: "% ganador" }, { k: "margen", t: "Ventaja" },
    ...tops, { k: "blanco", t: "En blanco" },
  ].filter(Boolean);
}
function celda(u, k) {
  if (k === "n") return u.n;
  if (k === "prov") return u.prov;
  if (k === "mun") return UM[u.m].n;
  if (k === "mesas") return u.mesas;
  if (k === "vot") return u.vot;
  if (k === "gan") return u.val ? opciones(u)[0].n : "";
  if (k === "mv") return votosDe(u, estado.metrica);
  if (k === "mp") return valor(u, estado.metrica);
  return valor(u, k);
}
function tabla() {
  const modo = local() ? "puesto" : estado.tabla;
  const filas0 = modo === "mun" ? munVisibles() : puestosVisibles();
  const q = llano($("buscar").value.trim()), cols = columnas(modo);
  if (!cols.some((c) => c.k === estado.orden.k)) estado.orden = { k: "vot", dir: -1 };
  const filas = filas0.filter((u) => !oculto(u)).filter((u) => !q || llano(u.n + " " + UM[u.tipo === "mun" ? u.i : u.m].n).includes(q))
    .sort((a, b) => { const A = celda(a, estado.orden.k), B = celda(b, estado.orden.k); return (typeof A === "string" ? A.localeCompare(B, "es") : (A ?? -1) - (B ?? -1)) * estado.orden.dir; });
  $("t-titulo").textContent = modo === "mun" ? `Municipios (${filas.length})` : `Puestos de votación (${fmt.format(filas.length)})`;
  $("t-sel").hidden = local();
  $("t-sel").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === estado.tabla)));
  $("buscar").placeholder = modo === "mun" ? "Buscar municipio…" : "Buscar puesto…";
  const sel = modo === "mun" ? estado.fichaMun : estado.puesto;
  $("t-datos").innerHTML = `<thead><tr>${cols.map((c) => `<th data-k="${c.k}" class="${c.izq ? "izq" : ""}" ${c.title ? `title="${esc(c.title)}"` : ""} aria-sort="${c.k === estado.orden.k ? (estado.orden.dir > 0 ? "ascending" : "descending") : "none"}">${esc(c.t)}${c.k === estado.orden.k ? (estado.orden.dir > 0 ? " ▲" : " ▼") : ""}</th>`).join("")}</tr></thead><tbody>` +
    filas.map((u) => {
      const g = u.val ? opciones(u)[0] : null;
      return `<tr data-id="${u.i}" class="${sel === u.i ? "sel" : ""}">${cols.map((c) => {
        if (c.k === "n") return `<td class="izq">${u.pr === "a" ? "◌ " : ""}${esc(u.n)}</td>`;
        if (c.k === "prov" || c.k === "mun") return `<td class="izq">${esc(celda(u, c.k))}</td>`;
        if (c.k === "mesas") return `<td>${u.mesas}</td>`;
        if (c.k === "vot") return `<td>${fmt.format(u.vot)}</td>`;
        if (c.k === "mv") { const x = votosDe(u, estado.metrica); return `<td class="mv">${x == null ? "–" : x === 0 ? '<span class="cero">0</span>' : fmt.format(x)}</td>`; }
        if (c.k === "gan") return `<td class="izq" style="min-width:150px">${g ? `<span class="punto" style="background:${colorDe(g, u)}"></span>${esc(g.n)}${g.sub && !local() ? `<small>${esc(g.sub)}</small>` : ""}` : ""}</td>`;
        return `<td>${pct(celda(u, c.k))}</td>`;
      }).join("")}</tr>`;
    }).join("") + "</tbody>";
  $("t-datos").querySelectorAll("th").forEach((th) => (th.onclick = () => {
    const nk = th.dataset.k;
    estado.orden = { k: nk, dir: estado.orden.k === nk ? -estado.orden.dir : ["n", "prov", "mun", "gan"].includes(nk) ? 1 : -1 }; tabla();
  }));
  $("t-datos").querySelectorAll("tbody tr").forEach((tr) => (tr.onclick = () => (modo === "mun" ? entrarMunicipio(+tr.dataset.id, true, true) : elegir(+tr.dataset.id, true))));
}
$("buscar").oninput = tabla;
$("t-sel").querySelectorAll("button").forEach((b) => (b.onclick = () => { estado.tabla = b.dataset.v; tabla(); }));

/* ───────── Mapa ───────── */
let mapa = null, capaMun = null, capaP = null;
const radio = (v) => (MOVIL.matches ? 4.5 : 3) + Math.sqrt(v) / 9;           // área ∝ votantes
function estiloPuesto(f) {
  const p = P[f.getProperty("i")];
  if (!(local() ? p.m === estado.municipio : estado.nivel === "puesto" && enProv(UM[p.m])) || oculto(p)) return { visible: false };
  const sel = estado.puesto === p.i, hov = estado._hoverP === p.i, c = colorUnidad(p), aprox = p.pr === "a", cero = esCero(p);
  return { icon: { path: google.maps.SymbolPath.CIRCLE, scale: radio(p.vot) + (sel ? 2 : 0), fillColor: aprox || cero ? "#ffffff" : c, fillOpacity: cero ? 1 : aprox ? 0.9 : 0.88,
    strokeColor: sel || hov ? "#191919" : cero ? "#7a7a7a" : aprox ? c : "#ffffff", strokeWeight: sel ? 3 : hov || aprox ? 2 : cero ? 1.5 : 1 },
    zIndex: sel || hov ? 1e6 : (cero ? 0 : 1e5) - p.vot, cursor: "pointer" };
}
function estiloMun(f) {
  const u = UM[f.getProperty("i")], hov = estado._hoverM === u.i || estado.fichaMun === u.i;
  if (local()) { const s = u.i === estado.municipio; return { fillColor: "#191919", fillOpacity: s ? 0 : 0.1, strokeColor: s ? "#191919" : "#9a9a9a", strokeWeight: s ? 2.5 : 0.8, zIndex: s ? 2 : 1, clickable: !s }; }
  if (estado.nivel === "puesto") return { fillColor: "#191919", fillOpacity: enProv(u) ? 0.03 : 0.12, strokeColor: "#8c8c8c", strokeWeight: 0.8, clickable: true };
  if (oculto(u)) return { fillColor: "#191919", fillOpacity: 0.04, strokeColor: "#b5b5b5", strokeWeight: 0.6, cursor: "pointer" };
  const cero = esCero(u);
  return { fillColor: colorUnidad(u), fillOpacity: enProv(u) ? (cero ? 0.95 : 0.85) : 0.2, strokeColor: hov ? "#191919" : cero ? "#9a9a9a" : "#ffffff", strokeWeight: hov ? 2.5 : 1, zIndex: hov ? 3 : 1, cursor: "pointer" };
}
function tip(e, u) {
  const t = $("tip"), caja = $("mapa-caja").getBoundingClientRect(), ops = opciones(u), val = u.val || 1;
  const vo = esOpcion(estado.metrica) ? votosDe(u, estado.metrica) : null;
  const dest = !estado._esc ? "" : esOpcion(estado.metrica)
    ? `<div class="dest">${esc(nombreOpcion())}: ${vo == null ? "no se presentó aquí" : vo === 0 ? "<b>0 votos</b> (ninguno aquí)" : `<b>${fmt.format(vo)} votos</b> · ${pct(valor(u, estado.metrica))}`}</div>`
    : `<div class="dest">${esc(etiqueta())}: <b>${pct(valor(u, estado.metrica))}</b></div>`;
  const resto = ops.slice(5).reduce((s, o) => s + o.votos, 0);
  t.innerHTML = `<h3>${esc(u.n)}</h3><div class="meta">${u.tipo === "puesto" ? esc(UM[u.m].n) + " · " + u.mesas + (u.mesas === 1 ? " mesa · " : " mesas · ") : "Provincia " + esc(u.prov) + " · "}${fmt.format(u.vot)} votantes · particip. ${pct((u.vot / u.hab) * 100)}${u.pr === "a" ? " · ubicación aproximada" : ""}</div>${dest}
    <table>${ops.slice(0, 5).map((o) => `<tr><td><span class="punto" style="background:${colorDe(o, u)}"></span>${esc(o.n)}${o.sub && CARGO === "alcaldia" ? `<br><small style="margin-left:15px">${esc(o.sub)}</small>` : ""}</td><td><b>${pct((o.votos / val) * 100)}</b><small> ${fmt.format(o.votos)}</small></td></tr>`).join("")}
    ${resto ? `<tr><td><span class="punto" style="background:${GRIS}"></span>Otros (${ops.length - 5})</td><td><b>${pct((resto / val) * 100)}</b><small> ${fmt.format(resto)}</small></td></tr>` : ""}
    <tr><td><span class="punto" style="background:${CBLANCO}"></span>Voto en blanco</td><td><b>${pct((u.bl / val) * 100)}</b><small> ${fmt.format(u.bl)}</small></td></tr></table>
    ${u.tipo === "mun" && estado.nivel === "mun" && !local() ? `<div class="meta" style="margin:6px 0 0">Clic para ver sus ${u.ps.length} puestos</div>` : ""}`;
  t.hidden = false;
  const x = e.domEvent.clientX - caja.left, y = e.domEvent.clientY - caja.top;
  t.style.left = Math.max(8, Math.min(x + 16, caja.width - t.offsetWidth - 8)) + "px";
  t.style.top = Math.max(8, y + t.offsetHeight + 20 > caja.height ? y - t.offsetHeight - 12 : y + 16) + "px";
}
function encuadrar() {
  if (!mapa) return;
  const b = new google.maps.LatLngBounds();
  if (local()) {
    const ps = UM[estado.municipio].ps;
    if (ps.length > 1) ps.forEach((p) => b.extend({ lat: p.lat, lng: p.lng }));
    else UM[estado.municipio].geo.forEach((poli) => poli[0].forEach(([x, y]) => b.extend({ lat: y, lng: x })));
  } else munVisibles().forEach((u) => u.geo.forEach((poli) => poli[0].forEach(([x, y]) => b.extend({ lat: y, lng: x }))));
  mapa.fitBounds(b, MOVIL.matches ? 10 : 36);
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
async function iniciarMapa() {
  let clave;
  try { clave = (await (await fetch(CLAVE_URL, { cache: "no-store" })).json()).clave; if (!clave) throw 0; }
  catch { $("mapa-msg").textContent = "No se pudo cargar el mapa (clave no disponible). El resumen y la tabla sí funcionan."; return; }
  window.gm_authFailure = () => { $("mapa-msg").hidden = false; $("mapa-msg").textContent = "Google Maps rechazó la clave."; };
  await new Promise((ok, mal) => {
    window.__mapaListo = ok;
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(clave)}&v=weekly&language=es&region=CO&callback=__mapaListo`;
    s.async = true; s.onerror = mal; document.head.append(s);
  });
  mapa = new google.maps.Map($("mapa"), { center: { lat: 6.9, lng: -73.4 }, zoom: 8, mapTypeControl: true, streetViewControl: false, fullscreenControl: false, clickableIcons: false,
    ...(MOVIL.matches ? { gestureHandling: "greedy", cameraControl: false, zoomControl: false } : {}),
    mapTypeControlOptions: { mapTypeIds: ["roadmap", "hybrid"] },
    styles: [{ featureType: "poi", stylers: [{ visibility: "off" }] }, { featureType: "transit", stylers: [{ visibility: "off" }] }] });
  $("mapa-msg").hidden = true;
  capaMun = new google.maps.Data({ map: mapa });
  capaMun.addGeoJson({ type: "FeatureCollection", features: UM.map((u) => ({ type: "Feature", properties: { i: u.i }, geometry: { type: "MultiPolygon", coordinates: u.geo } })) });
  capaMun.setStyle(estiloMun);
  capaMun.addListener("mouseover", (e) => {
    if (TACTIL.matches || local() || estado.nivel === "puesto") return;
    estado._hoverM = e.feature.getProperty("i"); capaMun.overrideStyle(e.feature, estiloMun(e.feature)); tip(e, UM[estado._hoverM]);
  });
  capaMun.addListener("mousemove", (e) => { if (!TACTIL.matches && !local() && estado.nivel === "mun") tip(e, UM[e.feature.getProperty("i")]); });
  capaMun.addListener("mouseout", (e) => { estado._hoverM = null; capaMun.revertStyle(e.feature); $("tip").hidden = true; });
  capaMun.addListener("click", (e) => {
    const i = e.feature.getProperty("i");
    if (FICHA() && !local() && estado.nivel === "mun") { estado.fichaMun = estado.fichaMun === i ? null : i; estado.puesto = null; todo(false); }
    else entrarMunicipio(i, true);
  });
  capaP = new google.maps.Data({ map: mapa });
  capaP.addGeoJson({ type: "FeatureCollection", features: P.map((p) => ({ type: "Feature", properties: { i: p.i }, geometry: { type: "Point", coordinates: [p.lng, p.lat] } })) });
  capaP.setStyle(estiloPuesto);
  PC = pantallaCompleta(mapa, $("mapa-caja"), (si) => { if (!si && !MOVIL.matches) estado.fichaMun = null; todo(false); });
  capaP.addListener("mouseover", (e) => { if (TACTIL.matches) return; estado._hoverP = e.feature.getProperty("i"); capaP.overrideStyle(e.feature, estiloPuesto(e.feature)); tip(e, P[estado._hoverP]); });
  capaP.addListener("mousemove", (e) => !TACTIL.matches && tip(e, P[e.feature.getProperty("i")]));
  capaP.addListener("mouseout", (e) => { estado._hoverP = null; capaP.revertStyle(e.feature); $("tip").hidden = true; });
  capaP.addListener("click", (e) => elegir(e.feature.getProperty("i"), false));
  encuadrar();
  if (estado.puesto != null) centrarPuesto();
}
function centrarPuesto() {
  if (!mapa || estado.puesto == null) return;
  const p = P[estado.puesto];
  google.maps.event.addListenerOnce(mapa, "idle", () => { mapa.panTo({ lat: p.lat, lng: p.lng }); if (mapa.getZoom() < 14) mapa.setZoom(15); });
  mapa.panTo({ lat: p.lat, lng: p.lng });
}

/* ───────── Navegación ───────── */
function elegir(i, desdeTabla) {
  estado.puesto = estado.puesto === i ? null : i; estado.fichaMun = null;
  if (estado.puesto != null && !local() && desdeTabla) { estado.municipio = P[i].m; $("f-municipio").value = String(estado.municipio); ajustarMetrica(); }
  todo(false);
  if (desdeTabla && estado.puesto != null) { centrarPuesto(); if (!PC?.activa()) $("mapa-caja").scrollIntoView({ behavior: "smooth", block: MOVIL.matches ? "center" : "start" }); }
  else if (estado.puesto != null && !FICHA()) $("puesto").scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function entrarMunicipio(i, mover, desdeTabla) {
  estado.municipio = i; estado.puesto = null; estado.fichaMun = null; estado.candTodos = false;
  if (estado.provincia && UM[i].prov !== estado.provincia) { estado.provincia = ""; $("f-provincia").value = ""; llenarMunicipios(); }
  $("f-municipio").value = String(i);
  ajustarMetrica();
  todo(mover);
  if (desdeTabla) $("mapa-caja").scrollIntoView({ behavior: "smooth", block: "start" });
}
function salirMunicipio() {
  estado.municipio = null; estado.puesto = null; estado.fichaMun = null; $("f-municipio").value = "";
  ajustarMetrica(); todo(true);
}
function ajustarMetrica() {
  let m = estado.metrica; const antes = estado._munAntes, ahora = estado.municipio;
  if (antes !== ahora) {
    if (m.startsWith("op:") && !DEP) {                           // el mismo partido en el otro municipio (concejo); si no, «ganador»
      const pj = antes != null ? D.contiendas[antes][+m.slice(3)]?.[1] : null;
      if (CARGO === "concejo" && pj != null) { if (ahora != null) { const j = D.contiendas[ahora].findIndex((o) => o[1] === pj); m = j < 0 ? "ganador" : "op:" + j; } else m = "par:" + pj; }
      else m = "ganador";
    }
    if (m.startsWith("par:") && ahora != null) { const j = D.contiendas[ahora].findIndex((o) => o[1] === +m.slice(4)); m = j < 0 ? "ganador" : "op:" + j; }
    if (m === "cand" && CARGO === "concejo") { estado.cand = null; if (ahora == null) m = "ganador"; }
    if (CARGO === "alcaldia" && !estado._metricaElegida) m = ahora != null ? "ganador" : "margen";
  }
  estado.metrica = m;
  if (!metricas().some((x) => x[0] === estado.metrica)) estado.metrica = "ganador";
  estado._munAntes = ahora;
}
function ponerNivel(v, sinPintar) {
  estado.nivel = v; estado.fichaMun = null;
  $("f-nivel").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.v === v)));
  if (!sinPintar) todo(false);
}

/* ───────── Filtros ───────── */
for (const p of PROVS) $("f-provincia").append(new Option(p, p));
function llenarMunicipios() {
  const s = $("f-municipio"); s.length = 1;
  for (const u of UM.filter((u) => !estado.provincia || u.prov === estado.provincia)) s.append(new Option(u.n, String(u.i)));
  s.value = estado.municipio == null ? "" : String(estado.municipio);
}
llenarMunicipios();
function llenarMetricas() {
  const s = $("f-metrica"); s.innerHTML = "";
  for (const [k, t] of metricas()) s.append(new Option(t, k));
  s.value = estado.metrica;
  const c = $("f-cand-caja"), sc = $("f-cand");
  c.hidden = estado.metrica !== "cand";
  if (estado.metrica !== "cand") return;
  let lista;                                                    // [{ci, n, pj, votos}] agrupado por partido
  if (CARGO === "asamblea") lista = D.cands.map(([n, opc], ci) => ({ ci, n, pj: D.contiendas[0][opc][1] }));
  else lista = CAND ? CAND.mun[estado.municipio].map(([n, opc], ci) => ({ ci, n, pj: D.contiendas[estado.municipio][opc][1] })) : [];
  const clave = CARGO + ":" + estado.municipio + ":" + lista.length;
  if (sc.dataset.clave !== clave) {
    sc.innerHTML = ""; sc.dataset.clave = clave;
    if (!lista.length) sc.append(new Option("Cargando candidatos…", ""));
    const orden = [...new Set(lista.map((x) => x.pj))];
    for (const pj of orden) { const g = document.createElement("optgroup"); g.label = PART[pj][1]; lista.filter((x) => x.pj === pj).forEach((x) => g.append(new Option(x.n, x.ci))); sc.append(g); }
  }
  if (estado.cand == null && lista.length) estado.cand = lista[0].ci;
  sc.value = estado.cand ?? "";
}
$("f-provincia").onchange = (e) => { estado.provincia = e.target.value; estado.municipio = null; estado.puesto = null; estado.fichaMun = null; llenarMunicipios(); ajustarMetrica(); todo(true); };
$("f-municipio").onchange = (e) => (e.target.value === "" ? salirMunicipio() : entrarMunicipio(+e.target.value, true));
$("f-metrica").onchange = (e) => { estado.metrica = e.target.value; estado._metricaElegida = true; if (estado.metrica === "cand") estado.cand = null; ordenarPorOpcion(); todo(false); };
$("f-cand").onchange = (e) => { estado.cand = e.target.value === "" ? null : +e.target.value; if (!local()) { ponerNivel("puesto", true); estado.tabla = "puesto"; } ordenarPorOpcion(); todo(false); };
$("f-unidad").querySelectorAll("button").forEach((b) => (b.onclick = () => { estado.unidad = b.dataset.v; todo(false); }));
$("f-ceros").onchange = (e) => { estado.ocultarCeros = e.target.checked; todo(false); };
$("f-nivel").querySelectorAll("button").forEach((b) => (b.onclick = () => ponerNivel(b.dataset.v)));

/* ───────── Buscador de candidatos por nombre (todos los cargos): dónde están sus votantes, puesto por puesto ───────── */
const BC = true;
if (BC) {
  const caja = document.createElement("div");
  caja.className = "buscador ancho-movil";
  caja.innerHTML = `<label for="bc-q">🙋 Buscar candidato por nombre</label>
    <input type="search" id="bc-q" placeholder="Escribe tu nombre o el de un candidato…" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="bc-lista" aria-autocomplete="list">
    <ul id="bc-lista" role="listbox" aria-label="Candidatos" hidden></ul>`;
  document.querySelector(".filtros").prepend(caja);
  const sel = document.createElement("div");                     // «Viendo a …» encima del mapa (la barra de filtros es fija)
  sel.id = "bc-sel"; sel.className = "bc-sel"; sel.hidden = true;
  $("mapa-caja").before(sel);
}
let _idxC = null;
function indiceCand() {                                           // [{c, j, n, pj, u, lugar, votos, puesto, t, tn}]
  if (_idxC) return _idxC;
  if (CORP) {                                                     // asamblea y concejo: votos preferentes de cada candidato
    const cs = candidatos(P, false);
    if (!cs) return [];
    const pos = new Map(), de = new Map();
    for (const c of cs) { const k = c.mi ?? -1; de.set(k, (de.get(k) || 0) + 1); pos.set(c, de.get(k)); }
    for (const [ci, [n]] of (CARGO === "asamblea" ? D.cands : []).entries()) if (!cs.some((c) => c.ci === ci)) cs.push({ ...infoCand(0, ci), votos: 0, ci });
    return (_idxC = cs.filter((c) => c.n).map((c) => {
      const lugar = CARGO === "asamblea" ? "Santander" : UM[c.mi].n, k = c.mi ?? -1;
      return { ...c, lugar, pos: pos.get(c) || de.get(k) || 0, de: de.get(k) || 0, t: llano(`${c.n} ${PART[c.pj][0]} ${PART[c.pj][1]} ${lugar}`), tn: llano(c.n) };
    }));
  }
  _idxC = [];
  const agregar = (u, c, lugar) => {
    const orden = opciones(u);
    D.contiendas[c].forEach(([nom, pj], j) => {
      if (!nom) return;
      _idxC.push({ c, j, n: nom, pj, u, lugar, votos: u.v[j] || 0, puesto: orden.findIndex((o) => o.j === j) + 1,
        t: llano(`${nom} ${PART[pj][0]} ${PART[pj][1]} ${lugar}`), tn: llano(nom) });
    });
  };
  if (CARGO === "gobernacion") agregar(TOTAL, 0, "Santander");
  else UM.forEach((u) => agregar(u, u.c, u.n));
  return _idxC;
}
function buscarCand(q) {
  const ts = llano(q).split(/\s+/).filter(Boolean), q0 = ts.join(" ");
  if (!ts.length) return [];
  const enNombre = (r) => (ts.every((x) => r.tn.includes(x)) ? 1 : 0), empieza = (r) => (r.tn.startsWith(q0) ? 1 : 0);
  return indiceCand().filter((r) => ts.every((x) => r.t.includes(x)))
    .sort((a, b) => empieza(b) - empieza(a) || enNombre(b) - enNombre(a) || b.votos - a.votos).slice(0, 15);
}
const bcq = $("bc-q"), bcl = $("bc-lista");
let bcRes = [], bcSel = -1;
function pintarBusquedaCand() {
  const q = bcq.value.trim();
  bcRes = q.length >= 2 ? buscarCand(q) : [];
  bcl.hidden = q.length < 2; bcq.setAttribute("aria-expanded", String(!bcl.hidden));
  if (CORP && !indiceCand().length) { bcl.innerHTML = `<li class="vacio">Cargando candidatos…</li>`; return; }
  const cargoDe = (r) => ({ gobernacion: "Gobernación de Santander", asamblea: "Asamblea de Santander", alcaldia: "Alcaldía de " + r.lugar, concejo: "Concejo de " + r.lugar })[CARGO];
  const detalle = (r) => CORP ? `${fmt.format(r.votos)} votos preferentes${r.votos ? ` · n.º ${r.pos} de ${fmt.format(r.de)}` : ""}`
    : `${fmt.format(r.votos)} votos (${pct(r.u.val ? (r.votos / r.u.val) * 100 : null)}) · ${r.puesto === 1 ? "🏆 ganó" : r.puesto + ".º lugar"}`;
  bcl.innerHTML = bcRes.length ? bcRes.map((r, k) => `<li role="option" data-k="${k}" class="${k === bcSel ? "activo" : ""}" aria-selected="${k === bcSel}">🙋 <b>${esc(r.n)}</b><small>${esc(cargoDe(r))} · ${esc(PART[r.pj][1])} · ${detalle(r)}</small></li>`).join("")
    : `<li class="vacio">No encontré candidatos con «${esc(q)}». Prueba solo con un nombre o un apellido.</li>`;
  bcl.querySelectorAll("li[data-k]").forEach((li) => { li.onpointerdown = (e) => e.preventDefault(); li.onclick = () => elegirCand(bcRes[+li.dataset.k]); });
}
function elegirCand(r) {
  if (!r) return;
  bcq.value = ""; bcl.hidden = true; bcSel = -1; bcq.setAttribute("aria-expanded", "false"); bcq.blur();
  if (CORP) { verCandidato(r.ci, r.mi ?? null); return; }
  estado._metricaElegida = true;
  if (CARGO === "alcaldia" && estado.municipio !== r.c) entrarMunicipio(r.c, false);
  estado.puesto = null; estado.fichaMun = null;
  estado.metrica = "op:" + r.j;
  if (!local()) { ponerNivel("puesto", true); estado.tabla = "puesto"; }
  ordenarPorOpcion(); todo(true);
  $("mapa-caja").scrollIntoView({ behavior: "smooth", block: "start" });
}
function pintarCandElegido() {                                   // recuadro «Viendo a …» con enlace para compartir
  const box = $("bc-sel");
  if (!box) return;
  if (CORP) {
    const ver = estado.metrica === "cand" && estado.cand != null && (CARGO === "asamblea" || (CAND && local()));
    box.hidden = !ver;
    if (!ver) return;
    const A = local() ? UM[estado.municipio] : TOTAL, area = CARGO === "asamblea" ? TOTAL : A;
    const v = A === TOTAL && CM ? UM.reduce((s, u) => s + (CM[u.i].get(estado.cand) || 0), 0) : votosCand(A, estado.cand);
    box.innerHTML = `<span>Viendo a <b>${esc(candNombre())}</b> · ${v == null ? "…" : fmt.format(v)} votos preferentes${A === area ? "" : " en " + esc(A.n)}</span>${botonesSel()}`;
    enlazarSel();
    return;
  }
  const j = estado.metrica.startsWith("op:") ? +estado.metrica.slice(3) : null;
  const c = CARGO === "gobernacion" ? 0 : estado.municipio;
  const r = j != null && c != null ? indiceCand().find((x) => x.c === c && x.j === j) : null;
  box.hidden = !r;
  if (!r) return;
  const A = local() ? UM[estado.municipio] : TOTAL;
  box.innerHTML = `<span>Viendo a <b>${esc(r.n)}</b> · ${fmt.format(A.v[j] || 0)} votos${A === r.u ? "" : " en " + esc(A.n)}</span>${botonesSel()}`;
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
  bcq.onfocus = () => { if (bcq.value.trim().length >= 2) pintarBusquedaCand(); };
  bcq.onblur = () => setTimeout(() => { bcl.hidden = true; bcq.setAttribute("aria-expanded", "false"); }, 200);
  bcq.onkeydown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); bcSel = Math.max(0, Math.min(bcRes.length - 1, bcSel + (e.key === "ArrowDown" ? 1 : -1))); pintarBusquedaCand(); }
    else if (e.key === "Enter") { e.preventDefault(); elegirCand(bcRes[bcSel >= 0 ? bcSel : 0]); }
    else if (e.key === "Escape") { bcl.hidden = true; bcq.setAttribute("aria-expanded", "false"); }
  };
}

function escribirHash() {
  const h = new URLSearchParams();
  if (estado.puesto != null) h.set("p", estado.puesto); else if (local()) h.set("m", estado.municipio);
  const base = h.toString();                                    // los otros cargos solo heredan el lugar
  if (BC && estado.metrica.startsWith("op:")) h.set("o", estado.metrica.slice(3));
  if (estado.metrica === "cand" && estado.cand != null) h.set("k", estado.cand);
  if ((h.has("o") || h.has("k")) && !local() && estado.nivel === "puesto") h.set("n", "puesto");
  const s = h.toString();
  history.replaceState(null, "", s ? "#" + s : location.pathname + location.search);
  document.querySelectorAll(".cargos a").forEach((a) => (a.hash = base ? "#" + base : ""));
}
function todo(mover) {
  llenarMetricas();
  $("f-nivel-caja").hidden = local();
  $("f-unidad-caja").hidden = $("f-ceros-caja").hidden = !esOpcion(estado.metrica);
  $("f-unidad").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === estado.unidad)));
  $("f-ceros").checked = estado.ocultarCeros;
  estado._esc = escala(unidadesMapa());
  pintarLeyenda(); pintarResumen(); pintarPuesto(); pintarCands(); pintarFicha(); tabla(); escribirHash(); pintarCandElegido();
  if (capaP) { capaP.setStyle(estiloPuesto); capaMun.setStyle(estiloMun); }
  if (mover) encuadrar();
  PC?.actualizar();
}
MOVIL.addEventListener("change", () => todo(false));
$("sub").textContent = `${fmt.format(P.length)} puestos · ${fmt.format(TOTAL.mesas)} mesas · ${fmt.format(TOTAL.hab)} habilitados · ${fmt.format(TOTAL.vot)} votantes (${pct((TOTAL.vot / TOTAL.hab) * 100)})`;
ajustarMetrica();
if (BC) {                                                       // enlace compartido de un candidato (#…&o=<opción>&n=puesto)
  const h = new URLSearchParams(location.hash.slice(1)), o = h.get("o");
  const k = h.get("k");
  if (o != null && metricas().some((x) => x[0] === "op:" + o)) { estado.metrica = "op:" + o; estado._metricaElegida = true; }
  else if (CORP && k != null && metricas().some((x) => x[0] === "cand")) { estado.metrica = "cand"; estado.cand = +k; estado._metricaElegida = true; }
  if (esOpcion(estado.metrica)) { ordenarPorOpcion(); if (h.get("n") === "puesto" && !local()) { ponerNivel("puesto", true); estado.tabla = "puesto"; } }
}
todo(false);
iniciarMapa();

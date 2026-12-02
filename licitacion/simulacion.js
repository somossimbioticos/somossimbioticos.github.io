// Licitación transparente en blockchain — simulación educativa de Somos Simbióticos.
// Las direcciones, firmas (secp256k1) y huellas (Keccak-256) son criptografía REAL de Ethereum,
// calculada en este navegador con ethers.js. Nada se envía a la red real ni cuesta dinero.
import * as ethers from "./vendor/ethers-6.15.0.min.js";

/* ───────── utilidades ───────── */
const $ = (id) => document.getElementById(id);
function el(tag, attrs = {}, ...hijos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const h of hijos.flat()) if (h != null && h !== false) n.append(h.nodeType ? h : document.createTextNode(String(h)));
  return n;
}
const PESOS = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const pesos = (n) => PESOS.format(Number(n));
const corto = (h) => (h ? h.slice(0, 6) + "…" + h.slice(-4) : "—");
const FECHA = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const HORA = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", second: "2-digit" });
const fecha = (s) => FECHA.format(new Date(s * 1000));
const hora = (s) => HORA.format(new Date(s * 1000));
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const cuadro = () => new Promise((r) => requestAnimationFrame(() => r()));
const billetera = () => new ethers.Wallet(ethers.hexlify(ethers.randomBytes(32)));
const secreto32 = () => ethers.hexlify(ethers.randomBytes(32));
const huellaOferta = (precio, secreto, direccion) =>
  ethers.solidityPackedKeccak256(["uint256", "bytes32", "address"], [BigInt(precio), secreto, direccion]);   // = keccak256(abi.encodePacked(...)) en Solidity

const PRESUPUESTO = 500000000n;
const DIA = 86400;
const hoy = new Date();
const T0 = Math.floor(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate(), 14, 0, 0) / 1000);   // 9:00 a. m. en Colombia

const NODOS = [
  { id: "alcaldia", nombre: "Alcaldía", icono: "🏛️", nota: "aquí trabaja Don Torcido" },
  { id: "contraloria", nombre: "Contraloría", icono: "🔎" },
  { id: "procuraduria", nombre: "Procuraduría", icono: "⚖️" },
  { id: "universidad", nombre: "Universidad pública", icono: "🎓" },
  { id: "veeduria", nombre: "Veeduría ciudadana", icono: "👥" },
];
const OFERENTES = [
  { empresa: "Constructora Andina", color: "cian", icono: "🏗️" },
  { empresa: "Puentes del Valle", color: "ambar", icono: "🌉" },
  { empresa: "Ingeniería Solidaria", color: "violeta", icono: "🤝" },
];
const FASES = ["Publicación", "Ofertas selladas", "Cierre", "Apertura", "Adjudicación"];

/* ───────── estado ───────── */
let E;
function nuevoEstado() {
  E = {
    fase: 1, reloj: T0, nonce: 0, contrato: null, validador: 0, intentos: 0, vista: "contraloria", ocupado: false,
    entidad: { nombre: "Alcaldía de Villa Esperanza", wallet: billetera() },
    veeduria: { nombre: "Veeduría ciudadana", wallet: billetera() },
    torcido: { nombre: "Don Torcido", wallet: billetera() },
    amigos: { empresa: "Amigos del Poder S.A.S.", wallet: billetera(), precio: 495000000n, secreto: secreto32(), huella: null, abierta: false },
    oferentes: OFERENTES.map((o) => ({ ...o, voluntario: "", wallet: billetera(), borrador: "", ver: false, precio: null, secreto: null, huella: null, bloque: null, abierta: false, aviso: null })),
    cadena: [], nodos: NODOS.map((n) => ({ ...n, cadena: [] })), registro: [],
  };
  bloqueNuevo([], "Red Ethereum (simulada)");
}
function nombreDe(dir) {
  if (!dir) return "—";
  if (dir === E.entidad.wallet.address) return E.entidad.nombre;
  if (dir === E.veeduria.wallet.address) return E.veeduria.nombre;
  if (dir === E.torcido.wallet.address) return "Don Torcido (funcionario)";
  if (dir === E.amigos.wallet.address) return E.amigos.empresa;
  const o = E.oferentes.find((x) => x.wallet.address === dir);
  return o ? o.empresa + (o.voluntario.trim() ? ` (${o.voluntario.trim()})` : "") : corto(dir);
}

/* ───────── la cadena de bloques ───────── */
const huellaBloque = (b) => ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify({ numero: b.numero, fecha: b.fecha, anterior: b.anterior, validador: b.validador, txs: b.txs })));
function bloqueNuevo(txs, validador) {
  const prev = E.cadena.at(-1);
  const b = { numero: prev ? prev.numero + 1 : 0, fecha: E.reloj, anterior: prev ? prev.hash : ethers.ZeroHash,
    validador: validador || NODOS[E.validador++ % NODOS.length].nombre, txs };
  b.hash = huellaBloque(b);
  const danadas = E.nodos.filter((n) => E.cadena.length && !analizar(n).deAcuerdo);   // se revisa ANTES de agregar el bloque
  E.cadena.push(b);
  for (const n of E.nodos) n.cadena = structuredClone(E.cadena);                       // cada nodo guarda una copia completa
  for (const n of danadas) anotar("🔁", `${n.nombre} recibió el bloque nuevo y su copia dañada se reemplazó por la de la red.`, "red");
  return b;
}
function analizar(nodo) {
  const c = nodo.cadena;
  const bloques = c.map((b, i) => ({
    huellaOk: huellaBloque(b) === b.hash,
    enlaceOk: i === 0 || b.anterior === c[i - 1].hash,
    igual: !!E.cadena[i] && E.cadena[i].hash === b.hash,
  }));
  const integra = c.length > 0 && bloques.every((x) => x.huellaOk && x.enlaceOk);
  const deAcuerdo = integra && c.length === E.cadena.length && c.at(-1).hash === E.cadena.at(-1).hash;
  return { bloques, integra, deAcuerdo, vacia: c.length === 0 };
}
const nodosDeAcuerdo = () => E.nodos.filter((n) => analizar(n).deAcuerdo).length;
function sincronizar(n) {
  if (analizar(n).deAcuerdo) return;
  n.cadena = structuredClone(E.cadena);
  anotar("🔁", `La copia de ${n.nombre} se reemplazó por la de la mayoría de la red.`, "red");
}

/* ───────── transacciones firmadas ───────── */
const cuerpoTx = (tx) => ({ de: tx.de, a: tx.a, funcion: tx.funcion, args: tx.args, nonce: tx.nonce });
async function firmar(wallet, funcion, args, dicenSer) {
  const cuerpo = { de: dicenSer || wallet.address, a: E.contrato ? E.contrato.direccion : null, funcion, args, nonce: ++E.nonce };
  return { ...cuerpo, firma: await wallet.signMessage(JSON.stringify(cuerpo)) };
}
function quienFirmo(tx) { try { return ethers.verifyMessage(JSON.stringify(cuerpoTx(tx)), tx.firma); } catch { return null; } }

// Lo que hace cada nodo: comprobar la firma, ejecutar el contrato y guardar el resultado en un bloque
async function enviar(tx) {
  const firmante = quienFirmo(tx);
  if (firmante !== tx.de) return { rechazada: true, firmante };
  E.reloj += 12;                                 // en Ethereum sale un bloque cada 12 segundos
  let estado = "ok", motivo = "";
  try { tx.funcion === "constructor" ? desplegar(tx) : ejecutar(tx); }
  catch (e) { estado = "revertida"; motivo = e.message; }
  const bloque = bloqueNuevo([{ ...tx, estado, motivo }]);
  return { estado, motivo, bloque };
}

/* ───────── el contrato inteligente (espejo exacto del código Solidity de la pestaña «Contrato») ───────── */
function desplegar(tx) {
  E.contrato = {
    direccion: ethers.getCreateAddress({ from: tx.de, nonce: 0 }),
    presupuesto: BigInt(tx.args.presupuesto), cierreOfertas: tx.args.cierreOfertas, cierreApertura: tx.args.cierreApertura,
    sobres: {}, precios: {}, ganador: null, mejor: null, adjudicada: false, bloqueAdjudicacion: null,
  };
}
function ejecutar(tx) {
  const C = E.contrato, t = E.reloj, de = tx.de, a = tx.args || {};
  switch (tx.funcion) {
    case "ofertar":
      if (t >= C.cierreOfertas) throw new Error("Plazo cerrado");
      if (C.sobres[de]) throw new Error("Ya enviaste una oferta");
      if (!a.huella || a.huella === ethers.ZeroHash) throw new Error("Huella vacía");
      C.sobres[de] = a.huella;
      return;
    case "abrirOferta": {
      if (t < C.cierreOfertas) throw new Error("Aún no se pueden abrir los sobres");
      if (t >= C.cierreApertura) throw new Error("Plazo de apertura cerrado");
      if (!C.sobres[de]) throw new Error("No enviaste oferta");
      if (C.precios[de]) throw new Error("Ya abriste tu oferta");
      if (huellaOferta(a.precio, a.secreto, de) !== C.sobres[de]) throw new Error("No coincide con la oferta sellada");
      const p = BigInt(a.precio);
      if (p <= 0n) throw new Error("Precio inválido");
      C.precios[de] = a.precio;
      if (p <= C.presupuesto && (C.mejor === null || p < BigInt(C.mejor))) { C.mejor = a.precio; C.ganador = de; }
      return;
    }
    case "adjudicar":
      if (t < C.cierreApertura) throw new Error("Aún no termina la apertura");
      if (C.adjudicada) throw new Error("Ya fue adjudicada");
      if (!C.ganador) throw new Error("Ninguna oferta válida");
      C.adjudicada = true;
      return;
    default:
      throw new Error(`La función «${tx.funcion}» no existe en el contrato`);
  }
}

/* ───────── registro público ───────── */
function anotar(icono, texto, tipo = "ok") { E.registro.unshift({ fecha: E.reloj, icono, texto, tipo }); }
function txTexto(tx) {
  const quien = nombreDe(tx.de), a = tx.args || {};
  switch (tx.funcion) {
    case "constructor": return { icono: "📢", texto: `${quien} publica el contrato de la licitación` };
    case "ofertar": return { icono: "🔒", texto: `${quien} envía su oferta sellada · huella ${corto(a.huella)}` };
    case "abrirOferta": return { icono: "🔓", texto: `${quien} abre su oferta: ${pesos(a.precio)}` };
    case "adjudicar": return { icono: "⚖️", texto: `${quien} ejecuta la adjudicación` };
    default: return { icono: "💰", texto: `${quien} llama a «${tx.funcion}»` };
  }
}

/* ───────── acciones del presentador ───────── */
async function ocupado(fn) {
  if (E.ocupado) return;
  E.ocupado = true; pintar();
  try { await fn(); } finally { E.ocupado = false; pintar(); }
}
const avanzar = () => ocupado(async () => {
  if (E.fase === 1) {
    const args = { objeto: "Puente peatonal de la vereda El Progreso", presupuesto: PRESUPUESTO.toString(),
      cierreOfertas: E.reloj + 3 * DIA, cierreApertura: E.reloj + 4 * DIA };
    const r = await enviar(await firmar(E.entidad.wallet, "constructor", args));
    anotar("📢", `La Alcaldía publicó el contrato ${corto(E.contrato.direccion)} en el bloque #${r.bloque.numero}. Las reglas ya no se pueden cambiar.`);
    E.fase = 2;
    // La empresa del cuñado de Don Torcido también participa, con un precio inflado
    const am = E.amigos;
    am.huella = huellaOferta(am.precio, am.secreto, am.wallet.address);
    const r2 = await enviar(await firmar(am.wallet, "ofertar", { huella: am.huella }));
    anotar("🦹", `${am.empresa} (del cuñado de Don Torcido) envió su oferta sellada en el bloque #${r2.bloque.numero}.`);
  } else if (E.fase === 2) {
    const faltan = E.oferentes.filter((o) => !o.huella).map((o) => o.empresa);
    if (faltan.length && !confirm(`Todavía no han ofertado: ${faltan.join(", ")}.\n¿Cerrar el plazo de todas formas?`)) return;
    E.reloj = E.contrato.cierreOfertas;
    anotar("⏳", "Pasaron 3 días: llegó la fecha de cierre escrita en el contrato. Ya no se reciben ofertas.", "info");
    E.fase = 3;
  } else if (E.fase === 3) {
    anotar("🔓", "Empieza la apertura: cada empresa debe abrir su propio sobre.", "info");
    E.fase = 4;
  } else if (E.fase === 4) {
    const sinAbrir = E.oferentes.filter((o) => o.huella && !o.abierta).map((o) => o.empresa);
    if (sinAbrir.length && !confirm(`Todavía no han abierto su oferta: ${sinAbrir.join(", ")}.\nSi se cierra ahora, quedan por fuera. ¿Continuar?`)) return;
    E.reloj = E.contrato.cierreApertura;
    anotar("⏳", "Pasó 1 día: terminó el plazo de apertura.", "info");
    const r = await enviar(await firmar(E.veeduria.wallet, "adjudicar", {}));
    if (r.estado === "ok") { E.contrato.bloqueAdjudicacion = r.bloque.numero; anotar("🏆", `La Veeduría ciudadana ejecutó la adjudicación (bloque #${r.bloque.numero}). Ganó ${nombreDe(E.contrato.ganador)} con ${pesos(E.contrato.mejor)}.`); }
    else anotar("⚠️", `La adjudicación no se pudo hacer: ${r.motivo}. La licitación queda desierta.`, "revertida");
    E.fase = 5;
  } else {
    if (!confirm("¿Empezar una simulación nueva? Se borra todo lo de esta.")) return;
    nuevoEstado();
  }
});

function leerPrecio(txt) {
  const t = String(txt || "").toLowerCase().trim();
  if (!t) return { error: "Escribe el precio." };
  let n;
  if (/mill/.test(t)) {
    const num = parseFloat(t.replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}\b)/g, "").replace(",", "."));
    n = Number.isFinite(num) ? BigInt(Math.round(num * 1e6)) : null;
  } else {
    const d = t.replace(/\D/g, "");
    n = d && d.length <= 13 ? BigInt(d) : null;
  }
  if (!n || n <= 0n) return { error: "No entendí el precio. Escribe solo números, por ejemplo 450000000 o «450 millones»." };
  if (n < 1000000n) return { error: "Escribe el precio completo en pesos, por ejemplo 450000000 o «450 millones»." };
  return { precio: n };
}
const sellar = (o) => ocupado(async () => {
  const l = leerPrecio(o.borrador);
  if (l.error) { o.aviso = { mal: true, texto: l.error }; return; }
  const secreto = secreto32();
  const huella = huellaOferta(l.precio, secreto, o.wallet.address);
  const r = await enviar(await firmar(o.wallet, "ofertar", { huella }));
  if (r.estado === "ok") {
    Object.assign(o, { precio: l.precio, secreto, huella, bloque: r.bloque.numero, borrador: "", ver: false, aviso: null });
    anotar("🔒", `${nombreDe(o.wallet.address)} envió su oferta sellada (bloque #${r.bloque.numero}). En la cadena solo quedó la huella ${corto(huella)}.`);
  } else {
    o.aviso = { mal: true, texto: `❌ El contrato la rechazó: ${r.motivo}.` };
    anotar("❌", `${nombreDe(o.wallet.address)} intentó ofertar: ${r.motivo} (bloque #${r.bloque.numero}).`, "revertida");
  }
});
const abrir = (o) => ocupado(async () => {
  const l = leerPrecio(o.borrador);
  if (l.error) { o.aviso = { mal: true, texto: l.error }; return; }
  const r = await enviar(await firmar(o.wallet, "abrirOferta", { precio: l.precio.toString(), secreto: o.secreto }));
  if (r.estado === "ok") {
    Object.assign(o, { abierta: true, borrador: "", aviso: null });
    anotar("🔓", `${nombreDe(o.wallet.address)} abrió su oferta: ${pesos(l.precio)}. Coincide con su huella ✓ (bloque #${r.bloque.numero}).`);
  } else {
    o.aviso = { mal: true, texto: r.motivo === "No coincide con la oferta sellada"
      ? `❌ ${pesos(l.precio)} no coincide con la oferta sellada. ¿Seguro que ese era tu precio?` : `❌ ${r.motivo}.` };
    anotar("❌", `${nombreDe(o.wallet.address)} intentó abrir su oferta con ${pesos(l.precio)}: ${r.motivo} (queda registrado en el bloque #${r.bloque.numero}).`, "revertida");
  }
});
const abrirAmigos = () => ocupado(async () => {
  const am = E.amigos;
  const r = await enviar(await firmar(am.wallet, "abrirOferta", { precio: am.precio.toString(), secreto: am.secreto }));
  if (r.estado === "ok") { am.abierta = true; anotar("🔓", `${am.empresa} abrió su oferta real: ${pesos(am.precio)} (bloque #${r.bloque.numero}).`); }
  else anotar("❌", `${am.empresa} intentó abrir su oferta: ${r.motivo}.`, "revertida");
});

/* ───────── 🦹 los intentos de Don Torcido ───────── */
const dlg = () => $("dlg");
function abrirDialogo(titulo, ...contenido) {
  $("dlg-titulo").textContent = titulo;
  $("dlg-cuerpo").replaceChildren(...contenido.flat().filter(Boolean));
  if (!dlg().open) dlg().showModal();
  $("dlg-cuerpo").scrollTop = 0;
}
const parrafo = (clase, ...t) => el("p", { class: clase }, ...t);
const intento = (t) => parrafo("intento", el("b", {}, "🦹 Lo que intenta: "), t);
const fallo = (t = "No lo logró") => el("p", { class: "veredicto" }, "❌ " + t);
const porque = (t) => el("div", { class: "porque" }, el("b", {}, "💡 Por qué no pudo: "), t);
const vidaReal = (t) => el("div", { class: "vida-real" }, el("b", {}, "🌎 En la vida real: "), t);
const evidencia = (...filas) => el("div", { class: "evidencia" }, filas.map(([k, v, c]) => el("div", { class: c || "" }, el("span", {}, k), " ", el("code", {}, v))));
function contar() { E.intentos++; pintarCorrupto(); }

function elegirRival(titulo, explicacion, lista, alElegir) {
  if (!lista.length) { abrirDialogo(titulo, parrafo("", "Todavía ninguna empresa ha enviado su oferta. Prueba de nuevo cuando al menos una lo haga.")); return; }
  abrirDialogo(titulo, parrafo("", explicacion), el("div", { class: "elegir" }, lista.map((o) =>
    el("button", { type: "button", class: `btn btn-borde c-${o.color}`, onclick: () => alElegir(o) }, `${o.icono} ${nombreDe(o.wallet.address)}`))));
}

async function atEspiar() {
  contar();
  const sobres = [...E.oferentes.filter((o) => o.huella), E.amigos].filter((o) => o.huella);
  const rivales = E.oferentes.filter((o) => o.huella);
  const contador = el("p", { class: "contador" }, "Listo para probar precios…");
  const resultado = el("div");
  const boton = el("button", { type: "button", class: "btn btn-brasa", onclick: async () => {
    boton.disabled = true;
    let probados = 0, aciertos = 0;
    for (let millones = 1; millones <= 600; millones++) {
      const precio = BigInt(millones) * 1000000n;
      for (const o of rivales) if (huellaOferta(precio, ethers.ZeroHash, o.wallet.address) === o.huella) aciertos++;
      probados++;
      if (millones % 20 === 0) { contador.textContent = `Probando… ${probados} precios distintos (de 1 a ${millones} millones) · coincidencias: ${aciertos}`; await cuadro(); }
    }
    contador.textContent = `Probó ${probados} precios para cada empresa · coincidencias: ${aciertos}`;
    resultado.replaceChildren(fallo("No descubrió ningún precio"),
      porque("Una huella (hash) se calcula en un solo sentido: del precio sale la huella, pero de la huella no se puede sacar el precio. Además, cada empresa mezcló su precio con una clave secreta de 64 caracteres que solo guarda su billetera. Para adivinarla tendría que probar un número de combinaciones de 78 cifras: ni todos los computadores del mundo juntos lo lograrían."),
      vidaReal("Hoy, si alguien de adentro abre los sobres antes de tiempo y le pasa los precios a un amigo, nadie se entera. Aquí no hay nada que filtrar: ni el funcionario puede ver los precios antes del cierre."));
  } }, "🔍 Intentar adivinar los precios (probar de 1 a 600 millones)");
  abrirDialogo("👀 Espiar las ofertas",
    intento("Mirar cuánto ofertaron los rivales para pasarle el dato a su cuñado, dueño de Amigos del Poder S.A.S."),
    parrafo("", "Esto es TODO lo que hay en la cadena sobre las ofertas:"),
    evidencia(...sobres.map((o) => [`${o.icono || "🦹"} ${o.empresa}:`, o.huella])),
    rivales.length ? [boton, contador, resultado] : parrafo("", "Todavía ninguna empresa rival ha ofertado: no hay nada que espiar."));
}

function atSuplantar() {
  const enApertura = E.fase === 4;
  elegirRival("🎭 Hacerse pasar por otra empresa", enApertura
    ? "¿A cuál empresa quiere suplantar para abrir su sobre con un precio absurdo y sacarla del juego?"
    : "¿A nombre de cuál empresa quiere enviar una oferta falsa, con un precio absurdo, para dañarla?", E.oferentes, async (o) => {
    contar();
    const args = enApertura ? { precio: "900000000", secreto: ethers.ZeroHash } : { huella: huellaOferta(900000000n, secreto32(), o.wallet.address) };
    const tx = await firmar(E.torcido.wallet, enApertura ? "abrirOferta" : "ofertar", args, o.wallet.address);
    const r = await enviar(tx);
    anotar("⛔", `Alguien envió una transacción diciendo ser ${o.empresa}, pero la firma era de Don Torcido. Todos los nodos la rechazaron.`, "red");
    abrirDialogo("🎭 Hacerse pasar por otra empresa",
      intento(`Enviar ${enApertura ? "la apertura del sobre" : "una oferta de $900.000.000"} a nombre de ${nombreDe(o.wallet.address)}.`),
      evidencia(["La transacción dice venir de:", tx.de], ["Pero la firma pertenece a:", r.firmante || "firma inválida", "mal"], ["Don Torcido es:", E.torcido.wallet.address]),
      fallo("Rechazada por la red: ni siquiera entró a un bloque"),
      porque(`Cada empresa tiene una llave privada que solo ella conoce, y con ella firma todo lo que envía. Cualquier nodo puede comprobar de quién es una firma con la llave pública. Don Torcido no tiene la llave de ${o.empresa}: su firma lo delata en milésimas de segundo.`),
      vidaReal("Es como falsificar una firma en un papel, pero aquí la falsificación se detecta con matemáticas, sin peritos ni meses de investigación."));
    pintar();
  });
}

function atAlterar() {
  const conOferta = E.oferentes.filter((o) => o.huella);
  elegirRival("✏️ Cambiar la oferta de un rival", "Tiene acceso al servidor de la Alcaldía. ¿La oferta de cuál empresa quiere cambiar, para que al abrirla no coincida y quede descalificada?", conOferta, (o) => {
    contar();
    const nodo = E.nodos.find((n) => n.id === "alcaldia");
    nodo.cadena = structuredClone(E.cadena);
    const i = nodo.cadena.findIndex((b) => b.txs.some((t) => t.funcion === "ofertar" && t.de === o.wallet.address && t.estado === "ok"));
    const tx = nodo.cadena[i].txs.find((t) => t.funcion === "ofertar" && t.de === o.wallet.address);
    const original = tx.args.huella;
    tx.args.huella = secreto32();                  // cambia la huella guardada por otra cualquiera
    const recalculada = huellaBloque(nodo.cadena[i]);
    E.vista = "alcaldia";
    anotar("⛔", `Alguien alteró el bloque #${nodo.cadena[i].numero} en el servidor de la Alcaldía. Su huella dejó de coincidir y los demás nodos rechazaron esa copia.`, "red");
    const mini = el("div", { class: "bloques mini" });
    const paso2 = el("div");
    const boton = el("button", { type: "button", class: "btn btn-brasa", onclick: () => {
      boton.disabled = true;
      for (let k = i; k < nodo.cadena.length; k++) {          // rehace todas las huellas de su copia
        if (k > i) nodo.cadena[k].anterior = nodo.cadena[k - 1].hash;
        nodo.cadena[k].hash = huellaBloque(nodo.cadena[k]);
      }
      dibujarCadena(mini, nodo); pintarNodos(); pintarCadena();
      paso2.replaceChildren(
        parrafo("", "Ahora su copia está «perfecta» por dentro… pero es distinta a las demás:"),
        evidencia(["Copia de la Alcaldía, último bloque:", nodo.cadena.at(-1).hash, "mal"], ["Las otras 4 copias, último bloque:", E.cadena.at(-1).hash]),
        fallo(`Rechazada: 1 copia contra ${nodosDeAcuerdo()}`),
        porque("Cada bloque guarda la huella del bloque anterior: si se cambia una sola letra, cambia su huella y se rompe toda la cadena que viene después. Y aunque la rehaga completa en su computador, la Contraloría, la Procuraduría, la universidad y la veeduría tienen copias idénticas: la red se queda con la versión de la mayoría."),
        vidaReal("En Ethereum no son 5 copias sino miles de computadores en todo el mundo. Para imponer una versión falsa tendría que controlar a la mayoría de los validadores, que tienen miles de millones de dólares en garantía y los pierden si hacen trampa."));
    } }, "🛠️ Paso 2: rehacer todas las huellas de su copia");
    abrirDialogo("✏️ Cambiar la oferta de un rival",
      intento(`Entrar al servidor de la Alcaldía y cambiar la huella de ${o.empresa} en el bloque #${nodo.cadena[i].numero}, para que su oferta no coincida al abrirla.`),
      evidencia(["Huella original de la oferta:", original], ["La cambió por:", tx.args.huella, "mal"], [`Huella guardada del bloque #${nodo.cadena[i].numero}:`, nodo.cadena[i].hash], ["Huella recalculada con el cambio:", recalculada, "mal"]),
      parrafo("", "Así quedó la copia de la Alcaldía (en rojo lo que no cuadra):"), mini,
      fallo("Su copia quedó rota y la red la rechaza"), boton, paso2);
    requestAnimationFrame(() => dibujarCadena(mini, nodo));
    pintar();
  });
}

async function atTarde() {
  contar();
  const am = E.amigos;
  const huella = huellaOferta(300000000n, secreto32(), am.wallet.address);
  const r = await enviar(await firmar(am.wallet, "ofertar", { huella }));
  anotar("❌", `${am.empresa} intentó ofertar después del cierre: «${r.motivo}». El intento quedó guardado en el bloque #${r.bloque.numero}.`, "revertida");
  abrirDialogo("⏰ Meter una oferta después del cierre",
    intento(`Que ${am.empresa} presente una oferta nueva de $300.000.000 cuando el plazo ya se cerró.`),
    evidencia(["Cierre escrito en el contrato:", hora(E.contrato.cierreOfertas)], ["Hora del bloque (la pone la red):", hora(r.bloque.fecha)], ["Respuesta del contrato:", r.motivo, "mal"]),
    fallo("El contrato la rechazó"),
    porque("La fecha de cierre quedó escrita en el contrato al publicarlo y no se puede mover. La hora no la pone un funcionario con un sello de radicado: la pone la red en cada bloque."),
    vidaReal(`Y lo mejor: el intento quedó registrado para siempre en el bloque #${r.bloque.numero}, con la dirección de su empresa. Es evidencia pública para la Procuraduría y la Fiscalía.`));
  pintar();
}

async function atCambiar() {
  contar();
  const am = E.amigos;
  const abiertos = E.oferentes.filter((o) => o.abierta).map((o) => BigInt(E.contrato.precios[o.wallet.address]));
  const minimo = abiertos.length ? abiertos.reduce((a, b) => (b < a ? b : a)) : null;
  const falso = minimo ? (minimo > 2000000n ? minimo - 1000000n : minimo) : 350000000n;
  const r = await enviar(await firmar(am.wallet, "abrirOferta", { precio: falso.toString(), secreto: am.secreto }));
  anotar("❌", `${am.empresa} intentó abrir su sobre con ${pesos(falso)}: «${r.motivo}» (bloque #${r.bloque.numero}).`, "revertida");
  abrirDialogo("🔄 Bajar su precio después de ver a los demás",
    intento(minimo ? `Vio que la oferta más baja es ${pesos(minimo)} y quiere abrir su sobre diciendo ${pesos(falso)}, un millón menos, para ganar.` : `Abrir su sobre diciendo ${pesos(falso)} en vez de lo que ofertó de verdad.`),
    r.motivo === "No coincide con la oferta sellada"
      ? evidencia(["Huella que envió en la fase 2:", E.contrato.sobres[am.wallet.address]], [`Huella con ${pesos(falso)}:`, huellaOferta(falso, am.secreto, am.wallet.address), "mal"])
      : evidencia(["Respuesta del contrato:", r.motivo, "mal"]),
    fallo("El contrato la rechazó"),
    porque("Al ofertar, su empresa se comprometió con una huella. Solo el precio original produce exactamente esa huella: con cualquier otro número sale una huella totalmente distinta. Ya no puede cambiar de opinión."),
    vidaReal("Así se acaba el truco de conocer las ofertas ajenas y presentar la propia «un pesito más barata». Y el intento quedó guardado en la cadena."));
  pintar();
}

async function atDedo() {
  contar();
  const r = await enviar(await firmar(E.torcido.wallet, "adjudicarA", { ganador: E.amigos.wallet.address }));
  anotar("❌", `Don Torcido intentó adjudicarle el contrato a dedo a ${E.amigos.empresa}: «${r.motivo}» (bloque #${r.bloque.numero}).`, "revertida");
  abrirDialogo("💰 Sobornar para adjudicar «a dedo»",
    intento(`Recibir un soborno y ordenar que el contrato se le adjudique a ${E.amigos.empresa}, sin importar las ofertas.`),
    evidencia(["Orden enviada:", `adjudicarA(${corto(E.amigos.wallet.address)})`], ["Respuesta del contrato:", r.motivo, "mal"]),
    fallo("No existe esa opción"),
    porque("El contrato solo tiene las funciones que se escribieron al publicarlo: ofertar, abrir la oferta y adjudicar, que elige sola la oferta más baja dentro del presupuesto. No hay ninguna función para escoger al ganador, y el código publicado ya no se puede cambiar: ni con un soborno ni con una orden del alcalde."),
    vidaReal("El soborno pierde sentido: nadie tiene el poder de cumplir lo que se le pide. Y la orden quedó registrada en la cadena con la firma de Don Torcido."));
  pintar();
}

function atBorrar() {
  contar();
  const nodo = E.nodos.find((n) => n.id === "alcaldia");
  nodo.cadena = [];
  E.vista = "alcaldia";
  anotar("⛔", "Alguien borró la copia de la cadena en el servidor de la Alcaldía. Las otras 4 copias siguen intactas.", "red");
  abrirDialogo("🗑️ Borrar el expediente",
    intento("Borrar todos los registros del servidor de la Alcaldía para que no quede rastro de la licitación."),
    evidencia(["Copia de la Alcaldía:", "0 bloques (borrada)", "mal"], ...E.nodos.filter((n) => n.id !== "alcaldia").map((n) => [`Copia de ${n.nombre}:`, `${n.cadena.length} bloques intactos`])),
    fallo("El expediente sigue completo en otros 4 lugares"),
    el("button", { type: "button", class: "btn btn-prim", onclick: () => { sincronizar(nodo); E.vista = "contraloria"; dlg().close(); } }, "🔁 Restaurar la copia de la Alcaldía desde la red"),
    porque("No hay un archivo único que se pueda perder o quemar. Cada nodo guarda la cadena completa, y cualquiera que se dañe o se borre se recupera copiándola de los demás."),
    vidaReal("Se acabaron el «se dañó el disco duro», el «se mojaron las carpetas» y el «se perdió el expediente»."));
  pintar();
}

const ATAQUES = [
  { icono: "👀", titulo: "Espiar las ofertas de los rivales", desde: 2, hasta: 3, f: atEspiar },
  { icono: "🎭", titulo: "Hacerse pasar por otra empresa", desde: 2, hasta: 4, f: atSuplantar },
  { icono: "✏️", titulo: "Cambiar la oferta de un rival en el archivo", desde: 2, hasta: 5, f: atAlterar },
  { icono: "⏰", titulo: "Meter una oferta después del cierre", desde: 3, hasta: 5, f: atTarde },
  { icono: "🔄", titulo: "Bajar su precio después de ver a los demás", desde: 4, hasta: 4, f: atCambiar },
  { icono: "💰", titulo: "Sobornar para adjudicar «a dedo»", desde: 2, hasta: 5, f: atDedo },
  { icono: "🗑️", titulo: "Borrar el expediente", desde: 2, hasta: 5, f: atBorrar },
];

/* ───────── ver un bloque (auditoría ciudadana) ───────── */
function verBloque(nodo, i) {
  const b = nodo.cadena[i];
  const recalculada = huellaBloque(b);
  const contenido = { numero: b.numero, fecha: b.fecha, anterior: b.anterior, validador: b.validador, txs: b.txs };
  abrirDialogo(i === 0 ? "Bloque génesis" : `Bloque #${b.numero} · copia de ${nodo.nombre}`,
    parrafo("", "Cualquier persona puede revisar un bloque y comprobar que nadie lo ha tocado: se vuelve a calcular su huella con el contenido y se compara con la guardada."),
    evidencia(["Huella guardada:", b.hash], ["Huella recalculada ahora:", recalculada, recalculada === b.hash ? "bien" : "mal"], ["Bloque anterior:", b.anterior], ["Hora:", hora(b.fecha)], ["Validado por:", b.validador]),
    el("p", { class: recalculada === b.hash ? "veredicto bien" : "veredicto" }, recalculada === b.hash ? "✅ El bloque está intacto" : "❌ Alguien cambió el contenido de este bloque"),
    b.txs.map((tx) => {
      const firmante = quienFirmo(tx), t = txTexto(tx);
      return el("div", { class: "tx-detalle" },
        el("p", {}, el("b", {}, `${t.icono} ${t.texto}`)),
        evidencia(["Firmada por:", firmante || "—", firmante === tx.de ? "bien" : "mal"], ["Resultado:", tx.estado === "ok" ? "aceptada por el contrato" : `rechazada por el contrato: ${tx.motivo}`, tx.estado === "ok" ? "bien" : "mal"]));
    }),
    el("details", { class: "crudo" }, el("summary", {}, "Ver el contenido técnico completo"), el("pre", {}, JSON.stringify(contenido, null, 2))));
}

/* ───────── pintar la pantalla ───────── */
function pintar() { pintarCaso(); pintarFases(); pintarNarra(); pintarAccion(); pintarCorrupto(); pintarNodos(); pintarCadena(); pintarRegistro(); }

function pintarCaso() {
  const C = E.contrato;
  $("dato-contrato").textContent = C ? C.direccion : "aún sin publicar";
  $("dato-reloj").textContent = fecha(E.reloj);
  $("dato-cierre").textContent = C ? fecha(C.cierreOfertas) : "se fija al publicar";
  $("dato-apertura").textContent = C ? fecha(C.cierreApertura) : "se fija al publicar";
}
function pintarFases() {
  $("fases").replaceChildren(...FASES.map((f, i) => el("li", { class: i + 1 < E.fase ? "hecha" : i + 1 === E.fase ? "actual" : "", "aria-current": i + 1 === E.fase ? "step" : null },
    el("span", { class: "n" }, i + 1 < E.fase ? "✓" : String(i + 1)), el("span", { class: "t" }, f))));
  $("fase-movil").textContent = `Fase ${E.fase} de 5 · ${FASES[E.fase - 1]}`;
}
const NARRA = {
  1: ["La Alcaldía publica las reglas", "Las reglas de la licitación se escriben en un contrato inteligente y se publican en la red de Ethereum. Desde ese momento quedan fijas: el presupuesto, las fechas y cómo se elige al ganador. Nadie —ni el alcalde— las puede cambiar.", "📢 Publicar el contrato en la red"],
  2: ["Ofertas en sobre sellado", "Cada empresa escribe su precio en secreto. A la cadena NO llega el precio: llega su huella digital (hash), como un sobre lacrado. Nadie puede ver el precio… pero tampoco cambiarlo después.", "⏰ Cerrar el plazo de ofertas (pasan 3 días)"],
  3: ["Plazo cerrado", "El contrato ya no recibe ofertas. En la cadena solo hay huellas: ni siquiera Don Torcido sabe cuánto ofertó cada empresa.", "🔓 Empezar la apertura de sobres"],
  4: ["Apertura de sobres", "Cada empresa escribe otra vez su precio. El contrato calcula la huella y la compara con la que envió antes: si alguien cambia el precio, no coincide y se rechaza.", "⚖️ Cerrar la apertura y adjudicar"],
  5: ["Adjudicación automática", "Un ciudadano de la veeduría ejecutó la adjudicación. El código eligió la oferta más baja que no supera el presupuesto. Nadie escogió a dedo, y todo quedó a la vista de cualquiera.", "🔁 Hacer otra simulación"],
};
function pintarNarra() {
  const [t, p, b] = NARRA[E.fase];
  $("narra").replaceChildren(
    el("p", { class: "etq" }, `Fase ${E.fase} de 5`), el("h2", {}, t), el("p", {}, p),
    el("button", { type: "button", class: "btn " + (E.fase === 5 ? "btn-borde" : "btn-prim"), disabled: E.ocupado, onclick: avanzar }, E.ocupado ? "⏳ Firmando y validando…" : b));
}
function campoPrecio(o, etiqueta, oculto) {
  const id = "precio-" + o.empresa.replace(/\W/g, "");
  const inp = el("input", { id, type: oculto && !o.ver ? "password" : "text", inputmode: "numeric", autocomplete: "off", spellcheck: "false",
    placeholder: "Ej.: 450000000 o «450 millones»", value: o.borrador,
    oninput: (e) => { o.borrador = e.target.value; },
    onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); (E.fase === 2 ? sellar : abrir)(o); } } });
  return el("div", { class: "campo" }, el("label", { for: id }, etiqueta),
    el("div", { class: "con-ojo" }, inp, oculto ? el("button", { type: "button", class: "ojo", "aria-label": o.ver ? "Ocultar el precio" : "Mostrar el precio", title: o.ver ? "Ocultar" : "Mostrar",
      onclick: () => { o.ver = !o.ver; inp.type = o.ver ? "text" : "password"; } }, "👁") : null));
}
function tarjeta(o) {
  const C = E.contrato, dir = o.wallet.address;
  const partes = [
    el("div", { class: "t-cab" }, el("span", { class: "ico" }, o.icono), el("div", {}, el("b", {}, o.empresa), el("small", { class: "dir", title: dir }, "Billetera " + corto(dir)))),
    E.fase < 5 ? el("div", { class: "campo" }, el("label", { for: "vol-" + dir }, "Voluntario/a"),
      el("input", { id: "vol-" + dir, type: "text", maxlength: "40", placeholder: "Nombre de quien la representa", value: o.voluntario, oninput: (e) => { o.voluntario = e.target.value; } }))
      : o.voluntario.trim() ? el("p", { class: "vol" }, "👤 " + o.voluntario.trim()) : null,
  ];
  if (E.fase === 1) partes.push(el("p", { class: "nota" }, "Cuando se publique el contrato, podrá enviar su oferta."));
  if (E.fase === 2 && !o.huella) partes.push(
    campoPrecio(o, "Precio de la oferta (secreto)", true),
    el("button", { type: "button", class: "btn btn-prim", disabled: E.ocupado, onclick: () => sellar(o) }, "🔒 Sellar y enviar la oferta"),
    el("p", { class: "nota" }, "Recuérdalo: lo necesitarás para abrir el sobre."));
  if (o.huella && E.fase <= 3) partes.push(el("p", { class: "bien" }, `✅ Oferta sellada en el bloque #${o.bloque}`),
    el("p", { class: "huella" }, "Huella: ", el("code", {}, corto(o.huella))), el("p", { class: "nota" }, "Precio: •••••••• · La clave secreta la guarda su billetera."));
  if (!o.huella && E.fase >= 3) partes.push(el("p", { class: "nota" }, "No envió oferta a tiempo."));
  if (E.fase === 4 && o.huella && !o.abierta) partes.push(
    campoPrecio(o, "Escribe el precio que ofertaste", false),
    el("button", { type: "button", class: "btn btn-prim", disabled: E.ocupado, onclick: () => abrir(o) }, "🔓 Abrir mi oferta"));
  if (o.abierta) {
    const p = BigInt(C.precios[dir]);
    partes.push(el("p", { class: "precio" }, pesos(p)), el("p", { class: "bien" }, "✅ Coincide con su huella"),
      p > C.presupuesto ? el("p", { class: "mal" }, "⚠️ Supera el presupuesto: no puede ganar") : null);
  }
  if (E.fase === 5 && o.huella && !o.abierta) partes.push(el("p", { class: "mal" }, "No abrió su oferta: quedó por fuera."));
  if (E.fase === 5 && C && C.ganador === dir) partes.push(el("p", { class: "gano" }, "🏆 ¡Ganó la licitación!"));
  if (o.aviso) partes.push(el("p", { class: o.aviso.mal ? "mal" : "bien", role: "alert" }, o.aviso.texto));
  return el("article", { class: `tarjeta c-${o.color}` + (E.fase === 5 && C && C.ganador === dir ? " ganadora" : "") }, partes);
}
function pintarAccion() {
  const caja = $("accion");
  const hijos = [el("div", { class: "oferentes" }, E.oferentes.map(tarjeta))];
  if (E.fase === 5) hijos.unshift(resultado());
  caja.replaceChildren(...hijos);
}
function resultado() {
  const C = E.contrato;
  const todos = [...E.oferentes.map((o) => ({ dir: o.wallet.address, icono: o.icono })), { dir: E.amigos.wallet.address, icono: "🦹" }];
  const filas = todos.map((x) => {
    const p = C.precios[x.dir] ? BigInt(C.precios[x.dir]) : null;
    const estado = !C.sobres[x.dir] ? "No ofertó" : p === null ? "No abrió su sobre" : p > C.presupuesto ? "Supera el presupuesto" : C.ganador === x.dir ? "🏆 Ganadora" : "Válida";
    return { ...x, p, estado };
  }).sort((a, b) => (a.p === null) - (b.p === null) || (a.p !== null && b.p !== null ? (a.p < b.p ? -1 : a.p > b.p ? 1 : 0) : 0));
  const cab = C.adjudicada
    ? el("div", { class: "ganador" }, el("p", { class: "etq" }, `Adjudicada en el bloque #${C.bloqueAdjudicacion}`),
      el("h2", {}, `🏆 ${nombreDe(C.ganador)}`), el("p", {}, `Precio: ${pesos(C.mejor)} · Ahorro frente al presupuesto: ${pesos(C.presupuesto - BigInt(C.mejor))}`),
      el("p", { class: "nota" }, `Intentos de trampa de Don Torcido: ${E.intentos} · Logrados: 0`))
    : el("div", { class: "ganador desierta" }, el("h2", {}, "Licitación desierta"), el("p", {}, "Ninguna oferta válida dentro del presupuesto."));
  return el("div", { class: "resultado" }, cab, el("div", { class: "tabla" }, el("table", {},
    el("caption", {}, "Todas las ofertas, tal como quedaron en la cadena"),
    el("thead", {}, el("tr", {}, ["Empresa", "Precio", "Resultado"].map((t) => el("th", { scope: "col" }, t)))),
    el("tbody", {}, filas.map((f) => el("tr", { class: C.ganador === f.dir ? "gana" : "" },
      el("td", {}, `${f.icono} ${nombreDe(f.dir)}`), el("td", { class: "num" }, f.p === null ? "—" : pesos(f.p)), el("td", {}, f.estado)))))));
}
function pintarCorrupto() {
  const am = E.amigos, C = E.contrato;
  $("marcador").replaceChildren(el("div", {}, el("b", {}, String(E.intentos)), el("small", {}, "intentos de trampa")), el("div", { class: "cero" }, el("b", {}, "0"), el("small", {}, "lograron su objetivo")));
  $("amigos").replaceChildren(...[
    el("p", {}, el("b", {}, am.empresa), " · la empresa de su cuñado"),
    !am.huella ? el("p", { class: "nota" }, "Ofertará en cuanto se publique el contrato.")
      : am.abierta ? el("p", { class: "nota" }, `Abrió su oferta real: ${pesos(am.precio)}`)
      : el("p", { class: "nota" }, `Ofertó en secreto ${pesos(am.precio)} (inflado, casi todo el presupuesto). Solo él lo sabe.`),
    E.fase === 4 && am.huella && !am.abierta && C ? el("button", { type: "button", class: "btn btn-borde btn-chico", disabled: E.ocupado, onclick: abrirAmigos }, "🔓 Abrir su oferta real") : null].filter(Boolean));
  $("ataques").replaceChildren(...ATAQUES.map((a) => {
    const activo = E.fase >= a.desde && E.fase <= a.hasta && !E.ocupado;
    return el("button", { type: "button", class: "ataque", disabled: !activo, onclick: () => a.f() },
      el("span", { class: "ico" }, a.icono), el("span", {}, a.titulo,
        el("small", {}, E.fase < a.desde ? `Disponible desde la fase ${a.desde}` : E.fase > a.hasta ? "Ya no aplica en esta fase" : "Intentarlo")));
  }));
}
function pintarNodos() {
  const deAcuerdo = nodosDeAcuerdo();
  $("nodos-resumen").textContent = `${deAcuerdo} de ${E.nodos.length} copias coinciden`;
  $("nodos").replaceChildren(...E.nodos.map((n) => {
    const a = analizar(n);
    const estado = a.vacia ? "🗑️ Copia borrada" : !a.integra ? "❌ Copia alterada (rota)" : !a.deAcuerdo ? "❌ Distinta a la mayoría" : "✅ Coincide con la red";
    return el("div", { class: "nodo" + (a.deAcuerdo ? "" : " mal") },
      el("b", {}, `${n.icono} ${n.nombre}`), n.nota ? el("small", {}, n.nota) : null,
      el("span", { class: "estado" }, estado),
      el("small", { class: "mono" }, `${n.cadena.length} bloques · ${corto(n.cadena.at(-1)?.hash)}`),
      !a.deAcuerdo ? el("button", { type: "button", class: "btn btn-borde btn-chico", onclick: () => { sincronizar(n); E.vista = "contraloria"; pintar(); } }, "🔁 Recuperar de la red") : null);
  }));
}
function dibujarCadena(caja, nodo) {
  const a = analizar(nodo);
  if (!nodo.cadena.length) { caja.replaceChildren(el("div", { class: "vacia" }, "🗑️ Esta copia está vacía: la borraron.")); return; }
  const hijos = [];
  nodo.cadena.forEach((b, i) => {
    const x = a.bloques[i];
    if (i) hijos.push(el("div", { class: "enlace" + (x.enlaceOk ? "" : " roto"), "aria-hidden": "true" }, x.enlaceOk ? "→" : "✂"));
    const mal = !x.huellaOk || !x.enlaceOk || !x.igual;
    hijos.push(el("button", { type: "button", class: "bloque" + (mal ? " mal" : ""), onclick: () => verBloque(nodo, i), "aria-label": `Ver el bloque ${b.numero}` },
      el("div", { class: "b-cab" }, el("b", {}, i === 0 ? "Génesis" : `Bloque #${b.numero}`), el("small", {}, hora(b.fecha))),
      el("div", { class: "h" }, el("span", {}, "Huella"), el("code", {}, corto(b.hash))),
      el("div", { class: "h" + (x.enlaceOk ? "" : " roto") }, el("span", {}, "Anterior"), el("code", {}, corto(b.anterior))),
      el("div", { class: "h" }, el("span", {}, "Validó"), el("em", {}, b.validador)),
      b.txs.map((tx) => { const t = txTexto(tx); return el("div", { class: "tx " + tx.estado }, `${t.icono} ${t.texto}`, tx.estado === "revertida" ? el("small", {}, "❌ Rechazada: " + tx.motivo) : null); }),
      mal ? el("div", { class: "alerta" }, !x.huellaOk ? "❌ La huella no coincide con el contenido" : !x.enlaceOk ? "❌ No encaja con el bloque anterior" : "❌ Distinto a la copia de la mayoría") : null));
  });
  caja.replaceChildren(...hijos);
  // Muestra el primer bloque con problemas (si lo hay); si no, el más reciente
  const malo = caja.querySelector(".bloque.mal");
  caja.scrollLeft = malo ? caja.scrollLeft + malo.getBoundingClientRect().left - caja.getBoundingClientRect().left - 40 : caja.scrollWidth;
}
function pintarCadena() {
  const nodo = E.nodos.find((n) => n.id === E.vista) || E.nodos[1];
  $("vistas").replaceChildren(...E.nodos.map((n) => {
    const ok = analizar(n).deAcuerdo;
    return el("button", { type: "button", class: "chip" + (n.id === nodo.id ? " on" : "") + (ok ? "" : " mal"), "aria-pressed": String(n.id === nodo.id),
      onclick: () => { E.vista = n.id; pintarCadena(); } }, `${ok ? "" : "❌ "}${n.icono} ${n.nombre}`);
  }));
  dibujarCadena($("bloques"), nodo);
  $("cadena-total").textContent = `${E.cadena.length} bloques · último: ${corto(E.cadena.at(-1).hash)}`;
}
function pintarRegistro() {
  $("registro").replaceChildren(...(E.registro.length ? E.registro.slice(0, 80).map((r) =>
    el("li", { class: r.tipo }, el("span", { class: "ico" }, r.icono), el("div", {}, el("small", {}, hora(r.fecha)), el("p", {}, r.texto))))
    : [el("li", { class: "info" }, el("span", { class: "ico" }, "📭"), el("div", {}, el("p", {}, "Aquí aparecerá todo lo que pase, incluidos los intentos de trampa.")))]));
}

/* ───────── pestañas, tema y pantalla completa ───────── */
function mostrarPestana() {
  const id = (location.hash || "#simulacion").slice(1);
  const valida = ["simulacion", "contrato", "guia"].includes(id) ? id : "simulacion";
  for (const s of document.querySelectorAll("[data-panel]")) s.hidden = s.dataset.panel !== valida;
  for (const a of document.querySelectorAll(".pestanas a")) a.setAttribute("aria-current", a.getAttribute("href") === "#" + valida ? "page" : "false");
}
addEventListener("hashchange", () => { mostrarPestana(); scrollTo(0, 0); });
function aplicarTema(t) {
  document.documentElement.dataset.theme = t;
  $("btn-tema").textContent = t === "light" ? "🌙 Oscuro" : "☀️ Claro";
}
$("btn-tema").onclick = () => {
  const t = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  aplicarTema(t);
  try { localStorage.setItem("simb_tema", t === "light" ? "claro" : "oscuro"); } catch { /* sin almacenamiento */ }
};
$("btn-pantalla").onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {});
$("btn-reiniciar").onclick = () => { if (confirm("¿Empezar una simulación nueva? Se borra todo lo de esta.")) { nuevoEstado(); pintar(); } };
$("dlg-cerrar").onclick = () => dlg().close();
dlg().addEventListener("close", () => {
  const al = E.nodos.find((n) => n.id === "alcaldia");
  if (!analizar(al).deAcuerdo) { sincronizar(al); E.vista = "contraloria"; }
  pintar();
});
$("btn-imprimir")?.addEventListener("click", () => print());

try { aplicarTema(localStorage.getItem("simb_tema") === "claro" ? "light" : "dark"); } catch { aplicarTema("dark"); }
mostrarPestana();
nuevoEstado();
pintar();
document.body.classList.add("listo");

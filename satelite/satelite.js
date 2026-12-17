// Satélite: compara un sitio entre dos años y mide agua con radar. Requiere sesión de Supabase;
// la API decide quién tiene acceso.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";
import { CONFIG } from "../config.js";
import { SATELITE_API } from "./config.js";

const $ = (s) => document.querySelector(s);
const sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ANIO_ACTUAL = new Date().getFullYear();
let correoSesion = "";
let lugar = null, mapaA = null, mapaB = null, capaA = null, capaB = null, aguaA = null, aguaB = null, sincronizando = false;

function mostrar(id) { for (const s of ["cargando", "login", "app"]) $("#" + s).classList.toggle("oculto", s !== id); }

async function api(ruta, params) {
  const { data } = await sb.auth.getSession();
  if (!data.session) throw new Error("Tu sesión venció. Vuelve a entrar.");
  const r = await fetch(`${SATELITE_API}${ruta}?${new URLSearchParams(params)}`, { headers: { Authorization: "Bearer " + data.session.access_token } });
  let j = {};
  try { j = await r.json(); } catch { /* sin cuerpo */ }
  if (!r.ok) {
    const m = { 401: "Tu sesión venció. Vuelve a entrar.", 403: `La cuenta ${correoSesion || "con la que entraste"} no tiene acceso. Pulsa «Salir» y entra con la cuenta autorizada.`, 503: "Earth Engine aún no está habilitado para este proyecto." }[r.status];
    throw new Error(m || (typeof j.detail === "string" ? j.detail : `Error ${r.status}`));
  }
  return j;
}

function iniciarMapas() {
  if (mapaA) return;
  const base = () => L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" });
  mapaA = L.map("mapaA").setView([4.6, -74.1], 5); base().addTo(mapaA);
  mapaB = L.map("mapaB").setView([4.6, -74.1], 5); base().addTo(mapaB);
  const sync = (o, d) => o.on("move", () => {
    if (sincronizando) return;
    sincronizando = true; d.setView(o.getCenter(), o.getZoom(), { animate: false }); sincronizando = false;
  });
  sync(mapaA, mapaB); sync(mapaB, mapaA);
}

function llenarAnios() {
  for (const [id, def] of [["#anioA", 2005], ["#anioB", ANIO_ACTUAL - 1]]) {
    $(id).innerHTML = "";
    for (let a = ANIO_ACTUAL; a >= 1985; a--) $(id).add(new Option(a, a, false, a === def));
  }
  const hoy = new Date(), fmt = (d) => d.toISOString().slice(0, 10);
  const hace = (m) => { const d = new Date(hoy); d.setMonth(d.getMonth() - m); return d; };
  $("#a-desde1").value = fmt(hace(12)); $("#a-hasta1").value = fmt(hace(10));
  $("#a-desde2").value = fmt(hace(4)); $("#a-hasta2").value = fmt(hace(2));
}

async function resolverLugar(texto) {
  const m = texto.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)$/);
  if (m) return { lat: +m[1], lon: +m[2], nombre: `${m[1]}, ${m[2]}` };
  const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(texto));
  const j = await r.json();
  if (!j.length) throw new Error("No encontré ese lugar. Prueba con coordenadas: lat, lon");
  return { lat: +j[0].lat, lon: +j[0].lon, nombre: j[0].display_name.split(",").slice(0, 3).join(",") };
}

function poner(mapa, anterior, url, zmax = 16) {
  if (anterior) mapa.removeLayer(anterior);
  // Más allá de la resolución real del satélite solo se amplía la última tesela (no hay más detalle).
  return url ? L.tileLayer(url, { maxZoom: 19, maxNativeZoom: zmax, opacity: 1 }).addTo(mapa) : null;
}

$("#f-lugar").addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = $("#q").value.trim();
  if (!q) { $("#estado").textContent = "Escribe un lugar o coordenadas."; return; }
  $("#b-ver").disabled = true; $("#estado").textContent = "Buscando imágenes…";
  try {
    lugar = await resolverLugar(q);
    const base = { lat: lugar.lat, lon: lugar.lon, capa: $("#capa").value, radio_km: $("#radio").value };
    const [a, b] = [$("#anioA").value, $("#anioB").value];
    const [ra, rb] = await Promise.all([api("/v1/imagen", { ...base, anio: a }), api("/v1/imagen", { ...base, anio: b })]);
    mapaA.setView([lugar.lat, lugar.lon], 14);
    capaA = poner(mapaA, capaA, ra.tiles, ra.zoom_max); capaB = poner(mapaB, capaB, rb.tiles, rb.zoom_max);
    $("#rotA").textContent = `${a} · ${ra.fuente} · ${ra.imagenes} imágenes`;
    $("#rotB").textContent = `${b} · ${rb.fuente} · ${rb.imagenes} imágenes`;
    $("#estado").textContent = `${lugar.nombre}` + (!ra.tiles || !rb.tiles ? " · algún año no tiene imágenes en esta zona" : "");
  } catch (err) { $("#estado").textContent = err.message; }
  finally { $("#b-ver").disabled = false; }
});

$("#f-agua").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!lugar) { $("#agua-res").textContent = "Primero elige un lugar arriba y pulsa «Ver»."; return; }
  $("#b-agua").disabled = true; $("#agua-res").textContent = "Midiendo agua…";
  try {
    const p = (d, h) => ({ lat: lugar.lat, lon: lugar.lon, radio_km: $("#radio").value, desde: $(d).value, hasta: $(h).value });
    const [r1, r2] = await Promise.all([api("/v1/agua", p("#a-desde1", "#a-hasta1")), api("/v1/agua", p("#a-desde2", "#a-hasta2"))]);
    aguaA = poner(mapaA, aguaA, r1.tiles, 15); aguaB = poner(mapaB, aguaB, r2.tiles, 15);
    const fila = (n, r) => r.tiles ? `<tr><td>${n}</td><td>${r.imagenes}</td><td>${r.agua_ha} ha</td><td>${(100 * r.agua_ha / r.total_ha).toFixed(1)} %</td><td>${r.permanente_ha} ha</td></tr>` : `<tr><td>${n}</td><td colspan="4">Sin imágenes de radar en ese periodo</td></tr>`;
    let dif = "";
    if (r1.tiles && r2.tiles) { const d = r2.agua_ha - r1.agua_ha; dif = `<p>Diferencia entre periodos: <strong>${d >= 0 ? "+" : ""}${d.toFixed(1)} ha</strong> de agua (periodo 2 menos periodo 1). Agua permanente conocida de la zona: ${r2.permanente_ha} ha.</p>`; }
    $("#agua-res").innerHTML = `<table><tr><th>Periodo</th><th>Imágenes</th><th>Agua detectada</th><th>% de la zona</th><th>Agua permanente</th></tr>${fila("1", r1)}${fila("2", r2)}</table>${dif}`;
  } catch (err) { $("#agua-res").textContent = err.message; }
  finally { $("#b-agua").disabled = false; }
});

$("#b-google").addEventListener("click", async () => {
  $("#l-error").textContent = "";
  const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: "select_account" } } });
  if (error) $("#l-error").textContent = error.message;
});
$("#b-salir").addEventListener("click", async () => { await sb.auth.signOut({ scope: "local" }); mostrar("login"); });

function entrar(sesion) { correoSesion = sesion?.user?.email || ""; $("#cuenta").textContent = correoSesion ? "Sesión: " + correoSesion : ""; if (sesion) { mostrar("app"); iniciarMapas(); setTimeout(() => { mapaA.invalidateSize(); mapaB.invalidateSize(); }, 50); } else mostrar("login"); }
sb.auth.onAuthStateChange((_ev, sesion) => entrar(sesion));
llenarAnios();
const { data } = await sb.auth.getSession();
entrar(data.session);

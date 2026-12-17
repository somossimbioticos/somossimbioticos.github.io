// Moondream 0.5B: cliente web. Requiere sesión de Supabase; la API decide quién tiene acceso.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";
import { CONFIG } from "../config.js";
import { MOONDREAM_API } from "./config.js";

const $ = (s) => document.querySelector(s);
const sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const MAX = 5 * 1024 * 1024;
const TIPOS = ["image/jpeg", "image/png", "image/webp"];
let archivo = null;

function mostrar(id) {
  for (const s of ["cargando", "login", "app"]) $("#" + s).classList.toggle("oculto", s !== id);
}

async function token() {
  const { data } = await sb.auth.getSession();
  if (!data.session) throw new Error("Tu sesión venció. Vuelve a entrar.");
  return data.session.access_token;
}

function errorDeApi(status, detalle) {
  if (status === 401) return "Tu sesión venció. Vuelve a entrar.";
  if (status === 403) return "Esta cuenta no tiene acceso a este servicio.";
  if (status === 413) return "La imagen supera 5 MB.";
  if (status === 415) return "Formato no válido. Usa JPG, PNG o WEBP.";
  if (status === 503) return "El modelo está arrancando. Intenta de nuevo en unos segundos.";
  return detalle || `Error ${status}`;
}

function modoActual() {
  return document.querySelector("input[name=modo]:checked").value;
}

function actualizarFormulario() {
  const pregunta = modoActual() === "pregunta";
  $("#pregunta-caja").classList.toggle("oculto", !pregunta);
  $("#b-enviar").disabled = !archivo || (pregunta && !$("#pregunta").value.trim());
}

$("#archivo").addEventListener("change", (e) => {
  const f = e.target.files[0];
  $("#estado").textContent = "";
  if (!f) return;
  if (!TIPOS.includes(f.type)) { $("#estado").textContent = "Formato no válido. Usa JPG, PNG o WEBP."; return; }
  if (f.size > MAX) { $("#estado").textContent = "La imagen supera 5 MB."; return; }
  archivo = f;
  const url = URL.createObjectURL(f);
  $("#vista").src = url;
  $("#vista").classList.remove("oculto");
  $("#zona-texto").classList.add("oculto");
  actualizarFormulario();
});
document.querySelectorAll("input[name=modo]").forEach((r) => r.addEventListener("change", actualizarFormulario));
$("#pregunta").addEventListener("input", actualizarFormulario);

$("#f-analisis").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!archivo) return;
  const modo = modoActual();
  const pregunta = $("#pregunta").value.trim();
  const datos = new FormData();
  datos.append("imagen", archivo);
  let ruta;
  if (modo === "pregunta") { ruta = "/v1/preguntar"; datos.append("pregunta", pregunta); }
  else { ruta = "/v1/describir"; datos.append("corto", modo === "corto" ? "true" : "false"); }

  $("#b-enviar").disabled = true;
  $("#resultado").classList.add("oculto");
  $("#estado").textContent = "Analizando… (puede tardar un poco en CPU)";
  try {
    const r = await fetch(MOONDREAM_API + ruta, {
      method: "POST",
      headers: { Authorization: "Bearer " + (await token()) },
      body: datos,
    });
    let json = {};
    try { json = await r.json(); } catch { /* sin cuerpo */ }
    if (!r.ok) throw new Error(errorDeApi(r.status, typeof json.detail === "string" ? json.detail : ""));
    $("#respuesta").textContent = json.respuesta || "(sin respuesta)";
    $("#resultado").classList.remove("oculto");
    $("#estado").textContent = "Listo.";
  } catch (err) {
    $("#estado").textContent = err.message;
  } finally {
    actualizarFormulario();
  }
});

$("#b-copiar").addEventListener("click", async () => {
  await navigator.clipboard.writeText($("#respuesta").textContent);
  $("#estado").textContent = "Copiado.";
});

$("#b-google").addEventListener("click", async () => {
  $("#l-error").textContent = "";
  const { error } = await sb.auth.signInWithOAuth({ provider: "google",
    options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: "select_account" } } });
  if (error) $("#l-error").textContent = error.message;
});

$("#b-salir").addEventListener("click", async () => {
  await sb.auth.signOut({ scope: "local" });
  mostrar("login");
});

sb.auth.onAuthStateChange((_evento, sesion) => {
  mostrar(sesion ? "app" : "login");
});

const { data } = await sb.auth.getSession();
mostrar(data.session ? "app" : "login");

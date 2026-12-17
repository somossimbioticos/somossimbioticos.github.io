// Escuela de voluntarios: guarda las respuestas en Supabase (la tabla solo permite insertar;
// leerlas solo puede la cuenta del coordinador, por política RLS).
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";
import { CONFIG } from "../config.js";
import { CURSOS } from "./cursos.js";

const sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY, { auth: { persistSession: false } });
const $ = (s) => document.querySelector(s);
for (const c of CURSOS) { const li = document.createElement("li"); li.textContent = c; $("#cursos").append(li); }

function aviso(el, texto, tipo) { el.textContent = texto; el.className = "msg " + tipo; }
const limpio = (v) => String(v ?? "").trim();

$("#f").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(e.target), msg = $("#msg");
  const d = {
    tipo: "voluntario", nombre: limpio(f.get("nombre")), ciudad_barrio: limpio(f.get("ciudad_barrio")) || null,
    oficio: limpio(f.get("oficio")) || null, tema: limpio(f.get("tema")), modalidad: f.get("modalidad"),
    disponibilidad: limpio(f.get("disponibilidad")) || null, contacto: limpio(f.get("contacto")), autoriza_datos: f.get("autoriza") === "on",
  };
  if (d.nombre.length < 2 || !d.tema || d.contacto.length < 5) return aviso(msg, "Completa nombre, tema y contacto.", "error");
  if (!d.autoriza_datos) return aviso(msg, "Para enviar, marca la autorización de datos.", "error");
  e.target.querySelector("button").disabled = true;
  const { error } = await sb.from("escuela_voluntarios").insert(d);
  e.target.querySelector("button").disabled = false;
  if (error) return aviso(msg, "No se pudo enviar. Intenta de nuevo en un momento.", "error");
  e.target.reset();
  aviso(msg, "¡Gracias! Recibimos tu propuesta. Te contactaremos para organizar el curso.", "ok");
});

$("#fb").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(e.target), msg = $("#msgb");
  const d = { tipo: "borrado", nombre: limpio(f.get("nombre")), contacto: limpio(f.get("contacto")), tema: "Solicitud de borrado de datos", autoriza_datos: true };
  if (d.nombre.length < 2 || d.contacto.length < 5) return aviso(msg, "Escribe tu nombre y el contacto que usaste.", "error");
  const { error } = await sb.from("escuela_voluntarios").insert(d);
  if (error) return aviso(msg, "No se pudo enviar. Intenta de nuevo en un momento.", "error");
  e.target.reset();
  aviso(msg, "Recibimos tu solicitud. Borraremos tus datos y te confirmaremos.", "ok");
});

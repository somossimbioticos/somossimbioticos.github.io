// Vista del coordinador. La base de datos solo entrega filas a la cuenta autorizada (RLS);
// cualquier otra cuenta ve la tabla vacía.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";
import { CONFIG } from "../config.js";

const sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY, { auth: { persistSession: true } });
const $ = (s) => document.querySelector(s);
const td = (t) => { const c = document.createElement("td"); c.textContent = t ?? ""; return c; };

async function cargar() {
  const { data: { session } } = await sb.auth.getSession();
  $("#entrar").hidden = !!session; $("#salir").hidden = !session;
  if (!session) { $("#estado").textContent = "Solo para la coordinación."; return; }
  const { data, error } = await sb.from("escuela_voluntarios").select("*").order("creado", { ascending: false });
  if (error) { $("#estado").textContent = "No se pudieron cargar las respuestas."; return; }
  $("#estado").textContent = data.length ? `${data.length} respuestas · sesión: ${session.user.email}` : `Sin respuestas visibles para ${session.user.email}.`;
  const t = $("#tabla"); t.innerHTML = "";
  const h = document.createElement("tr");
  for (const n of ["Fecha", "Tipo", "Nombre", "Ciudad/barrio", "Oficio", "Tema", "Modalidad", "Disponibilidad", "Contacto"]) { const th = document.createElement("th"); th.textContent = n; h.append(th); }
  t.append(h);
  for (const r of data) {
    const tr = document.createElement("tr");
    tr.append(td(new Date(r.creado).toLocaleString("es-CO")), td(r.tipo === "borrado" ? "PEDIR BORRADO" : "voluntario"), td(r.nombre), td(r.ciudad_barrio), td(r.oficio), td(r.tema), td(r.modalidad), td(r.disponibilidad), td(r.contacto));
    t.append(tr);
  }
  $("#caja").hidden = !data.length;
}
$("#entrar").addEventListener("click", () => sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: "select_account" } } }));
$("#salir").addEventListener("click", async () => { await sb.auth.signOut({ scope: "local" }); cargar(); });
sb.auth.onAuthStateChange(() => cargar());
cargar();

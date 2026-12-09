/* Pantalla completa de los mapas de Santander.
   El botón de Google solo agranda el mapa y deja afuera la leyenda, el recuadro flotante y la ficha. Este botón lleva TODA la caja
   del mapa (#mapa-caja) a pantalla completa. En el iPhone, que no deja poner una página en pantalla completa, el mapa ocupa la ventana.
   En pantalla completa, al tocar un puesto o un municipio sale la ficha (como en el celular) y arriba aparece un botón para volver
   (repite el botón «← Volver…» del resumen, que queda fuera de la pantalla). */
const TRAZO = { abrir: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5", salir: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" };

export function pantallaCompleta(mapa, caja, alCambiar) {
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const pedir = caja.requestFullscreen || caja.webkitRequestFullscreen;
  const boton = document.createElement("button"), volver = document.createElement("button");
  boton.type = volver.type = "button"; boton.className = "pc-boton"; volver.className = "pc-volver"; volver.hidden = true;
  let activa = false;

  function pintarBoton() {
    boton.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${activa ? TRAZO.salir : TRAZO.abrir}"/></svg>`;
    boton.title = activa ? "Salir de pantalla completa" : "Pantalla completa (con leyenda y fichas)";
    boton.setAttribute("aria-label", activa ? "Salir de pantalla completa" : "Pantalla completa");
  }
  function actualizar() {
    const v = document.getElementById("volver");
    volver.hidden = !activa || !v;
    if (v) volver.textContent = v.textContent.trim();
  }
  function poner(si) {
    if (si === activa) return;
    activa = si;
    caja.classList.toggle("completa", si);
    document.documentElement.classList.toggle("con-completa", si);
    pintarBoton(); alCambiar(si); actualizar();
  }
  function salir() {
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    poner(false);
  }
  boton.onclick = async () => {
    if (activa) return salir();
    poner(true);
    if (pedir) { try { await pedir.call(caja); } catch { /* sin pantalla completa del navegador: el mapa queda ocupando la ventana */ } }
  };
  volver.onclick = () => document.getElementById("volver")?.click();
  const cambio = () => { if (!fsEl() && activa) poner(false); };          // salió con Esc o con el gesto del sistema
  document.addEventListener("fullscreenchange", cambio);
  document.addEventListener("webkitfullscreenchange", cambio);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && activa && !fsEl()) poner(false); });

  pintarBoton();
  mapa.controls[google.maps.ControlPosition.RIGHT_TOP].push(boton);
  mapa.controls[google.maps.ControlPosition.TOP_CENTER].push(volver);
  return {
    activa: () => activa,
    salir,
    actualizar,
    /* Ir a una parte de la página (detalle, resumen): primero se sale de la pantalla completa */
    ir(el) {
      if (!activa) return el.scrollIntoView({ behavior: "smooth", block: "start" });
      salir(); setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 400);
    },
  };
}

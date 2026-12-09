/* Bienvenida de Somos Simbióticos: aparece al abrir la página, con logo y redes sociales. Iconos: Simple Icons (CC0). */
(() => {
  const REDES = [{"k": "instagram", "n": "Instagram", "u": "@somossimbioticos", "url": "https://www.instagram.com/somossimbioticos/", "c": "#E4405F", "d": "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"}, {"k": "tiktok", "n": "TikTok", "u": "@somossimbioticos", "url": "https://www.tiktok.com/@somossimbioticos", "c": "#000000", "d": "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"}, {"k": "youtube", "n": "YouTube", "u": "@somossimbioticos", "url": "https://www.youtube.com/@somossimbioticos", "c": "#FF0000", "d": "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"}, {"k": "x", "n": "X", "u": "@somossimbios", "url": "https://x.com/somossimbios", "c": "#000000", "d": "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"}, {"k": "facebook", "n": "Facebook", "u": "Somos Simbióticos", "url": "https://www.facebook.com/profile.php?id=61590906740355", "c": "#0866FF", "d": "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"}];
  const css = `
  .ss-velo { position: fixed; inset: 0; background: rgba(10, 14, 20, .62); display: grid; place-items: center; z-index: 9999; padding: 16px; animation: ss-in .25s ease; }
  .ss-caja { background: #fff; color: #191919; border-radius: 18px; max-width: 430px; width: 100%; padding: 26px 24px 20px; text-align: center; box-shadow: 0 20px 60px rgba(0,0,0,.35); font: 15px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; position: relative; max-height: calc(100vh - 32px); overflow: auto; }
  .ss-caja img.ss-logo { width: 96px; height: 96px; display: block; margin: 0 auto 10px; }
  .ss-caja h2 { margin: 0 0 6px; font-size: 21px; }
  .ss-caja p { margin: 0 0 16px; color: #555; }
  .ss-redes { display: grid; gap: 8px; margin: 0 0 18px; text-align: left; }
  .ss-red { display: flex; align-items: center; gap: 12px; padding: 9px 12px; border: 1px solid #e7e7e7; border-radius: 12px; color: #191919; text-decoration: none; transition: background .15s, border-color .15s; }
  .ss-red:hover, .ss-red:focus-visible { background: #f6f8fb; border-color: #c2c2c2; outline: none; }
  .ss-red svg { width: 24px; height: 24px; flex: none; }
  .ss-red b { display: block; font-size: 14px; }
  .ss-red small { color: #666; font-size: 13px; }
  .ss-red .ss-ir { margin-left: auto; color: #999; font-size: 18px; }
  .ss-entrar { font: inherit; font-weight: 600; border: 0; border-radius: 12px; padding: 12px 18px; width: 100%; background: #191919; color: #fff; cursor: pointer; }
  .ss-x { position: absolute; top: 10px; right: 12px; border: 0; background: none; font-size: 22px; color: #888; cursor: pointer; line-height: 1; padding: 4px; }
  .ss-chip { position: fixed; right: 14px; bottom: 14px; z-index: 9998; display: flex; align-items: center; gap: 8px; background: #fff; color: #191919; border: 1px solid #e0e0e0; border-radius: 999px; padding: 6px 12px 6px 6px; font: 600 13px system-ui, sans-serif; box-shadow: 0 4px 14px rgba(0,0,0,.12); cursor: pointer; }
  .ss-chip img { width: 26px; height: 26px; }
  .ss-chip.ss-en-pie { position: static; display: inline-flex; margin: 0; box-shadow: none; padding: 6px 14px 6px 6px; }
  .ss-chip.ss-en-pie span { display: inline !important; }
  @keyframes ss-in { from { opacity: 0 } to { opacity: 1 } }
  @media (max-width: 600px) { .ss-chip span { display: none; } .ss-chip { padding: 6px; } }`;
  const st = document.createElement("style"); st.textContent = css; document.head.append(st);
  const icono = (r) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="${r.c}" d="${r.d}"/></svg>`;
  let velo = null;
  function abrir() {
    if (velo) return;
    velo = document.createElement("div");
    velo.className = "ss-velo";
    velo.innerHTML = `<div class="ss-caja" role="dialog" aria-modal="true" aria-labelledby="ss-titulo">
      <button class="ss-x" aria-label="Cerrar">×</button>
      <img class="ss-logo" src="/logo.svg" alt="Logo de Somos Simbióticos">
      <h2 id="ss-titulo">Esta web fue hecha por Somos Simbióticos</h2>
      <p>Si te sirve, apóyanos siguiéndonos en nuestras redes sociales 💚</p>
      <div class="ss-redes">${REDES.map((r) => `<a class="ss-red" href="${r.url}" target="_blank" rel="noopener">${icono(r)}<span><b>${r.n}</b><small>${r.u}</small></span><span class="ss-ir">›</span></a>`).join("")}</div>
      <button class="ss-entrar">Ver el mapa</button>
    </div>`;
    const cerrar = () => { velo.remove(); velo = null; document.removeEventListener("keydown", tecla); };
    const tecla = (e) => { if (e.key === "Escape") cerrar(); };
    velo.addEventListener("click", (e) => { if (e.target === velo) cerrar(); });
    velo.querySelector(".ss-x").onclick = cerrar;
    velo.querySelector(".ss-entrar").onclick = cerrar;
    document.addEventListener("keydown", tecla);
    document.body.append(velo);
    velo.querySelector(".ss-entrar").focus();
  }
  function iniciar() {
    const chip = document.createElement("button");
    chip.className = "ss-chip"; chip.type = "button"; chip.title = "Hecho por Somos Simbióticos · síguenos";
    chip.innerHTML = `<img src="/logo.svg" alt=""><span>Somos Simbióticos</span>`;
    chip.onclick = abrir;
    const pie = document.querySelector("footer");
    if (pie && matchMedia("(max-width: 900px)").matches) {   // celular: al final de la página, para no tapar el mapa
      chip.classList.add("ss-en-pie"); chip.querySelector("span").textContent = "Hecho por Somos Simbióticos · Síguenos";
      const caja = document.createElement("div"); caja.style.cssText = "padding: 0 16px 28px"; caja.append(chip); pie.after(caja);
    } else document.body.append(chip);
    abrir();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();

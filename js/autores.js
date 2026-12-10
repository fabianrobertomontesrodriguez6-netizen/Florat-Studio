// ===== AUTORES: actualiza las tarjetas desde data/autores.json =====
// El HTML ya trae el contenido real: si el JSON no carga (sin red, o abriendo el archivo con file://), la página
// se queda como está, sin mensajes de error para el visitante.
// Seguridad: todo se pinta con textContent / setAttribute (nunca innerHTML con datos), y solo se aceptan
// enlaces https y rutas de imagen del propio sitio o https.
(() => {
  const JSON_URL = "data/autores.json";

  const $ = (id) => document.getElementById(id);

  function urlSegura(valor, { permitirRelativa = false } = {}) {
    const v = String(valor || "").trim();
    if (!v) return null;
    if (permitirRelativa && /^(\.\/)?[\w\-./]+$/.test(v) && !v.includes("..")) return v;
    try {
      const u = new URL(v);
      return u.protocol === "https:" ? u.href : null;
    } catch {
      return null;
    }
  }

  function texto(el, valor) {
    if (el && typeof valor === "string" && valor.trim()) el.textContent = valor.trim();
  }

  // Si una foto no carga, se ve la inicial en su lugar (sin onerror en línea: la CSP no lo permitiría).
  function activarRespaldoAvatar(img) {
    img.addEventListener("error", () => {
      const avatar = img.parentElement;
      if (avatar) avatar.textContent = img.dataset.inicial || "?";
    }, { once: true });
  }

  function crearTarjeta(autor) {
    const nombre = String(autor.nombre || "").trim();
    if (!nombre) return null;

    const card = document.createElement("article");
    card.className = "autor-card";

    const avatar = document.createElement("div");
    avatar.className = "autor-avatar";
    const inicial = nombre.charAt(0).toUpperCase();
    const foto = urlSegura(autor.avatar, { permitirRelativa: true });
    if (foto) {
      const img = document.createElement("img");
      img.src = foto;
      img.alt = `Foto de ${nombre}`;
      img.width = 96;
      img.height = 96;
      img.loading = "lazy";
      img.dataset.inicial = inicial;
      activarRespaldoAvatar(img);
      avatar.appendChild(img);
    } else {
      avatar.textContent = inicial;
    }

    const h = document.createElement("h2");
    h.className = "autor-nombre";
    h.textContent = nombre;

    const rol = document.createElement("p");
    rol.className = "autor-rol";
    rol.textContent = String(autor.rol || "").trim();

    const social = document.createElement("div");
    social.className = "autor-social";
    (Array.isArray(autor.social) ? autor.social : []).forEach((s) => {
      const url = urlSegura(s && s.url);
      const etiqueta = String((s && s.label) || "").trim();
      if (!url || !etiqueta) return;   // sin enlaces vacíos ni «#»
      const a = document.createElement("a");
      a.className = "social-link";
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = etiqueta;
      social.appendChild(a);
    });

    card.append(avatar, h, rol);
    if (social.children.length) card.appendChild(social);
    return card;
  }

  async function cargar() {
    document.querySelectorAll(".autor-avatar img").forEach(activarRespaldoAvatar);

    let datos;
    try {
      const r = await fetch(JSON_URL, { cache: "no-cache" });
      if (!r.ok) return;
      datos = await r.json();
    } catch {
      return;   // se queda el contenido del HTML
    }

    const s = datos && typeof datos.section === "object" ? datos.section : {};
    texto($("autores-eyebrow"), s.eyebrow);
    texto($("autores-title"), s.title);
    texto($("autores-lead"), s.subhead);

    const grid = $("autores-grid");
    const tarjetas = (Array.isArray(datos && datos.autores) ? datos.autores : []).map(crearTarjeta).filter(Boolean);
    if (grid && tarjetas.length) grid.replaceChildren(...tarjetas);
  }

  cargar();
})();

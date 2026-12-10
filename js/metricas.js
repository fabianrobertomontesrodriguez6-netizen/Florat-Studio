// ===== Métricas: descargas (GitHub) + me gusta / no me gusta (Supabase) =====
// Las descargas salen del contador que GitHub lleva de cada archivo de las
// releases (suma de todas las versiones). Los votos se guardan en Supabase:
// ver supabase/votos.sql y el README (sección "Likes y descargas").
//
// Para activar los votos, rellena estas dos constantes con los datos de
// Supabase → Project Settings → API. La clave "anon"/"publishable" es pública
// por diseño (solo puede llamar a las funciones votar y conteo_votos).
const FLORAT_SUPABASE_URL = "https://nvitjespdysksrvtpwtm.supabase.co";
const FLORAT_SUPABASE_KEY = "sb_publishable_v2jesZHkh5-l1pf-j3GxMw_JYxZWVXf";

const FLORAT_DESCARGAS_CACHE_KEY = "florat-descargas-cache-v1";
const FLORAT_DESCARGAS_CACHE_TTL = 5 * 60 * 1000;
const FLORAT_CLIENTE_KEY = "florat-cliente-id";
const FLORAT_MIS_VOTOS_KEY = "florat-mis-votos";
const floratDescargasPeticiones = new Map();

const floratVotosActivos = () => Boolean(FLORAT_SUPABASE_URL && FLORAT_SUPABASE_KEY);
const floratFormatoNumero = new Intl.NumberFormat("es-ES");

function floratEscapar(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

function floratLeerJson(almacen, clave) {
  try { return JSON.parse(almacen.getItem(clave)) || {}; } catch { return {}; }
}

function floratGuardarJson(almacen, clave, valor) {
  try { almacen.setItem(clave, JSON.stringify(valor)); } catch { /* sin almacenamiento */ }
}

// Identificador anónimo de este navegador: 1 voto por navegador y proyecto.
function floratClienteId() {
  let id = null;
  try { id = localStorage.getItem(FLORAT_CLIENTE_KEY); } catch { /* sin localStorage */ }
  if (!id) {
    id = (crypto.randomUUID && crypto.randomUUID()) ||
      "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c =>
        (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
    try { localStorage.setItem(FLORAT_CLIENTE_KEY, id); } catch { /* sin localStorage */ }
  }
  return id;
}

// ---------- Descargas (GitHub Releases) ----------

// Archivos que no son descargas reales (sumas de verificación, firmas…).
function floratEsArchivoDescargable(nombre) {
  return !/(sha\d*sums?|checksums?)|\.(txt|sig|asc|sha\d*)$/i.test(nombre);
}

async function floratDescargasRepo(repo) {
  const cache = floratLeerJson(sessionStorage, FLORAT_DESCARGAS_CACHE_KEY);
  const guardado = cache[repo];
  if (guardado && Date.now() - guardado.fecha < FLORAT_DESCARGAS_CACHE_TTL) return guardado.total;

  if (!floratDescargasPeticiones.has(repo)) {
    floratDescargasPeticiones.set(repo, (async () => {
      const respuesta = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, {
        headers: { Accept: "application/vnd.github+json" }
      });
      if (!respuesta.ok) throw new Error(`GitHub respondió ${respuesta.status} para ${repo}`);
      const releases = await respuesta.json();
      let total = 0;
      for (const release of releases) {
        for (const archivo of release.assets || []) {
          if (floratEsArchivoDescargable(archivo.name)) total += archivo.download_count || 0;
        }
      }
      const nuevoCache = floratLeerJson(sessionStorage, FLORAT_DESCARGAS_CACHE_KEY);
      nuevoCache[repo] = { fecha: Date.now(), total };
      floratGuardarJson(sessionStorage, FLORAT_DESCARGAS_CACHE_KEY, nuevoCache);
      return total;
    })().finally(() => floratDescargasPeticiones.delete(repo)));
  }
  return floratDescargasPeticiones.get(repo);
}

function floratReposDeItem(item) {
  const enlaces = Array.isArray(item.enlaces) ? item.enlaces : [];
  return [...new Set(enlaces.map(e => (e.repo || "").trim()).filter(Boolean))];
}

// ---------- Votos (Supabase) ----------

async function floratRpc(funcion, cuerpo) {
  const cabeceras = { apikey: FLORAT_SUPABASE_KEY, "Content-Type": "application/json" };
  // Las claves antiguas (JWT "eyJ…") también van en Authorization; las nuevas "sb_publishable_…" no.
  if (FLORAT_SUPABASE_KEY.startsWith("eyJ")) cabeceras.Authorization = `Bearer ${FLORAT_SUPABASE_KEY}`;
  const respuesta = await fetch(`${FLORAT_SUPABASE_URL.replace(/\/$/, "")}/rest/v1/rpc/${funcion}`, {
    method: "POST",
    headers: cabeceras,
    body: JSON.stringify(cuerpo)
  });
  if (!respuesta.ok) throw new Error(`Supabase respondió ${respuesta.status} en ${funcion}`);
  return respuesta.json();
}

function floratMisVotos() {
  return floratLeerJson(localStorage, FLORAT_MIS_VOTOS_KEY);
}

function floratPintarVotos(bloque, likes, dislikes, miVoto) {
  const like = bloque.querySelector('[data-voto="1"]');
  const dislike = bloque.querySelector('[data-voto="-1"]');
  if (!like || !dislike) return;
  like.querySelector(".metricas-num").textContent = floratFormatoNumero.format(Math.max(0, likes));
  dislike.querySelector(".metricas-num").textContent = floratFormatoNumero.format(Math.max(0, dislikes));
  like.setAttribute("aria-pressed", String(miVoto === 1));
  dislike.setAttribute("aria-pressed", String(miVoto === -1));
  bloque.dataset.likes = likes;
  bloque.dataset.dislikes = dislikes;
}

async function floratVotar(bloque, valorPulsado) {
  const item = bloque.dataset.metricasItem;
  const misVotos = floratMisVotos();
  const anterior = misVotos[item] || 0;
  const nuevo = anterior === valorPulsado ? 0 : valorPulsado; // pulsar otra vez = quitar el voto

  // Actualización inmediata en pantalla; luego se corrige con la respuesta del servidor.
  let likes = Number(bloque.dataset.likes || 0);
  let dislikes = Number(bloque.dataset.dislikes || 0);
  if (anterior === 1) likes--; if (anterior === -1) dislikes--;
  if (nuevo === 1) likes++; if (nuevo === -1) dislikes++;
  floratPintarVotos(bloque, likes, dislikes, nuevo);
  bloque.querySelectorAll("[data-voto]").forEach(b => { b.disabled = true; });

  try {
    const resultado = await floratRpc("votar", { p_item: item, p_cliente: floratClienteId(), p_valor: nuevo });
    if (nuevo) misVotos[item] = nuevo; else delete misVotos[item];
    floratGuardarJson(localStorage, FLORAT_MIS_VOTOS_KEY, misVotos);
    // Sincroniza todas las tarjetas del mismo proyecto que haya en la página.
    document.querySelectorAll(`[data-metricas-item="${CSS.escape(item)}"]`).forEach(b =>
      floratPintarVotos(b, Number(resultado.likes), Number(resultado.dislikes), nuevo));
  } catch (error) {
    console.warn("No se pudo guardar el voto:", error);
    floratPintarVotos(bloque, Number(bloque.dataset.likes) - (nuevo === 1) + (anterior === 1),
      Number(bloque.dataset.dislikes) - (nuevo === -1) + (anterior === -1), anterior);
    bloque.querySelector(".metricas-aviso")?.removeAttribute("hidden");
  } finally {
    bloque.querySelectorAll("[data-voto]").forEach(b => { b.disabled = false; });
  }
}

// ---------- API pública ----------

// HTML del bloque de métricas para una tarjeta o página de detalle.
// tipo = "juego" | "programa"; item = objeto del JSON.
function floratHtmlMetricas(tipo, item, extraClase = "") {
  const clave = `${tipo === "programa" ? "programa" : "juego"}-${item.id}`;
  const repos = floratReposDeItem(item).join(",");
  const votos = floratVotosActivos() ? `
      <div class="metricas-votos" role="group" aria-label="Valora ${floratEscapar(item.titulo)}">
        <button type="button" class="metricas-voto" data-voto="1" aria-pressed="false" title="Me gusta">
          <span aria-hidden="true">👍</span><span class="metricas-num">–</span><span class="sr-only"> me gusta</span>
        </button>
        <button type="button" class="metricas-voto" data-voto="-1" aria-pressed="false" title="No me gusta">
          <span aria-hidden="true">👎</span><span class="metricas-num">–</span><span class="sr-only"> no me gusta</span>
        </button>
      </div>
      <span class="metricas-aviso" hidden>No se pudo guardar tu voto. Inténtalo más tarde.</span>` : "";

  return `
    <div class="proyecto-metricas ${extraClase}" data-metricas-item="${floratEscapar(clave)}" data-metricas-repos="${floratEscapar(repos)}">
      <span class="metricas-descargas"${repos ? "" : " hidden"} title="Descargas totales de todas las versiones">
        <span aria-hidden="true">⬇</span> <span class="metricas-num">–</span> descargas
      </span>
      ${votos}
    </div>`;
}

// Rellena descargas y votos de todos los bloques dentro de "contenedor" y activa los botones.
async function floratActivarMetricas(contenedor = document) {
  const bloques = Array.from(contenedor.querySelectorAll("[data-metricas-item]"));
  if (bloques.length === 0) return;

  // Descargas
  bloques.forEach(async (bloque) => {
    const repos = (bloque.dataset.metricasRepos || "").split(",").filter(Boolean);
    const zona = bloque.querySelector(".metricas-descargas");
    if (!zona || repos.length === 0) return;
    try {
      const totales = await Promise.all(repos.map(floratDescargasRepo));
      const total = totales.reduce((a, b) => a + b, 0);
      zona.querySelector(".metricas-num").textContent = floratFormatoNumero.format(total);
      zona.title = `${floratFormatoNumero.format(total)} descargas en total (todas las versiones)`;
    } catch (error) {
      console.warn("No se pudieron consultar las descargas:", error);
      zona.hidden = true;
    }
  });

  // Votos
  if (!floratVotosActivos()) return;
  const misVotos = floratMisVotos();
  bloques.forEach(bloque => {
    if (bloque.dataset.metricasListo) return;
    bloque.dataset.metricasListo = "1";
    bloque.querySelectorAll("[data-voto]").forEach(boton =>
      boton.addEventListener("click", () => floratVotar(bloque, Number(boton.dataset.voto))));
  });

  const items = [...new Set(bloques.map(b => b.dataset.metricasItem))];
  try {
    const filas = await floratRpc("conteo_votos", { p_items: items });
    const porItem = Object.fromEntries((filas || []).map(f => [f.item, f]));
    bloques.forEach(bloque => {
      const fila = porItem[bloque.dataset.metricasItem] || { likes: 0, dislikes: 0 };
      floratPintarVotos(bloque, Number(fila.likes), Number(fila.dislikes), misVotos[bloque.dataset.metricasItem] || 0);
    });
  } catch (error) {
    console.warn("No se pudieron cargar los votos:", error);
    bloques.forEach(b => b.querySelector(".metricas-votos")?.setAttribute("hidden", ""));
  }
}

window.floratHtmlMetricas = floratHtmlMetricas;
window.floratActivarMetricas = floratActivarMetricas;

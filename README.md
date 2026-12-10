# Florat Studio

Página web para descargar proyectos de juegos y programas hechos por **Florat Studio** (Fabian y Brayan Manuel).  
Lista para subir a **GitHub Pages** gratis.

**Todo el contenido se edita desde archivos JSON** — no necesitas tocar el HTML ni el CSS para cambiar textos, agregar productos o modificar los autores.

Los archivos descargables **no se suben aquí**. Cada proyecto tiene sus enlaces de descarga (GitHub Releases, Itch.io de Florat Studio, etc.) registrados en sus respectivos JSON.

---

## 📂 Estructura del proyecto

```
Florat Studio/
├── index.html              # HOME (plantilla, se llena desde data/home.json)
├── juegos.html             # Juegos con filtro dinámico (sin recargar)
├── juego.html              # Detalle de un juego (README + descargas)
├── programas.html          # Programas con filtro dinámico (sin recargar)
├── programa.html           # Detalle de un programa (README + descargas)
├── autores.html            # Autores (plantilla, se llena desde data/autores.json)
├── css/
│   └── style.css           # Estilos (estilo Intercom)
├── js/
│   ├── script.js           # Tema claro/oscuro y enlaces a la última release
│   ├── home.js             # Lee data/home.json y rellena HOME (navbar, hero, about, featured, footer)
│   ├── juegos.js           # Lee data/juegos.json y renderiza juegos con filtro
│   ├── programas.js        # Lee data/programas.json y renderiza programas con filtro
│   ├── detalle.js          # Carga el README y las descargas de juego.html / programa.html
│   └── vendor/
│       └── marked.umd.js   # Renderizador de Markdown para el README (MIT)
├── data/
│   ├── home.json           # ← Contenido de HOME (textos, banner, recomendados, footer)
│   ├── autores.json        # ← Datos de los autores
│   ├── juegos.json         # ← Base de datos de juegos
│   └── programas.json      # ← Base de datos de programas (calculadoras, utilidades, etc.)
├── assets/
│   └── images/             # Imágenes de portada de cada proyecto (opcional)
├── .nojekyll               # Evita que GitHub Pages use Jekyll
└── README.md
```

---

## 🧭 Páginas

| Página | Qué muestra | ¿Editable desde JSON? |
|--------|-------------|----------------------|
| `index.html` (HOME) | Hero, anuncio, sobre nosotros, productos recomendados | Sí (`data/home.json`) |
| `juegos.html` | Juegos con filtro por PC, Movil, Web, Todos | Sí (`data/juegos.json`) |
| `juego.html?id=…` | Detalle de un juego: README, capturas y botones de descarga al final | Sí (mismo JSON) |
| `programas.html` | Programas y utilidades con filtro | Sí (`data/programas.json`) |
| `programa.html?id=…` | Detalle de un programa: README y botones de descarga al final | Sí (mismo JSON) |
| `autores.html` | Tarjetas de Fabian y Brayan Manuel | Sí (`data/autores.json`) |

El filtrado en **Juegos** y **Programas** se hace **sin recargar la página**.

Al tocar una tarjeta de juego o programa se abre su página de detalle. Ahí se carga automáticamente el `README.md` del repositorio (con sus imágenes y enlaces) y, al final, aparecen los botones de descarga. Si quieres usar otro README, agrega `"readme": "https://..."` al objeto del JSON.

---

## 🚀 Cómo subirlo a GitHub Pages

### 1. Crea el repositorio en GitHub
1. Ve a [github.com](https://github.com) e inicia sesión.
2. Crea un repositorio nuevo, por ejemplo llamado `floratstudio`.
3. Déjalo **público**.
4. **No** inicialices con README.

### 2. Sube los archivos
```bash
git init
git add .
git commit -m "Primera versión de Florat Studio"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/floratstudio.git
git push -u origin main
```

### 3. Activa GitHub Pages
1. En tu repositorio de GitHub, ve a **Settings** → **Pages**.
2. Source: **Deploy from a branch** → rama `main`, carpeta `/ (root)`.
3. Save. Tu web estará en:  
   `https://TU-USUARIO.github.io/floratstudio/`

---

## 💳 Botón de donación (QvaPay)

En el navbar de todas las páginas hay un botón **Donar** que abre el enlace de pago de QvaPay de Florat Studio:

`https://www.qvapay.com/payme/rockosempi?link=Donaci%C3%B3n`

Para cambiarlo, edita `data/home.json`:

```json
"donateUrl": "https://www.qvapay.com/payme/rockosempi?link=Donaci%C3%B3n"
```

El enlace también está escrito directamente en el HTML de las páginas y en los respaldos de `js/home.js` y `js/autores.js`; si algún día cambia la cuenta de QvaPay, actualízalo también en esos archivos.

---

## 🏠 Cómo editar la HOME (sin tocar código)

Abre `data/home.json`. Aquí puedes cambiar todo lo que se ve en la página principal:

### Banner temporal (ej. San Valentín)
```json
"announcement": {
  "enabled": true,
  "text": "¡Feliz San Valentín! 💕 20 % de descuento esta semana.",
  "type": "info"
}
```
- `enabled`: `true` para mostrarlo, `false` para ocultarlo.
- `type`: `info`, `success`, `warning` o `error` (cambia el color).
- Cuando termine la semana, pon `"enabled": false` y sube los cambios.

### Hero (título, subtítulo, botones)
Edita `hero.title`, `hero.lead` y `hero.actions`.

### Sobre nosotros
Edita `about.title`, `about.subhead` y `about.cards` (agrega o quita tarjetas de Fabian y Brayan Manuel).

### Productos recomendados (desde la home)
Edita `featured.products` con los proyectos que quieras destacar. Cada producto tiene `titulo`, `descripcion`, `categoria`, `autor`, `tamaño`, `imagen` y `enlaces`.

### Footer
Edita `footer.brand`, `footer.brandText`, `footer.links` y `footer.copy`.

---

## 📦 Cómo agregar un producto nuevo

### Para agregar un JUEGO
Abre `data/juegos.json` y añade un objeto al array. Si el juego se publica en **GitHub Releases**, usa `repo` para que el botón apunte siempre a la **última versión**, sin tocar el JSON cuando subas una actualización:

```json
{
  "id": 9,
  "titulo": "Nombre del juego",
  "descripcion": "Descripción corta del proyecto.",
  "categoria": "pc",
  "autor": "Fabian",
  "tamaño": "50 MB",
  "imagen": "assets/images/nombre-juego.jpg",
  "enlaces": [
    {
      "tipo": "github",
      "repo": "USUARIO-DE-TU-AMIGO/NOMBRE-DEL-REPO",
      "asset": "nombre-del-archivo.zip",
      "etiqueta": "Descargar última versión"
    }
  ]
}
```

**Cómo funciona el enlace automático:**

- `repo` es el repositorio de GitHub donde están los releases, por ejemplo `bryangarcia1204/sqlquest`. El repositorio debe ser **público**.
- `asset` es el nombre exacto del archivo subido al release (ej. `SQLQuest-windows-x64.zip`). El botón descarga ese archivo directamente, sin pasar por la página del release.
- Si **no** pones `asset`, el botón abre la página del último release para que el visitante elija el archivo.
- En ambos casos, el enlace se actualiza solo con cada release nuevo: no hace falta editar `data/juegos.json` ni volver a subir nada a la web.
- El release debe estar publicado (no borrador) y marcado como **Latest**. GitHub ignora los releases marcados como *pre-release* al buscar el último.
- Estos mismos botones aparecen al final de la página de detalle (`juego.html?id=…`), debajo del README.
- El detalle busca el `README.md` en la raíz del repositorio. Si el archivo tiene otro nombre o ruta, agrega `"readme": "https://raw.githubusercontent.com/…/README.md"` al objeto del juego o programa. Las imágenes y enlaces relativos del README se resuelven solos.
- Ejemplo con descarga directa de un archivo concreto:

```json
{
  "tipo": "github",
  "repo": "USUARIO-DE-TU-AMIGO/NOMBRE-DEL-REPO",
  "asset": "nombre-del-archivo.zip",
  "etiqueta": "Windows"
}
```

También puedes seguir usando un enlace directo con `"url"` (por ejemplo, Itch.io o un archivo externo):

```json
{ "tipo": "itch", "url": "https://floratstudio.itch.io/mi-juego", "etiqueta": "Itch.io" }
```

### Para agregar un PROGRAMA (calculadora, utilidad, etc.)
Abre `data/programas.json` y añade un objeto al array (misma estructura). Ahora mismo el archivo está vacío (`[]`) y la página muestra el cartel **“Ninguno desarrollado todavía”**. Al agregar el primer programa, ese cartel desaparece solo.

### Guardar y subir
```bash
git add data/juegos.json   # o data/programas.json
git commit -m "Agregar proyecto: Nombre"
git push
```

---

## 👤 Cómo editar los AUTORES (sin tocar código)

Abre `data/autores.json`. Puedes cambiar nombres, roles, avatares (letra o URL de imagen) y redes sociales:

```json
{
  "section": {
    "title": "Detrás de Florat Studio",
    "subhead": "Conócenos un poco más."
  },
  "autores": [
    {
      "nombre": "Fabian",
      "rol": "Creador de Florat Studio · Desarrollo y videojuegos",
      "avatar": "F",
      "social": [
        { "label": "GitHub", "url": "https://github.com/fabianrobertomontesrodriguez6-netizen" },
        { "label": "Itch.io", "url": "https://floratstudio.itch.io" }
      ]
    }
  ]
}
```

---

## 👍 Likes y descargas

Cada juego y programa muestra, en su tarjeta y en su página de detalle, **cuántas veces se ha descargado** y botones de **me gusta / no me gusta**. Todo está en `js/metricas.js`.

- **Descargas:** se suman solas desde GitHub (todas las releases del `repo` indicado en el JSON, sin contar `SHA256SUMS.txt`). No hay que configurar nada.
- **Votos:** se guardan en [Supabase](https://supabase.com) (gratis). Cada navegador tiene 1 voto por proyecto; si se pulsa otra vez el mismo botón, el voto se quita.

Para activar los votos (solo una vez):
1. (Ya hecho: proyecto `florat-studio`, ref `nvitjespdysksrvtpwtm`.) En Supabase → **SQL Editor**, pega y ejecuta `supabase/votos.sql`.
2. En Supabase → **Project Settings → API**, copia la *Project URL* y la clave pública (*anon* o *publishable*) en `FLORAT_SUPABASE_URL` y `FLORAT_SUPABASE_KEY`, al principio de `js/metricas.js`.

Si esas dos constantes están vacías, los botones de voto no aparecen (las descargas sí). Los votos se identifican por `juego-<id>` o `programa-<id>`, así que **no cambies el `id`** de un proyecto o perderá sus votos.

---

## 🗑️ Cómo quitar un producto o autor

Abre el JSON correspondiente (`data/juegos.json`, `data/programas.json` o `data/autores.json`), borra el objeto, guarda y haz push:

```bash
git add data/juegos.json
git commit -m "Eliminar proyecto: Nombre"
git push
```

---

## 🎨 Personalización de diseño

- **Colores:** Edita las variables en `:root` dentro de `css/style.css`.  
  - Modo claro: blanco + morado estándar (`#800080`).  
  - Modo oscuro: negro + morado estándar (`#800080`).
- **Textos y estructura:** Todo desde `data/home.json`, `data/autores.json`, `data/juegos.json` y `data/programas.json`.

---

## ✅ Listo

Una vez subido, tus amigos podrán entrar al enlace de GitHub Pages, navegar entre HOME, Juegos, Programas y Autores, y hacer clic en los botones de descarga para ir directo al instalable o zip de cada proyecto en GitHub o Itch.io de Florat Studio.  
¡Mucho éxito con Florat Studio! 🎮
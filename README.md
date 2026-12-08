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
├── programas.html          # Programas con filtro dinámico (sin recargar)
├── autores.html            # Autores (plantilla, se llena desde data/autores.json)
├── css/
│   └── style.css           # Estilos (estilo Intercom)
├── js/
│   ├── script.js           # Tema claro/oscuro
│   ├── home.js             # Lee data/home.json y rellena HOME (navbar, hero, about, featured, footer)
│   ├── juegos.js           # Lee data/juegos.json y renderiza juegos con filtro
│   └── programas.js        # Lee data/programas.json y renderiza programas con filtro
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
| `programas.html` | Programas y utilidades con filtro | Sí (`data/programas.json`) |
| `autores.html` | Tarjetas de Fabian y Brayan Manuel | Sí (`data/autores.json`) |

El filtrado en **Juegos** y **Programas** se hace **sin recargar la página**.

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

En el navbar de todas las páginas hay un botón **Donar**.

Antes de subir, edita `data/home.json` y cambia:

```json
"donateUrl": "https://qvapay.com/TU-USUARIO-QVAPAY"
```

por tu usuario real, por ejemplo:

```json
"donateUrl": "https://qvapay.com/fabianflorat"
```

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
Abre `data/juegos.json` y añade un objeto al array:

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
    { "tipo": "github", "url": "https://github.com/FloratStudio/proyecto/releases/download/v1.0/archivo.zip", "etiqueta": "Descargar (GitHub)" }
  ]
}
```

### Para agregar un PROGRAMA (calculadora, utilidad, etc.)
Abre `data/programas.json` y añade un objeto al array (misma estructura).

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
        { "label": "GitHub", "url": "https://github.com/FloratStudio" },
        { "label": "Itch.io", "url": "https://floratstudio.itch.io" }
      ]
    }
  ]
}
```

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
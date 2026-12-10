/*
 * ============================================================
 *  BASE DE CONOCIMIENTO DEL BOT — Florat Studio
 *  ============================================================
 *  Proyectos, habilidades y contactos se leen AUTOMÁTICAMENTE de
 *  data/juegos.json y data/programas.json si existen. Los datos de
 *  abajo son la copia de respaldo.
 *
 *  Para enseñarle algo nuevo, agrega un objeto a "intents":
 *      patterns  -> frases de ejemplo que un visitante escribiría
 *      answer    -> respuesta (texto, o lista de textos al azar)
 *      quick     -> botones de respuesta rápida (opcional)
 *  Formato: **negrita**, [texto](url), saltos de línea.
 *  {name}, {email}, etc. se reemplazan con los datos de "profile".
 * ============================================================
 */
window.BOT_KNOWLEDGE = {
  /* Archivos JSON de Florat Studio (rutas relativas a index.html). */
  sources: {
    projects: "data/juegos.json",
    skills: "data/programas.json",
    contacts: null,
  },

  profile: {
    name: "Fabian Roberto",
    fullName: "Fabian Roberto — Florat Studio",
    role: "Creador de Florat Studio, desarrollo de juegos y programas",
    email: "fabianrobertomontesrodriguez6@gmail.com",
    whatsapp: "5352483821", // código de país + número, sin "+"
    linkedin: "https://www.linkedin.com/in/fabian-roberto-montes-rodriguez-a89241452",
    github: "https://github.com/fabianrobertomontesrodriguez6-netizen",
    available: true,
  },

  bot: {
    name: "Asistente Florat Studio",
    avatar: "🎮",
    greeting:
      "¡Hola! 👋 Soy el asistente de **Florat Studio** (Fabian y Brayan Manuel).\nPuedo contarte sobre nuestros **juegos**, **programas**, **autores** o cómo **apoyar el proyecto**. ¿Qué te gustaría saber?",
    quick: ["Juegos", "Programas", "Autores", "Donar", "Contactar"],
    fallback: [
      "Mmm, no estoy seguro de haber entendido 🤔. Puedo hablarte de **juegos**, **programas**, **autores** o cómo **apoyar a Florat Studio**.",
      "No tengo una respuesta para eso todavía. ¿Quieres dejarnos tu mensaje o idea?",
    ],
    fallbackQuick: ["Juegos", "Programas", "Contactar"],
    madeBy:
      "Me construyó **Florat Studio** 🛠️: corro 100% en tu navegador y no uso APIs de pago.\n\n¿Quieres un asistente así para tu negocio?",
  },

  /* Respaldo de data/juegos.json (mismo formato lógico). */
  projects: [
    {
      title: "Aventura Pixel",
      description: "Juego de plataformas en 2D con arte pixelado y música chiptune. Salta, corre y recolecta gemas.",
      tech: ["PC", "Fabian Roberto"],
      demo: "https://github.com/FloratStudio/aventura-pixel/releases/download/v1.0/aventura-pixel.zip",
      repo: "https://github.com/FloratStudio/aventura-pixel",
    },
    {
      title: "Carrera Neon",
      description: "Juego de carreras arcade con estética retro-futurista. Compite por el mejor tiempo.",
      tech: ["PC", "Brayan Manuel"],
      demo: "https://github.com/FloratStudio/carrera-neon/releases/download/v1.0/carrera-neon.zip",
      repo: "https://github.com/FloratStudio/carrera-neon",
    },
    {
      title: "Puzzle Web",
      description: "Rompecabezas para jugar directo en el navegador. Niveles progresivos y tabla de récords.",
      tech: ["Web", "Ambos"],
      demo: "https://github.com/FloratStudio/puzzle-web/archive/refs/heads/main.zip",
      repo: "https://github.com/FloratStudio/puzzle-web",
    },
    {
      title: "Defensa Torre",
      description: "Tower defense estratégico. Coloca torres, mejora tus defensas y resiste las oleadas de enemigos.",
      tech: ["Móvil", "Fabian Roberto"],
      demo: "https://github.com/FloratStudio/defensa-torre/releases/download/v1.0/defensa-torre.apk",
      repo: "https://github.com/FloratStudio/defensa-torre",
    },
    {
      title: "Runner Cósmico",
      description: "Corre infinito por el espacio evitando asteroides. ¡Llega lo más lejos posible!",
      tech: ["Móvil", "Brayan Manuel"],
      demo: "https://github.com/FloratStudio/runner-cosmico/releases/latest/download/runner-cosmico.apk",
      repo: "https://github.com/FloratStudio/runner-cosmico",
    },
  ],

  /* Respaldo de data/programas.json */
  skills: {
    "Plataformas": ["PC", "Web", "Móvil"],
    "Autores": ["Fabian Roberto", "Brayan Manuel"],
    "Categorías": ["Juegos", "Programas"],
  },

  services: [
    ["Juegos descargables", "PC, Web y Móvil — gratis para jugar"],
    ["Programas y utilidades", "Calculadoras, conversores y herramientas"],
  ],

  intents: [
    {
      id: "saludo",
      patterns: ["hola", "buenas", "buenos dias", "buenas tardes", "buenas noches", "hey", "que tal", "saludos", "hi", "hello"],
      answer: ["¡Hola! 😊 ¿En qué te puedo ayudar?", "¡Hey! Bienvenido a Florat Studio. ¿Qué te interesa conocer?"],
      quick: ["Juegos", "Programas", "Donar"],
    },
    {
      id: "quien",
      patterns: ["quien es florat", "quien es fabian", "quien es brayan", "quienes son", "sobre ti", "acerca de florat", "cuentame de florat", "a que se dedican", "presentate", "perfil", "experiencia"],
      answer:
        "**Florat Studio** es un estudio independiente creado por **Fabian Roberto** y **Brayan Manuel**.\nDesarrollamos juegos y programas descargables gratuitos para PC, Web y Móvil.",
      quick: ["Juegos", "Programas", "Autores", "Contactar"],
    },
    {
      id: "servicios",
      patterns: ["servicios", "que haces", "que ofrecen", "en que me pueden ayudar", "que tipo de trabajos hacen"],
      answer: "@services",
      quick: ["Juegos", "Programas", "Donar"],
    },
    {
      id: "proyectos",
      patterns: ["proyectos", "juegos", "portafolio", "trabajos anteriores", "ejemplos de su trabajo", "que han hecho", "muestrame proyectos", "otros proyectos", "mas proyectos", "demos"],
      answer: "@projects",
      quick: ["Aventura Pixel", "Carrera Neon", "Defensa Torre"],
    },
    {
      id: "programas",
      patterns: ["programas", "utilidades", "calculadoras", "herramientas", "que programas tienen", "software"],
      answer:
        "Tenemos **programas y utilidades** descargables:\n• Calculadora Científica\n• Conversor de Monedas\n• Bloc de Notas Web\n• Gestor de Tareas\n• Calculadora de Propinas\n• Generador de Contraseñas\n\nVe a la sección **Programas** para verlos todos.",
      quick: ["Juegos", "Autores", "Donar"],
    },
    {
      id: "tecnologias",
      patterns: ["tecnologias", "habilidades", "skills", "stack", "lenguajes", "que lenguajes usan", "lenguajes de programacion", "frameworks", "herramientas"],
      answer: "@skills",
      quick: ["Proyectos", "Servicios"],
    },
    {
      id: "contacto",
      patterns: ["contacto", "contactar", "email", "correo", "como los contacto", "telefono", "whatsapp", "linkedin", "github", "redes sociales", "hablar con fabian", "hablar con brayan"],
      answer: "@contact",
      quick: ["Donar", "Juegos"],
    },
    {
      id: "donar",
      patterns: ["donar", "donacion", "apoyar", "apoyar el proyecto", "qvapay", "ayudar", "contribuir", "aportar idea", "ideas", "sugerencia"],
      answer:
        "¡Gracias por querer apoyar a Florat Studio! 🙌\nPuedes hacer una **donación a través de QvaPay**: [Donar a Florat Studio](https://www.qvapay.com/payme/rockosempi?link=Donaci%C3%B3n)\n\nTambién puedes **aportar ideas** para nuevos juegos o programas directamente por este chat.\n\n¿Tienes alguna idea en mente?",
      quick: ["Juegos", "Programas", "Contactar"],
    },
    {
      id: "autores",
      patterns: ["autores", "quienes hacen esto", "detras de florat", "fabian", "brayan", "equipo", "creadores"],
      answer:
        "Detrás de Florat Studio están:\n\n👤 **Fabian Roberto** — Creador de Florat Studio, desarrollo y videojuegos.\n👤 **Brayan Manuel** — Compañero de proyectos, diseño, código e ideas.\n\nJuntos crean juegos y programas descargables gratuitos.",
      quick: ["Juegos", "Programas", "Donar"],
    },
    {
      id: "gracias",
      patterns: ["gracias", "muchas gracias", "genial", "perfecto", "excelente", "ok", "vale", "buenisimo"],
      answer: ["¡Con gusto! 🙌 ¿Algo más en lo que pueda ayudarte?", "¡A ti! Si quieres, puedo ayudarte con más información de Florat Studio."],
      quick: ["Juegos", "Programas", "Donar"],
    },
    {
      id: "despedida",
      patterns: ["adios", "chao", "hasta luego", "nos vemos", "bye"],
      answer: "¡Hasta pronto! 👋 Gracias por visitar Florat Studio.",
    },
  ],

  /* Flujo de captación de clientes ("Cotizar proyecto"). */
  lead: {
    steps: [
      { key: "nombre", ask: "¡Genial! 🚀 Para empezar, ¿cuál es tu **nombre**?" },
      {
        key: "tipo",
        ask: "Encantado, {nombre}. ¿Qué tipo de proyecto o idea tienes?",
        quick: ["Juego", "Programa", "Otra idea"],
      },
      { key: "detalle", ask: "Cuéntame brevemente tu idea o qué problema quieres resolver 📝" },
      { key: "plazo", ask: "¿Para cuándo lo necesitas?", quick: ["Lo antes posible", "1 mes", "2-3 meses", "Sin prisa"] },
    ],
    done: "¡Listo, {nombre}! ✅ Aquí está el resumen de tu idea para Florat Studio.",
  },
};

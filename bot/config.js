// Opciones del chatbot de Florat Studio (antes iban en un <script> dentro de cada página).
// Fuera del HTML para poder usar una política de seguridad (CSP) que no permite scripts en línea.
window.BOT_OPTIONS = {
  accent: "#800080",
  onAccent: "#ffffff",
  accentDark: "#800080",
  onAccentDark: "#ffffff",
  neon: "#b366b3",
  position: "right",
  openOnLoad: false,
  teaser: "¿Tienes una idea para Florat Studio? ¡Escríbenos!",
  teaserDelay: 8000,
  storageKey: "florat-bot-history",
  llm: { enabled: false },
};

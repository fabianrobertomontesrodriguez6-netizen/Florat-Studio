/*!
 * BOT-IA — Asistente conversacional open source para portafolios.
 * Licencia MIT. Sin APIs de pago: todo corre en el navegador del visitante.
 *
 *  1. Motor NLP propio (TF-IDF + coseno + corrección de errores de tipeo).
 *     Ligero (~0 KB extra), instantáneo, funciona en cualquier navegador.
 *  2. Modo "IA local" opcional con WebLLM (modelo open source Qwen2.5)
 *     ejecutado en la GPU del visitante vía WebGPU. Se descarga solo si
 *     el visitante lo activa.
 */
(function (global) {
  "use strict";

  /* ================================================================
   *  1. MOTOR NLP
   * ================================================================ */

  const STOPWORDS = new Set(
    ("de la el los las un una unos unas y o a al del en por para con sin se su sus lo le les " +
      "me mi mis te tu tus ti yo nos es son ser fue era esta este esto eso ese esa estas estos " +
      "que como muy mas ya si pero tambien hay puedes puedo podrias favor porfa pls please " +
      "the is are a an of to me")
      .split(" ")
  );

  function normalize(text) {
    return String(text)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // Stemming por prefijo: muy efectivo en español ("proyectos" ≈ "proyecto").
  const stem = (w) => (w.length > 5 ? w.slice(0, 5) : w);

  function levenshtein(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }

  class NLPEngine {
    constructor(intents) {
      this.intents = intents;
      this.words = new Set(); // palabras completas (para corregir typos)
      this.docs = []; // { intent, vec }
      const df = new Map();
      const raw = [];

      intents.forEach((intent) => {
        intent.patterns.forEach((p) => {
          const words = this._words(p);
          words.forEach((w) => this.words.add(w));
          const stems = words.map(stem);
          new Set(stems).forEach((s) => df.set(s, (df.get(s) || 0) + 1));
          raw.push({ intent, stems });
        });
      });

      const N = raw.length;
      this.idf = new Map();
      df.forEach((n, s) => this.idf.set(s, Math.log(1 + N / n)));
      this.docs = raw.map(({ intent, stems }) => ({ intent, vec: this._vector(stems) }));
    }

    _words(text) {
      return normalize(text)
        .split(" ")
        .filter((w) => w && !STOPWORDS.has(w));
    }

    _vector(stems) {
      const vec = new Map();
      stems.forEach((s) => vec.set(s, (vec.get(s) || 0) + 1));
      let norm = 0;
      vec.forEach((tf, s) => {
        const w = tf * (this.idf.get(s) || 0);
        vec.set(s, w);
        norm += w * w;
      });
      vec.norm = Math.sqrt(norm) || 1;
      return vec;
    }

    // Corrige errores de tipeo comparando con el vocabulario conocido.
    _correct(word) {
      if (this.words.has(word) || word.length < 4) return word;
      const maxDist = word.length >= 7 ? 2 : 1;
      let best = word;
      let bestDist = maxDist + 1;
      for (const known of this.words) {
        const d = levenshtein(word, known);
        if (d < bestDist) {
          bestDist = d;
          best = known;
        }
      }
      return best;
    }

    /** Devuelve las intenciones ordenadas por similitud: [{ intent, score }] */
    classify(text) {
      const stems = this._words(text).map((w) => stem(this._correct(w)));
      if (!stems.length) return [];
      const q = this._vector(stems);
      const best = new Map();
      for (const doc of this.docs) {
        let dot = 0;
        q.forEach((w, s) => {
          if (doc.vec.has(s)) dot += w * doc.vec.get(s);
        });
        const score = dot / (q.norm * doc.vec.norm);
        if (score > (best.get(doc.intent) || 0)) best.set(doc.intent, score);
      }
      return [...best.entries()]
        .map(([intent, score]) => ({ intent, score }))
        .sort((a, b) => b.score - a.score);
    }
  }

  /* ================================================================
   *  2. CEREBRO DEL BOT (respuestas, plantillas, flujo de cotización)
   * ================================================================ */

  const MATCH_THRESHOLD = 0.34; // por debajo: "no entendí" (o IA local)
  const CONFIDENT = 0.6; // por encima: respuesta fija aunque haya IA local

  const pick = (x) => (Array.isArray(x) ? x[Math.floor(Math.random() * x.length)] : x);

  class Brain {
    constructor(kb) {
      this.kb = kb;
      this.lead = null; // { step, data } mientras se cotiza
      this.rebuild();
    }

    /** Reconstruye el motor NLP con las intenciones fijas + las generadas de proyectos y tecnologías. */
    rebuild() {
      this.nlp = new NLPEngine(this.kb.intents.concat(this._projectIntents(), this._skillIntents()));
    }

    _projectLink(p) {
      return p.demo || p.repo || "";
    }

    _projectIntents() {
      return (this.kb.projects || []).map((p, i) => {
        const short = p.title.split(" - ")[0].trim();
        const links = [p.demo && `[🔗 Ver demo](${p.demo})`, p.repo && `[💻 Código](${p.repo})`].filter(Boolean).join(" · ");
        return {
          id: "proyecto_" + i,
          patterns: [p.title, short, "proyecto " + short, "hablame de " + short],
          answer: `**${p.title}**\n${p.description}` + (p.tech && p.tech.length ? `\n_${p.tech.join(" · ")}_` : "") + (links ? "\n\n" + links : ""),
          quick: ["Otros proyectos", "Cotizar proyecto"],
        };
      });
    }

    _skillIntents() {
      const seen = new Map();
      const add = (t) => {
        const key = normalize(t);
        if (key && !seen.has(key)) seen.set(key, t);
      };
      Object.values(this.kb.skills || {}).forEach((list) => list.forEach(add));
      (this.kb.projects || []).forEach((p) => (p.tech || []).forEach(add));
      return [...seen.entries()].map(([key, label]) => {
        const used = (this.kb.projects || []).filter((p) => (p.tech || []).some((t) => normalize(t) === key));
        const links = used.map((p) => {
          const url = this._projectLink(p);
          return url ? `[${p.title}](${url})` : p.title;
        });
        return {
          id: "skill_" + key.replace(/\s+/g, "_"),
          patterns: [label, "sabes " + label, "experiencia con " + label, "trabajas con " + label, "manejas " + label],
          answer: `✅ Sí, {name} trabaja con **${label}**.` + (links.length ? `\nLo ha usado en: ${links.join(", ")}.` : ""),
          quick: ["Tecnologías", "Proyectos", "Cotizar proyecto"],
        };
      });
    }

    /**
     * Carga proyectos, habilidades y contactos desde los JSON del portafolio
     * (database/*.json). Si falla, se queda con los datos de knowledge.js.
     */
    async loadSources(fetchFn) {
      const src = this.kb.sources || {};
      const get = async (url) => {
        if (!url) return null;
        try {
          const r = await (fetchFn || fetch)(url, { cache: "no-cache" });
          return r.ok ? await r.json() : null;
        } catch (e) {
          return null;
        }
      };
      const [projects, skills, contacts] = await Promise.all([get(src.projects), get(src.skills), get(src.contacts)]);
      this.applySources({ projects, skills, contacts });
    }

    applySources({ projects, skills, contacts }) {
      const kb = this.kb;
      let changed = false;
      if (Array.isArray(projects) && projects.length) {
        kb.projects = projects.map((p) => ({
          title: p.title || p.name || "Proyecto",
          description: p.description || "",
          tech: p.tech || [],
          demo: p.demo || "",
          repo: p.repo || "",
        }));
        changed = true;
      }
      if (skills && Array.isArray(skills.groups) && skills.groups.length) {
        const groups = {};
        skills.groups.forEach((g) => (groups[g.title_es || g.title || "Otros"] = g.items || []));
        const all = new Set(Object.values(groups).flat().map(normalize));
        const extra = (skills.stack || []).map((s) => s.label).filter((l) => l && !all.has(normalize(l)));
        if (extra.length) groups["Destacado"] = extra;
        kb.skills = groups;
        changed = true;
      }
      if (contacts && Array.isArray(contacts.items)) {
        contacts.items.forEach((c) => {
          const brand = (c.brand || c.label_es || "").toLowerCase();
          if (brand === "email") kb.profile.email = c.value || String(c.href || "").replace(/^mailto:/, "");
          else if (brand === "whatsapp") kb.profile.whatsapp = String(c.value || c.href || "").replace(/\D/g, "");
          else if (brand === "linkedin") kb.profile.linkedin = c.href;
          else if (brand === "github") kb.profile.github = c.href;
        });
      }
      if (changed) this.rebuild();
    }

    fill(text, extra) {
      const vars = Object.assign({ name_profile: this.kb.profile.name }, this.kb.profile, extra || {});
      return String(text).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
    }

    greeting() {
      return { text: this.fill(this.kb.bot.greeting), quick: this.kb.bot.quick };
    }

    /**
     * Procesa un mensaje del usuario.
     * Devuelve { text, quick?, actions?, intent, score, useLLM? }
     */
    reply(input) {
      if (this.lead) return this._leadStep(input);

      const ranked = this.nlp.classify(input);
      const top = ranked[0];
      if (!top || top.score < MATCH_THRESHOLD) {
        return {
          text: this.fill(pick(this.kb.bot.fallback)),
          quick: this.kb.bot.fallbackQuick,
          intent: null,
          score: top ? top.score : 0,
          useLLM: true,
        };
      }
      const res = this._answer(top.intent);
      res.intent = top.intent.id;
      res.score = top.score;
      res.useLLM = top.score < CONFIDENT && !this.lead;
      return res;
    }

    _answer(intent) {
      const a = pick(intent.answer);
      const quick = intent.quick;
      const kb = this.kb;
      switch (a) {
        case "@services":
          return {
            text:
              "Estos son los servicios de **{name}**:\n".replace("{name}", kb.profile.name) +
              kb.services.map(([t, d]) => `• **${t}**: ${d}`).join("\n"),
            quick,
          };
        case "@projects":
          return {
            text:
              "Proyectos destacados 💼:\n\n" +
              kb.projects
                .map((p) => {
                  const url = this._projectLink(p);
                  return `• **${url ? `[${p.title}](${url})` : p.title}**` + (p.tech && p.tech.length ? `\n  _${p.tech.slice(0, 4).join(" · ")}_` : "");
                })
                .join("\n") +
              "\n\nPregúntame por cualquiera para ver los detalles 👇",
            quick: kb.projects.slice(0, 3).map((p) => p.title.split(" - ")[0].trim()).concat(["Cotizar proyecto"]),
          };
        case "@skills":
          return {
            text:
              "Stack tecnológico 🛠️:\n" +
              Object.entries(kb.skills)
                .map(([cat, list]) => `• **${cat}**: ${list.join(", ")}`)
                .join("\n"),
            quick,
          };
        case "@contact":
          return { text: "Puedes contactar a **" + kb.profile.name + "** por aquí 👇", actions: this._contactActions(), quick };
        case "@madeBy":
          return { text: this.fill(kb.bot.madeBy), quick };
        case "@lead":
          this.lead = { step: 0, data: {} };
          return this._leadAsk();
        default:
          return { text: this.fill(a), quick };
      }
    }

    _contactActions(message) {
      const p = this.kb.profile;
      const actions = [];
      if (p.whatsapp)
        actions.push({ label: "WhatsApp", icon: "💬", href: `https://wa.me/${p.whatsapp}` + (message ? `?text=${encodeURIComponent(message)}` : "") });
      if (p.email)
        actions.push({
          label: "Email",
          icon: "✉️",
          href: `mailto:${p.email}` + (message ? `?subject=${encodeURIComponent("Nuevo proyecto desde tu portafolio")}&body=${encodeURIComponent(message)}` : ""),
        });
      if (!message && p.linkedin) actions.push({ label: "LinkedIn", icon: "in", href: p.linkedin });
      if (!message && p.github) actions.push({ label: "GitHub", icon: "⌥", href: p.github });
      return actions;
    }

    _leadAsk() {
      const step = this.kb.lead.steps[this.lead.step];
      return { text: this.fill(step.ask, this.lead.data), quick: (step.quick || []).concat(["Cancelar"]), intent: "lead" };
    }

    _leadStep(input) {
      if (/^\s*(cancelar|salir|cancel)\s*$/i.test(input)) {
        this.lead = null;
        return { text: "Sin problema, cancelé la cotización. ¿En qué más te ayudo?", quick: this.kb.bot.quick, intent: "lead_cancel" };
      }
      const steps = this.kb.lead.steps;
      this.lead.data[steps[this.lead.step].key] = input.trim().slice(0, 500);
      this.lead.step++;
      if (this.lead.step < steps.length) return this._leadAsk();

      const d = this.lead.data;
      this.lead = null;
      const summary = steps.map((s) => `${s.key[0].toUpperCase() + s.key.slice(1)}: ${d[s.key]}`).join("\n");
      const message = `Hola ${this.kb.profile.name}, vengo de tu portafolio.\n\n${summary}`;
      return {
        text: this.fill(this.kb.lead.done, d) + "\n\n" + summary.split("\n").map((l) => "• " + l).join("\n"),
        actions: this._contactActions(message),
        quick: ["Servicios", "Proyectos"],
        intent: "lead_done",
      };
    }

    /** Resumen de la base de conocimiento para el modelo de IA local. */
    systemPrompt() {
      const kb = this.kb;
      const p = kb.profile;
      return [
        `Eres "${kb.bot.name}", el asistente del portafolio web de ${p.fullName} (${p.role}).`,
        "Responde SIEMPRE en español, breve (máximo 3 frases), amable y profesional.",
        "Usa SOLO la información de abajo. Si no sabes algo, dilo e invita a usar el botón 'Cotizar proyecto' o 'Contactar'. Nunca inventes proyectos, precios, clientes ni datos.",
        "",
        `Disponible para proyectos: ${p.available ? "sí" : "no"}.`,
        "Servicios: " + kb.services.map(([t, d]) => `${t} (${d})`).join("; ") + ".",
        "Tecnologías: " + Object.entries(kb.skills).map(([c, l]) => `${c}: ${l.join(", ")}`).join("; ") + ".",
        "Proyectos: " + kb.projects.map((x) => `${x.title} (${(x.tech || []).join(", ")}): ${x.description}`).join("; ") + ".",
        `Contacto: email ${p.email}` + (p.whatsapp ? `, WhatsApp +${p.whatsapp}` : "") + ".",
        "Este chat fue construido por " + p.name + ": open source, corre en el navegador del visitante, sin APIs de pago.",
      ].join("\n");
    }
  }

  /* ================================================================
   *  3. IA LOCAL OPCIONAL (WebLLM + WebGPU, modelos open source)
   * ================================================================ */

  class LocalLLM {
    constructor(opts) {
      this.opts = opts;
      this.engine = null;
    }

    static supported() {
      return typeof navigator !== "undefined" && !!navigator.gpu;
    }

    async load(onProgress) {
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) throw new Error("WebGPU no disponible en este dispositivo");
      const model = adapter.features.has("shader-f16") ? this.opts.model : this.opts.model.replace("q4f16_1", "q4f32_1");
      const webllm = await import(this.opts.cdn);
      this.engine = await webllm.CreateMLCEngine(model, {
        initProgressCallback: (r) => onProgress(r.progress || 0, r.text || ""),
      });
    }

    async *stream(messages) {
      const chunks = await this.engine.chat.completions.create({
        messages,
        stream: true,
        temperature: 0.3,
        max_tokens: 220,
      });
      for await (const c of chunks) {
        const t = c.choices[0] && c.choices[0].delta && c.choices[0].delta.content;
        if (t) yield t;
      }
    }
  }

  /* ================================================================
   *  4. WIDGET (interfaz de chat)
   * ================================================================ */

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  // Markdown mínimo y seguro: **negrita**, _cursiva_, [texto](url), saltos de línea.
  function renderMarkdown(text) {
    return escapeHTML(text)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|\s)_(.+?)_(?=\s|$)/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:|#)[^)\s]*)\)/g, (m, label, url) => {
        const ext = /^https?:/.test(url);
        return `<a href="${url}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}>${label}</a>`;
      })
      .replace(/\n/g, "<br>");
  }

  const DEFAULTS = {
    // Colores por defecto: blanco/negro con acento neón (estilo del portafolio).
    accent: "#0a0a0a", // modo claro
    onAccent: "#ffffff",
    accentDark: "#fafafa", // modo oscuro
    onAccentDark: "#0a0a0a",
    neon: "#00f0ff",
    position: "right", // "right" | "left"
    openOnLoad: false,
    teaser: "¿Tienes un proyecto? ¡Pregúntame! 👋",
    teaserDelay: 6000,
    storageKey: "botia-history",
    llm: {
      enabled: true,
      // Modelos open source compatibles: https://github.com/mlc-ai/web-llm (prebuiltAppConfig)
      model: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC",
      sizeLabel: "~1 GB",
      cdn: "https://esm.run/@mlc-ai/web-llm",
    },
  };

  class ChatWidget {
    constructor(kb, options) {
      this.opts = Object.assign({}, DEFAULTS, options || {});
      this.opts.llm = Object.assign({}, DEFAULTS.llm, (options || {}).llm || {});
      this.brain = new Brain(kb);
      this.kb = kb;
      if (typeof fetch === "function") this.brain.loadSources();
      this.llm = null;
      this.llmState = "off"; // off | loading | ready | error
      this.history = []; // { from: "bot"|"user", text, actions? }
      this.busy = false;
      this._build();
      this._restore();
      this._watchTheme();
      if (this.opts.openOnLoad) this.open();
      else if (this.opts.teaser && !this.history.length) setTimeout(() => this._showTeaser(), this.opts.teaserDelay);
    }

    _build() {
      const kb = this.kb;
      const root = document.createElement("div");
      root.className = "botia" + (this.opts.position === "left" ? " botia--left" : "");
      const vars = { "accent-light": this.opts.accent, "accent-dark": this.opts.accentDark, "on-accent-light": this.opts.onAccent, "on-accent-dark": this.opts.onAccentDark, neon: this.opts.neon };
      Object.entries(vars).forEach(([k, v]) => v && root.style.setProperty("--botia-" + k, v));
      const llmBtn =
        this.opts.llm.enabled && LocalLLM.supported()
          ? ` · <button class="botia-llm" type="button" title="Activa un modelo de IA open source que corre en tu GPU (${this.opts.llm.sizeLabel}, se descarga una sola vez)">⚡ Activar IA local</button>`
          : "";
      root.innerHTML = `
        <div class="botia-teaser" hidden></div>
        <button class="botia-launcher" type="button" aria-label="Abrir chat con el asistente" aria-expanded="false">
          <span class="botia-launcher-icon">${escapeHTML(kb.bot.avatar)}</span>
          <span class="botia-launcher-close" aria-hidden="true">✕</span>
          <span class="botia-dot"></span>
        </button>
        <section class="botia-panel" role="dialog" aria-label="${escapeHTML(kb.bot.name)}" hidden>
          <header class="botia-header">
            <div class="botia-avatar">${escapeHTML(kb.bot.avatar)}</div>
            <div class="botia-title">
              <strong>${escapeHTML(kb.bot.name)}</strong>
              <span class="botia-status">En línea</span>
            </div>
            <button class="botia-reset" type="button" title="Reiniciar conversación" aria-label="Reiniciar conversación">↺</button>
            <button class="botia-close" type="button" aria-label="Cerrar chat">✕</button>
          </header>
          <div class="botia-progress" hidden><div class="botia-progress-bar"></div><span></span></div>
          <div class="botia-messages" role="log" aria-live="polite"></div>
          <div class="botia-quick"></div>
          <form class="botia-form" autocomplete="off">
            <input class="botia-input" type="text" maxlength="500" placeholder="Escribe tu mensaje…" aria-label="Mensaje" />
            <button class="botia-send" type="submit" aria-label="Enviar">➤</button>
          </form>
          <footer class="botia-footer">Open source · 100% en tu navegador${llmBtn}</footer>
        </section>`;
      document.body.appendChild(root);

      const $ = (s) => root.querySelector(s);
      this.el = {
        root,
        launcher: $(".botia-launcher"),
        panel: $(".botia-panel"),
        messages: $(".botia-messages"),
        quick: $(".botia-quick"),
        form: $(".botia-form"),
        input: $(".botia-input"),
        status: $(".botia-status"),
        teaser: $(".botia-teaser"),
        progress: $(".botia-progress"),
        llmBtn: $(".botia-llm"),
      };

      this.el.launcher.addEventListener("click", () => (this.isOpen ? this.close() : this.open()));
      $(".botia-close").addEventListener("click", () => this.close());
      $(".botia-reset").addEventListener("click", () => this.reset());
      this.el.teaser.addEventListener("click", () => this.open());
      this.el.form.addEventListener("submit", (e) => {
        e.preventDefault();
        this.send(this.el.input.value);
      });
      this.el.quick.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (b) this.send(b.textContent);
      });
      if (this.el.llmBtn) this.el.llmBtn.addEventListener("click", () => this.enableLLM());
      root.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && this.isOpen) this.close();
      });
    }

    get isOpen() {
      return !this.el.panel.hidden;
    }

    open() {
      this.el.panel.hidden = false;
      this.el.teaser.hidden = true;
      this.el.root.classList.add("botia--open");
      this.el.launcher.setAttribute("aria-expanded", "true");
      if (!this.history.length) {
        const g = this.brain.greeting();
        this._addBot(g);
      }
      this._scroll();
      setTimeout(() => this.el.input.focus(), 50);
    }

    close() {
      this.el.panel.hidden = true;
      this.el.root.classList.remove("botia--open");
      this.el.launcher.setAttribute("aria-expanded", "false");
      this.el.launcher.focus();
    }

    reset() {
      this.history = [];
      this.brain.lead = null;
      this.el.messages.innerHTML = "";
      this._save();
      this._addBot(this.brain.greeting());
    }

    _showTeaser() {
      if (this.isOpen || this.history.length) return;
      this.el.teaser.textContent = this.opts.teaser;
      this.el.teaser.hidden = false;
    }

    async send(raw) {
      const text = String(raw || "").trim();
      if (!text || this.busy) return;
      this.el.input.value = "";
      this._addUser(text);
      this._setQuick([]);
      this.busy = true;

      const res = this.brain.reply(text);
      const typing = this._typing();

      if (res.useLLM && this.llmState === "ready" && res.intent !== "lead") {
        await this._replyWithLLM(text, res, typing);
      } else {
        await new Promise((r) => setTimeout(r, 350 + Math.min(900, res.text.length * 6)));
        typing.remove();
        this._addBot(res);
      }
      this.busy = false;
      this.el.input.focus();
    }

    async _replyWithLLM(text, ruleRes, typing) {
      const messages = [{ role: "system", content: this.brain.systemPrompt() }];
      // Si hubo coincidencia parcial con la base de conocimiento, se la damos como contexto.
      if (ruleRes.intent) messages[0].content += `\n\nInformación relevante: ${ruleRes.text}`;
      this.history.slice(-7, -1).forEach((m) => messages.push({ role: m.from === "user" ? "user" : "assistant", content: m.text }));
      messages.push({ role: "user", content: text });

      let bubble = null;
      let out = "";
      try {
        for await (const chunk of this.llm.stream(messages)) {
          if (!bubble) {
            typing.remove();
            bubble = this._bubble("bot", "");
            bubble.classList.add("botia-msg--ai");
          }
          out += chunk;
          bubble.querySelector(".botia-text").innerHTML = renderMarkdown(out);
          this._scroll();
        }
        typing.remove();
        if (!out.trim()) throw new Error("respuesta vacía");
        this.history.push({ from: "bot", text: out, ai: true });
        this._save();
        this._setQuick(ruleRes.intent ? ruleRes.quick || [] : this.kb.bot.fallbackQuick);
      } catch (err) {
        console.warn("[BOT-IA] IA local falló, uso respuesta base:", err);
        typing.remove();
        if (bubble) bubble.remove();
        this._addBot(ruleRes);
      }
    }

    async enableLLM() {
      if (this.llmState === "loading" || this.llmState === "ready") return;
      const ok = confirm(
        `Activar IA local\n\nSe descargará un modelo de IA open source (${this.opts.llm.sizeLabel}) que corre en la GPU de tu dispositivo. ` +
          "Tus mensajes nunca salen de tu navegador. La descarga se guarda en caché para la próxima visita.\n\n¿Continuar?"
      );
      if (!ok) return;
      this.llmState = "loading";
      this.el.llmBtn.disabled = true;
      this.el.llmBtn.textContent = "⏳ Cargando…";
      this.el.progress.hidden = false;
      const bar = this.el.progress.querySelector(".botia-progress-bar");
      const label = this.el.progress.querySelector("span");
      try {
        this.llm = new LocalLLM(this.opts.llm);
        await this.llm.load((p) => {
          bar.style.width = Math.round(p * 100) + "%";
          label.textContent = `Descargando IA local… ${Math.round(p * 100)}%`;
        });
        this.llmState = "ready";
        this.el.llmBtn.textContent = "⚡ IA activa";
        this.el.llmBtn.classList.add("botia-llm--on");
        this.el.status.textContent = "En línea · IA local activa";
        this.el.llmBtn.title = "Modelo: " + this.opts.llm.model;
        this._addBot({ text: "⚡ **IA local activada.** Ahora puedo conversar con más libertad. Todo sigue corriendo en tu dispositivo." });
      } catch (err) {
        console.error("[BOT-IA]", err);
        this.llmState = "error";
        this.el.llmBtn.textContent = "⚡ No disponible";
        this._addBot({ text: "No pude activar la IA local en este dispositivo 😕 (requiere WebGPU). Sigo funcionando en modo normal." });
      } finally {
        this.el.progress.hidden = true;
      }
    }

    _typing() {
      const el = document.createElement("div");
      el.className = "botia-msg botia-msg--bot botia-typing";
      el.setAttribute("aria-label", "Escribiendo");
      el.innerHTML = "<span></span><span></span><span></span>";
      this.el.messages.appendChild(el);
      this._scroll();
      return el;
    }

    _bubble(from, text, actions) {
      const el = document.createElement("div");
      el.className = `botia-msg botia-msg--${from}`;
      el.innerHTML = `<div class="botia-text">${from === "bot" ? renderMarkdown(text) : escapeHTML(text)}</div>`;
      if (actions && actions.length) {
        const wrap = document.createElement("div");
        wrap.className = "botia-actions";
        actions.forEach((a) => {
          const link = document.createElement("a");
          link.className = "botia-action";
          link.href = a.href;
          if (/^https?:/.test(a.href)) {
            link.target = "_blank";
            link.rel = "noopener noreferrer";
          }
          link.textContent = `${a.icon ? a.icon + " " : ""}${a.label}`;
          wrap.appendChild(link);
        });
        el.appendChild(wrap);
      }
      this.el.messages.appendChild(el);
      this._scroll();
      return el;
    }

    _addBot(res) {
      this._bubble("bot", res.text, res.actions);
      this.history.push({ from: "bot", text: res.text, actions: res.actions });
      this._setQuick(res.quick || []);
      this._save();
    }

    _addUser(text) {
      this._bubble("user", text);
      this.history.push({ from: "user", text });
      this._save();
    }

    _setQuick(list) {
      this.el.quick.innerHTML = "";
      list.forEach((q) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = q;
        this.el.quick.appendChild(b);
      });
    }

    _scroll() {
      const m = this.el.messages;
      m.scrollTop = m.scrollHeight;
      requestAnimationFrame(() => (m.scrollTop = m.scrollHeight));
    }

    _save() {
      try {
        sessionStorage.setItem(this.opts.storageKey, JSON.stringify(this.history.slice(-40)));
      } catch (e) {}
    }

    _restore() {
      try {
        const saved = JSON.parse(sessionStorage.getItem(this.opts.storageKey) || "[]");
        saved.forEach((m) => {
          const b = this._bubble(m.from, m.text, m.actions);
          if (m.ai) b.classList.add("botia-msg--ai");
        });
        this.history = saved;
        if (saved.length) this._setQuick(this.kb.bot.quick);
      } catch (e) {}
    }

    // Se adapta al modo oscuro del sitio (clase "dark"/"dark-mode", data-theme o preferencia del sistema).
    _watchTheme() {
      const check = () => {
        const targets = [document.documentElement, document.body];
        const dark =
          targets.some((t) => /\bdark(-mode|-theme)?\b/.test(t.className) || t.getAttribute("data-theme") === "dark") ||
          (!targets.some((t) => /\blight\b/.test(t.className) || t.getAttribute("data-theme") === "light") &&
            global.matchMedia &&
            global.matchMedia("(prefers-color-scheme: dark)").matches);
        this.el.root.classList.toggle("botia--dark", dark);
      };
      check();
      const mo = new MutationObserver(check);
      [document.documentElement, document.body].forEach((t) => mo.observe(t, { attributes: true, attributeFilter: ["class", "data-theme"] }));
      if (global.matchMedia) global.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", check);
    }
  }

  /* ================================================================
   *  5. ARRANQUE
   * ================================================================ */

  const BotIA = {
    NLPEngine,
    Brain,
    init(options) {
      if (!global.BOT_KNOWLEDGE) {
        console.error("[BOT-IA] Falta knowledge.js (window.BOT_KNOWLEDGE).");
        return null;
      }
      return (this.instance = new ChatWidget(global.BOT_KNOWLEDGE, options || global.BOT_OPTIONS));
    },
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = BotIA; // para pruebas con Node
  } else {
    global.BotIA = BotIA;
    const start = () => global.BOT_AUTO_INIT !== false && BotIA.init();
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})(typeof window !== "undefined" ? window : globalThis);

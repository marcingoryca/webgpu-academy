/* ============================================================
   LUMEN — dane platformy (WebGPU) / platform data (WebGPU)
   Każdy tekst jest parą { pl, en }. / Every string is a { pl, en } pair.
   ============================================================ */
window.WEBGPU_DATA = {
  paths: [
    {
      id: "core",
      label: { pl: "Ścieżka 01", en: "Path 01" },
      title: { pl: "WebGPU — fundamenty", en: "WebGPU — foundations" },
      accent: "blue",
      description: {
        pl: "Od pierwszego adaptera do świadomego renderu: device, canvas, bufory, WGSL, tekstury, głębia i pipeline. Każdy obiekt API tworzysz jawnie, więc rozumiesz, co robi GPU.",
        en: "From the first adapter to a deliberate renderer: device, canvas, buffers, WGSL, textures, depth and pipelines. You create every API object explicitly, so you understand what the GPU actually does."
      },
      courses: ["fundamenty", "wgsl", "tekstury", "pipeline"]
    },
    {
      id: "pro",
      label: { pl: "Ścieżka 02", en: "Path 02" },
      title: { pl: "WebGPU — produkcja", en: "WebGPU — production" },
      accent: "violet",
      description: {
        pl: "Compute, światło i materiały, pomiar czasu GPU, renderowanie sterowane przez GPU i architektura dużego renderera. Materiał dla osób, które chcą wycisnąć z WebGPU więcej niż podstawy.",
        en: "Compute, lighting and materials, GPU timing, GPU-driven rendering and the architecture of a real renderer. For people who want more from WebGPU than the basics."
      },
      courses: ["compute", "swiatlo", "wydajnosc", "ninja"]
    }
  ],
  courses: [],
  achievements: [
    { id: "first-step", title: { pl: "Pierwszy krok", en: "First step" }, desc: { pl: "Ukończ swoją pierwszą lekcję.", en: "Complete your first lesson." }, icon: "spark" },
    { id: "warm-up", title: { pl: "Rozgrzewka", en: "Warm-up" }, desc: { pl: "Ukończ 5 lekcji.", en: "Complete 5 lessons." }, icon: "zap" },
    { id: "half-way", title: { pl: "Połowa drogi", en: "Halfway" }, desc: { pl: "Ukończ 15 lekcji.", en: "Complete 15 lessons." }, icon: "target" },
    { id: "course-clear", title: { pl: "Zaliczone", en: "Course clear" }, desc: { pl: "Ukończ cały dowolny kurs.", en: "Complete any full course." }, icon: "award" },
    { id: "two-courses", title: { pl: "Kolekcjoner", en: "Collector" }, desc: { pl: "Ukończ dwa kursy.", en: "Complete two courses." }, icon: "layers" },
    { id: "triangle", title: { pl: "Pierwszy trójkąt", en: "First triangle" }, desc: { pl: "Ukończ kurs pierwszego trójkąta.", en: "Finish the first-triangle course." }, icon: "play" },
    { id: "textures", title: { pl: "Teksturuj", en: "Texturing" }, desc: { pl: "Ukończ kurs tekstur i samplerów.", en: "Finish the textures and samplers course." }, icon: "image" },
    { id: "compute", title: { pl: "Równolegle", en: "In parallel" }, desc: { pl: "Ukończ kurs compute.", en: "Finish the compute course." }, icon: "grid" },
    { id: "ninja", title: { pl: "Ninja", en: "Ninja" }, desc: { pl: "Ukończ kurs architektury i debugowania.", en: "Finish the architecture and debugging course." }, icon: "trophy" },
    { id: "notes", title: { pl: "Notatnik", en: "Notebook" }, desc: { pl: "Zapisz notatki do 5 lekcji.", en: "Save notes for 5 lessons." }, icon: "penTool" },
    { id: "streak", title: { pl: "Rytm", en: "Rhythm" }, desc: { pl: "Ucz się 3 dni z rzędu.", en: "Study 3 days in a row." }, icon: "flame" },
    { id: "master", title: { pl: "Mistrz WebGPU", en: "WebGPU master" }, desc: { pl: "Ukończ wszystkie lekcje na platformie.", en: "Complete every lesson on the platform." }, icon: "star" }
  ]
};

(function () {
  const D = window.WEBGPU_DATA;

  /* b(pl, en) — jeden tekst w dwóch językach */
  const b = (pl, en) => ({ pl, en });

  /* Przyjmuje gotową parę {pl,en} albo dwa osobne teksty. */
  const pair = (pl, en) => (
    pl && typeof pl === "object" && typeof pl.pl === "string" && typeof pl.en === "string"
      ? pl
      : b(pl, en)
  );

  const p = (pl, en) => ({ type: "p", text: pair(pl, en) });
  const h = (pl, en) => ({ type: "h", text: pair(pl, en) });
  const lead = (pl, en) => ({ type: "lead", text: pair(pl, en) });
  const list = (...items) => ({ type: "list", items });
  const steps = (...items) => ({ type: "steps", items });
  const tip = (title, text) => ({ type: "tip", title: pair(title), text: pair(text) });
  const warn = (text) => ({ type: "warn", text: pair(text) });
  const note = (title, text) => ({ type: "note", title: pair(title), text: pair(text) });
  const quote = (text, author) => ({ type: "quote", text: pair(text), author });
  const code = (lang, label, text) => ({ type: "code", lang, label: pair(label), text });
  const exercise = (title, text, ...checklist) => ({
    type: "exercise",
    title: pair(title),
    text: pair(text),
    checklist: checklist.map((c) => pair(c))
  });

  /* l(id, title, minutes, xp, summary, blocks) */
  const l = (id, title, minutes, xp, summary, blocks) => ({ id, title, minutes, xp, summary, blocks });

  const c = (course) => {
    course.lessonOrder = [];
    D.paths.forEach((path) => { if (path.courses.indexOf(course.id) !== -1) course.path = path.id; });
    course.modules.forEach((m) => m.lessons.forEach((lesson) => course.lessonOrder.push(lesson)));
    D.courses.push(course);
  };

  const plPlural = (n, one, few, many) => {
    const abs = Math.abs(n);
    if (abs === 1) return one;
    const mod10 = abs % 10;
    const mod100 = abs % 100;
    if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) return few;
    return many;
  };

  const lang = () => (window.LUMEN_LANG === "en" ? "en" : "pl");

  const lessonsLabel = (n, lg) => {
    const l2 = lg || lang();
    if (l2 === "en") return n + (n === 1 ? " lesson" : " lessons");
    return n + " " + plPlural(n, "lekcja", "lekcje", "lekcji");
  };
  const coursesLabel = (n, lg) => {
    const l2 = lg || lang();
    if (l2 === "en") return n + (n === 1 ? " course" : " courses");
    return n + " " + plPlural(n, "kurs", "kursy", "kursów");
  };
  const minutesLabel = (n, lg) => {
    const l2 = lg || lang();
    if (l2 === "en") return n + " min";
    return n + " min";
  };

  window.WD = {
    b, p, h, lead, list, steps, tip, warn, note, quote, code, exercise, l, c,
    plPlural, lessonsLabel, coursesLabel, minutesLabel
  };
})();

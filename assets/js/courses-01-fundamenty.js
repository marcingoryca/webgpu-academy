/* LUMEN — kurs 01: Fundamenty WebGPU / WebGPU foundations */
(function () {
  const { b, p, h, lead, list, tip, warn, note, code, exercise, l, c } = window.WD;

  c({
    id: "fundamenty",
    title: b("Fundamenty WebGPU", "WebGPU foundations"),
    subtitle: b("Jak myśli GPU, czym różni się WebGPU od WebGL i jak uruchomić pierwszy obraz w przeglądarce.", "How the GPU thinks, how WebGPU differs from WebGL, and how to get the first image on screen."),
    level: "basics",
    hours: 3,
    palette: ["#0ea5e9", "#6366f1"],
    motif: "pipeline",
    icon: "compass",
    description: b(
      "Model mentalny, adapter, device, konfiguracja canvasu i pierwszy trójkąt. Kurs prowadzi od pojęć do działającej pętli klatki — bez frameworków i bez ukrywania kosztów, które WebGPU przenosi na programistę.",
      "A mental model, the adapter, the device, canvas configuration and the first triangle. This course goes from concepts to a working frame loop — no frameworks and no hiding the costs WebGPU pushes onto the developer."
    ),
    outcomes: [
      b("Rozumiesz, jak WebGPU mapuje się na Vulkan, Metal i Direct3D 12.", "You understand how WebGPU maps to Vulkan, Metal and Direct3D 12."),
      b("Tworzysz adapter, device i kontekst canvasu z poprawną obsługą błędów.", "You create an adapter, a device and a canvas context with proper error handling."),
      b("Rysujesz pierwszy trójkąt i utrzymujesz stabilną pętlę klatki.", "You draw your first triangle and maintain a stable frame loop.")
    ],
    modules: [
      {
        title: b("Model i start", "Model and startup"),
        lessons: [
          l("f1-01", b("Czym jest WebGPU i jak myśli GPU", "What WebGPU is and how the GPU thinks"), 50, 60,
            b("Jawne API, brak globalnego stanu i odpowiedzialność za kolejność komend.", "An explicit API, no global state and responsibility for command ordering."), [
              lead(b(
                "WebGPU to kontrakt, nie framework. Specyfikacja opisuje obiekty i reguły ich użycia, a odpowiedzialność za kolejność, pamięć i synchronizację przenosi na Ciebie.",
                "WebGPU is a contract, not a framework. The specification describes objects and the rules for using them, and pushes ordering, memory and synchronisation onto you."
              )),
              p(b(
                "W przeglądarce WebGPU jest cienką warstwą nad natywnym API: na Windows zwykle Direct3D 12, na macOS i iOS Metal, na Linuksie Vulkan. Ta sama aplikacja działa wszędzie, ale nie znaczy to, że sterowniki zachowują się identycznie. Różnice widać w limitach, precyzji i wydajności — dlatego WebGPU udostępnia features i limits zamiast udawać, że wszystkie GPU są równe.",
                "In the browser WebGPU is a thin layer over a native API: usually Direct3D 12 on Windows, Metal on macOS and iOS, Vulkan on Linux. The same app runs everywhere, but that does not mean drivers behave identically. Differences show up in limits, precision and performance — which is why WebGPU exposes features and limits instead of pretending all GPUs are equal."
              )),
              h(b("Trzy filary", "Three pillars")),
              p(b(
                "Prawie każdy program WebGPU obraca się wokół trzech obiektów. <strong>GPUDevice</strong> tworzy zasoby i pipeline'y. <strong>GPUQueue</strong> przyjmuje gotowe bufory komend. <strong>GPUCommandEncoder</strong> nagrywa pracę: przejścia renderowania, compute i kopie. GPU nie zna pojęcia sceny ani obiektu — zna zasoby i polecenia.",
                "Almost every WebGPU program revolves around three objects. <strong>GPUDevice</strong> creates resources and pipelines. <strong>GPUQueue</strong> accepts finished command buffers. <strong>GPUCommandEncoder</strong> records work: render passes, compute and copies. The GPU has no concept of a scene or an object — it knows resources and commands."
              )),
              list(
                b("<strong>Jawność.</strong> Każdy bufor, tekstura i pipeline powstaje w konkretnym wywołaniu. Nie ma ukrytego tworzenia zasobów w tle.", "<strong>Explicitness.</strong> Every buffer, texture and pipeline is created by a concrete call. Nothing is created behind your back."),
                b("<strong>Niezmienność pipeline'u.</strong> Stan renderowania jest zamrożony w GPURenderPipeline. Zmiana blendingu oznacza nowy pipeline, nie zmianę flagi.", "<strong>Immutable pipelines.</strong> Render state is frozen in a GPURenderPipeline. Changing blending means a new pipeline, not flipping a flag."),
                b("<strong>Komendy, nie wywołania.</strong> Rysowanie najpierw nagrywasz, potem wysyłasz całą klatkę jednym submit.", "<strong>Commands, not calls.</strong> You record drawing first, then submit the whole frame with one call."),
                b("<strong>WGSL.</strong> Jeden język shaderów dla wszystkich platform, kompilowany przez przeglądarkę.", "<strong>WGSL.</strong> One shader language for every platform, compiled by the browser.")
              ),
              code("JavaScript", b("minimalny start", "minimal startup"), `const adapter = await navigator.gpu.requestAdapter();
if (!adapter) throw new Error("No GPU adapter");

const device = await adapter.requestDevice();
const queue = device.queue;

const encoder = device.createCommandEncoder();
// ... record passes ...
queue.submit([encoder.finish()]);`),
              tip(b("Myśl kategoriami obiektów", "Think in objects"), b(
                "Zamiast „narysuj scenę” myśl: „zaktualizuj uniform buffer, ustaw pipeline, zbinduj grupę, wywołaj draw”. Ta zmiana języka natychmiast porządkuje kod renderera.",
                "Instead of “draw the scene”, think: “update the uniform buffer, set the pipeline, bind the group, issue the draw”. That change of language immediately tidies renderer code."
              )),
              warn(b(
                "WebGPU nie jest WebGL. Nie ma globalnego stanu, a błąd w kolejności komend nie zawsze kończy się wyjątkiem — często dostajesz pusty ekran i komunikat walidacji w konsoli.",
                "WebGPU is not WebGL. There is no global state, and a command ordering mistake does not always throw — you often get a blank screen and a validation message in the console."
              )),
              exercise(b("Mapa pojęć", "Concept map"), b(
                "Utwórz prostą stronę z komunikatem o wsparciu WebGPU. Wypisz w komentarzu, które obiekty utworzysz w pierwszym rendererze i za co odpowiadają.",
                "Create a simple page with a WebGPU support message. In a comment, list the objects you will create in your first renderer and what each is responsible for."
              ),
                b("Strona sprawdza navigator.gpu", "The page checks navigator.gpu"),
                b("Wymieniasz device, queue, encoder i pipeline", "You list device, queue, encoder and pipeline"),
                b("Opisujesz, czym różni się WebGPU od WebGL", "You explain how WebGPU differs from WebGL"))
            ]),

          l("f1-02", b("Adapter, device i granice możliwości", "Adapter, device and the limits of possibility"), 55, 60,
            b("Wybór GPU, wymagane funkcje, limity urządzenia i obsługa utraty kontekstu.", "GPU selection, required features, device limits and handling context loss."), [
              lead(b(
                "Adapter to propozycja GPU od przeglądarki. Device to Twoja sesja na tym GPU. Pomiędzy nimi leży negocjacja: czego naprawdę potrzebujesz i na co pozwala sprzęt.",
                "An adapter is the browser's GPU offer. A device is your session on that GPU. Between them lies a negotiation: what you really need and what the hardware allows."
              )),
              p(b(
                "<code>requestAdapter()</code> może zwrócić null. To nie błąd języka, lecz informacja, że nie ma odpowiedniego GPU — na przykład gdy przeglądarka działa w trybie oszczędzania energii albo karta jest zablokowana. Zawsze sprawdzaj wynik i pokaż użytkownikowi sensowny komunikat.",
                "<code>requestAdapter()</code> may return null. That is not a language error but information that no suitable GPU exists — for example when the browser is in power-saving mode or the card is blocked. Always check the result and show the user a meaningful message."
              )),
              h(b("Funkcje i limity", "Features and limits")),
              p(b(
                "Funkcje są binarne: masz <code>timestamp-query</code> albo nie. Limity są liczbowe: maksymalny rozmiar bufora, liczba bindingów, wymiary tekstur. Nie żądaj wszystkiego „na zapas”, bo urządzenie może odmówić utworzenia, jeśli poprosisz o limit większy niż wspiera adapter. Żądaj tylko tego, czego używasz, i sprawdzaj <code>device.limits</code> w kodzie, który skaluje zasoby.",
                "Features are binary: you have <code>timestamp-query</code> or you do not. Limits are numeric: maximum buffer size, binding counts, texture dimensions. Do not ask for everything “just in case”, because device creation may fail if you request a limit the adapter cannot provide. Ask only for what you use, and read <code>device.limits</code> in code that sizes resources."
              )),
              code("JavaScript", b("negocjacja urządzenia", "device negotiation"), `const adapter = await navigator.gpu.requestAdapter({
  powerPreference: "high-performance"
});
if (!adapter) throw new Error("WebGPU unavailable");

const hasTimestamps = adapter.features.has("timestamp-query");

const device = await adapter.requestDevice({
  requiredFeatures: hasTimestamps ? ["timestamp-query"] : [],
  requiredLimits: {
    maxStorageBufferBindingSize: Math.min(
      adapter.limits.maxStorageBufferBindingSize,
      256 * 1024 * 1024
    )
  }
});

console.log("maxBufferSize:", device.limits.maxBufferSize);
console.log("maxTextureDimension2D:", device.limits.maxTextureDimension2D);`),
              note(b("Adapter info", "Adapter info"), b(
                "Pole <code>adapter.info</code> zawiera vendor, architecture i description. To dane diagnostyczne — nie podejmuj na ich podstawie decyzji o jakości grafiki. Od tego są features i limits.",
                "<code>adapter.info</code> contains vendor, architecture and description. It is diagnostic data — do not base graphics quality decisions on it. Features and limits are for that."
              )),
              h(b("Utrata urządzenia", "Device loss")),
              p(b(
                "GPU może zniknąć: sterownik się zresetuje, karta zostanie wyłączona, użytkownik zamknie laptopa. <code>device.lost</code> to obietnica, która wtedy rozwiązuje się z informacją o powodzie. Dobry renderer zatrzymuje pętlę, zwalnia zasoby i proponuje odtworzenie kontekstu — zamiast rysować w nieskończoność do martwego urządzenia.",
                "The GPU can disappear: the driver resets, the card is disabled, the user closes the laptop. <code>device.lost</code> is a promise that resolves with the reason. A good renderer stops the loop, releases resources and offers to recreate the context — instead of drawing forever into a dead device."
              )),
              code("JavaScript", b("utrata urządzenia", "device loss"), `device.lost.then((info) => {
  console.warn("Device lost:", info.reason, info.message);
  if (info.reason !== "destroyed") {
    // stop the loop and offer to recreate the context
  }
});`),
              tip(b("Fallback adapter", "Fallback adapter"), b(
                "Adapter programowy (SwiftShader lub podobny) pozwala uruchomić aplikację bez GPU, ale jest o rzędy wielkości wolniejszy. Używaj go do testów w CI, nie do codziennej pracy.",
                "A software adapter (SwiftShader or similar) lets the app run without a GPU but is orders of magnitude slower. Use it for CI tests, not daily work."
              )),
              exercise(b("Raport urządzenia", "Device report"), b(
                "Zbuduj stronę, która wypisuje wszystkie funkcje adaptera, wybrane limity i informacje z adapter.info. Sformatuj wynik jako tabelę w DOM.",
                "Build a page that prints all adapter features, selected limits and adapter.info data. Format the output as a table in the DOM."
              ),
                b("Null adapter jest obsłużony", "A null adapter is handled"),
                b("Features są wypisane czytelnie", "Features are listed readably"),
                b("Limity pokazują realne wartości urządzenia", "Limits show real device values"))
            ])
        ]
      },
      {
        title: b("Pierwszy obraz", "First image"),
        lessons: [
          l("f1-03", b("Canvas, shader i pierwszy trójkąt", "Canvas, shader and the first triangle"), 65, 80,
            b("Konfiguracja kontekstu, WGSL, pipeline i draw w jednym przejściu.", "Context configuration, WGSL, pipeline and draw in a single pass."), [
              lead(b(
                "Trójkąt to najmniejszy pełny test pipeline'u: od konfiguracji canvasu, przez kompilację shaderów, po prezentację. Jeśli działa, działa też cała infrastruktura.",
                "A triangle is the smallest complete pipeline test: from canvas configuration through shader compilation to presentation. If it works, the whole infrastructure works."
              )),
              p(b(
                "Canvas nie jest zwykłą teksturą. <code>getContext(\"webgpu\")</code> zwraca kontekst prezentacji, który trzeba skonfigurować z urządzeniem i formatem. Od tego momentu <code>getCurrentTexture()</code> daje teksturę bieżącej klatki — dokładnie tę, którą zobaczy użytkownik po zakończeniu submit.",
                "A canvas is not an ordinary texture. <code>getContext(\"webgpu\")</code> returns a presentation context that must be configured with a device and a format. From then on <code>getCurrentTexture()</code> gives the current frame texture — exactly the one the user sees after submit completes."
              )),
              h(b("Shader w WGSL", "The shader in WGSL")),
              p(b(
                "Vertex shader zwraca pozycję w clip space. Trzy wierzchołki bez bufora wystarczą: indeks wierzchołka wybierze róg trójkąta. Fragment shader zwraca kolor. Oba etapy są funkcjami oznaczonymi atrybutami <code>@vertex</code> i <code>@fragment</code>.",
                "The vertex shader returns a position in clip space. Three vertices without a buffer are enough: the vertex index picks a triangle corner. The fragment shader returns a colour. Both stages are functions marked with <code>@vertex</code> and <code>@fragment</code>."
              )),
              code("WGSL", b("trójkąt", "triangle"), `struct VSOut {
  @builtin(position) pos: vec4f,
  @location(0) color: vec3f,
};

@vertex
fn vs_main(@builtin(vertex_index) i: u32) -> VSOut {
  var p = array<vec2f, 3>(
    vec2f( 0.0,  0.6),
    vec2f(-0.6, -0.5),
    vec2f( 0.6, -0.5)
  );
  var out: VSOut;
  out.pos = vec4f(p[i], 0.0, 1.0);
  out.color = vec3f(0.2, 0.8, 1.0);
  return out;
}

@fragment
fn fs_main(in: VSOut) -> @location(0) vec4f {
  return vec4f(in.color, 1.0);
}`),
              code("JavaScript", b("pipeline i draw", "pipeline and draw"), `const context = canvas.getContext("webgpu");
const format = navigator.gpu.getPreferredCanvasFormat();

context.configure({ device, format, alphaMode: "opaque" });

const module = device.createShaderModule({ code: wgsl });

const pipeline = device.createRenderPipeline({
  layout: "auto",
  vertex: { module, entryPoint: "vs_main" },
  fragment: {
    module,
    entryPoint: "fs_main",
    targets: [{ format }]
  },
  primitive: { topology: "triangle-list" }
});

function frame() {
  const encoder = device.createCommandEncoder();
  const pass = encoder.beginRenderPass({
    colorAttachments: [{
      view: context.getCurrentTexture().createView(),
      clearValue: { r: 0.04, g: 0.05, b: 0.08, a: 1 },
      loadOp: "clear",
      storeOp: "store"
    }]
  });
  pass.setPipeline(pipeline);
  pass.draw(3);
  pass.end();
  device.queue.submit([encoder.finish()]);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);`),
              note(b("Format musi się zgadzać", "Formats must match"), b(
                "Format w <code>context.configure</code> i w <code>fragment.targets[].format</code> musi być identyczny. Najbezpieczniej użyć <code>navigator.gpu.getPreferredCanvasFormat()</code> w obu miejscach.",
                "The format in <code>context.configure</code> and in <code>fragment.targets[].format</code> must be identical. Safest is to use <code>navigator.gpu.getPreferredCanvasFormat()</code> in both places."
              )),
              warn(b(
                "Czarny ekran przy poprawnym kodzie to najczęściej: zły format celu, brak <code>pass.end()</code>, brak <code>submit</code> albo entry point niezgodny z nazwą funkcji. Sprawdzaj konsolę — walidacja zwykle mówi dokładnie, o co chodzi.",
                "A black screen with correct-looking code is usually: wrong target format, missing <code>pass.end()</code>, missing <code>submit</code>, or an entry point that does not match the function name. Check the console — validation usually says exactly what is wrong."
              )),
              exercise(b("Własny trójkąt", "Your own triangle"), b(
                "Zmień kolor na gradient zależny od pozycji i przesuń trójkąt tak, aby nie był wyśrodkowany. Następnie dodaj drugi pipeline z innym shaderem i narysuj oba w jednym passie.",
                "Change the colour to a position-dependent gradient and move the triangle so it is not centred. Then add a second pipeline with a different shader and draw both in one pass."
              ),
                b("Gradient liczy się z pozycji wierzchołka", "The gradient is computed from vertex position"),
                b("Trójkąt jest przesunięty", "The triangle is offset"),
                b("Dwa pipeline'y działają w jednym passie", "Two pipelines work in one pass"))
            ]),

          l("f1-04", b("Pętla klatki, resize i higiena zasobów", "Frame loop, resize and resource hygiene"), 60, 70,
            b("Stabilne 60 fps, poprawny devicePixelRatio, pauza w tle i brak alokacji co klatkę.", "Stable 60 fps, correct devicePixelRatio, background pause and no per-frame allocations."), [
              lead(b(
                "Renderowanie to pętla, nie pojedyncze wywołanie. O jakości decyduje to, co dzieje się między klatkami: kiedy mierzysz czas, kiedy czytasz dane i czego nie alokujesz.",
                "Rendering is a loop, not a single call. Quality is decided by what happens between frames: when you measure time, when you read data and what you do not allocate."
              )),
              p(b(
                "Canvas ma dwa rozmiary: CSS i pikselowy. <code>canvas.width</code> i <code>canvas.height</code> to rozdzielczość renderowania, a styl CSS decyduje o rozmiarze na ekranie. Na ekranie HiDPI musisz pomnożyć rozmiar CSS przez <code>devicePixelRatio</code>, inaczej obraz będzie rozmyty. Po zmianie rozmiaru nie konfigurujesz kontekstu ponownie — WebGPU dopasowuje teksturę prezentacji automatycznie.",
                "A canvas has two sizes: CSS and pixel. <code>canvas.width</code> and <code>canvas.height</code> are the render resolution, while CSS decides the on-screen size. On HiDPI screens multiply the CSS size by <code>devicePixelRatio</code> or the image is blurry. After a resize you do not reconfigure the context — WebGPU adjusts the presentation texture automatically."
              )),
              code("JavaScript", b("resize bez rozmycia", "resize without blur"), `function resize(canvas, devicePixelRatio) {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.floor(rect.width * devicePixelRatio));
  const h = Math.max(1, Math.floor(rect.height * devicePixelRatio));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

window.addEventListener("resize", () => resize(canvas, devicePixelRatio));`),
              h(b("Czego nie robić co klatkę", "What not to do per frame")),
              list(
                b("Nie twórz pipeline'ów ani bind groupów w pętli — przygotuj je raz i przebudowuj tylko przy zmianie materiału.", "Do not create pipelines or bind groups in the loop — build them once and rebuild only when a material changes."),
                b("Nie wywołuj <code>onSubmittedWorkDone()</code> co klatkę — to zatrzymuje potok i obniża fps.", "Do not call <code>onSubmittedWorkDone()</code> every frame — it stalls the pipeline and lowers fps."),
                b("Nie czytaj buforów przez <code>mapAsync</code> w środku klatki — odczyt zaplanuj na później i użyj wyniku w kolejnej klatce.", "Do not read buffers with <code>mapAsync</code> mid-frame — schedule the read and use the result next frame."),
                b("Nie zmieniaj rozmiaru canvasu w każdej klatce — porównuj wymiary i aktualizuj tylko przy realnej zmianie.", "Do not resize the canvas every frame — compare dimensions and update only on a real change.")
              ),
              p(b(
                "W tle karta przeglądarki może wstrzymać <code>requestAnimationFrame</code>. To dobre zachowanie: nie marnujesz GPU, gdy nikt nie patrzy. Po powrocie do zakładki zegar czasu może skoczyć — używaj delty czasu z ograniczeniem, a nie surowej różnicy, jeśli animacja zależy od czasu.",
                "In a background tab the browser may pause <code>requestAnimationFrame</code>. That is good behaviour: you do not waste GPU when nobody is looking. After returning, the time delta may jump — clamp it instead of using the raw difference when animation is time-based."
              )),
              code("JavaScript", b("delta czasu z ograniczeniem", "clamped time delta"), `let last = performance.now();

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;

  update(dt);
  render();

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);`),
              tip(b("Jeden enkoder na klatkę", "One encoder per frame"), b(
                "Na start wystarczy jeden enkoder i jedno submit. Dopiero gdy nagrywasz równolegle na workerach albo potrzebujesz wielu niezależnych strumieni, dziel pracę na kilka buforów komend.",
                "One encoder and one submit are enough to start. Split work into multiple command buffers only when recording in parallel on workers or when you need independent streams."
              )),
              exercise(b("Odporna pętla", "A resilient loop"), b(
                "Dodaj do swojej strony licznik fps, obsługę resize przez ResizeObserver i pauzę po utracie widoczności karty. Sprawdź, że po powrocie obraz nie skacze.",
                "Add an fps counter, ResizeObserver-based resizing and a pause when the tab becomes hidden. Verify the image does not jump when you return."
              ),
                b("Resize respektuje devicePixelRatio", "Resize respects devicePixelRatio"),
                b("FPS jest mierzony z wygładzaniem", "FPS is measured with smoothing"),
                b("Pętla zatrzymuje się po ukryciu karty", "The loop stops when the tab is hidden"))
            ])
        ]
      }
    ],
    project: {
      title: b("Projekt kursu: statyczny obraz", "Course project: a static image"),
      text: b(
        "Zbuduj stronę, która rysuje kompozycję z co najmniej trzech trójkątów w różnych kolorach, poprawnie skaluje się na ekranie HiDPI i wypisuje w konsoli informacje o adapterze. Całość w jednym pliku HTML z osadzonym WGSL.",
        "Build a page that draws a composition of at least three triangles in different colours, scales correctly on HiDPI screens and logs adapter information to the console. Keep it in one HTML file with embedded WGSL."
      ),
      checklist: [
        b("Canvas wypełnia kontener i nie jest rozmyty", "The canvas fills its container and is not blurry"),
        b("Kolory pochodzą z vertex shadera", "Colours come from the vertex shader"),
        b("Brak błędów walidacji w konsoli", "No validation errors in the console"),
        b("Pętla działa po resize", "The loop keeps working after resize")
      ]
    }
  });
})();

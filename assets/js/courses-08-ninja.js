/* LUMEN — kurs 08: Architektura i debug / Architecture and debugging */
(function () {
  const { b, p, h, lead, list, tip, warn, note, code, exercise, l, c } = window.WD;

  c({
    id: "ninja",
    title: b("Ninja: architektura i debug", "Ninja: architecture and debugging"),
    subtitle: b("Graf przejść, pule zasobów, worker z OffscreenCanvas i systematyczne debugowanie.", "A pass graph, resource pools, an OffscreenCanvas worker and systematic debugging."),
    level: "ninja",
    hours: 4,
    palette: ["#312e81", "#8b5cf6"],
    motif: "ninja",
    icon: "trophy",
    description: b(
      "Ostatni kurs nie uczy nowego API — uczy, jak złożyć z niego system. Graf przejść, pule zasobów, renderowanie w workerze, obsługa błędów i lista kontrolna optymalizacji, która nie opiera się na przesądach.",
      "The final course teaches no new API — it teaches how to assemble a system from it. A pass graph, resource pools, worker rendering, error handling and an optimisation checklist that is not based on superstition."
    ),
    outcomes: [
      b("Projektujesz renderer jako graf przejść z jawnymi zależnościami.", "You design a renderer as a pass graph with explicit dependencies."),
      b("Przenosisz pętlę renderowania do workera z OffscreenCanvas.", "You move the render loop into a worker with OffscreenCanvas."),
      b("Diagnozujesz błędy walidacji, utratę urządzenia i spadki wydajności.", "You diagnose validation errors, device loss and performance drops.")
    ],
    modules: [
      {
        title: b("System", "System"),
        lessons: [
          l("n8-01", b("Graf przejść i pule zasobów", "Pass graph and resource pools"), 70, 100,
            b("Zależności zamiast ręcznej kolejności oraz tekstury, które nie tworzą się co klatkę.", "Dependencies instead of manual ordering, and textures that are not created every frame." ), [
              lead(b(
                "Mały renderer mieści się w jednej funkcji. Duży potrzebuje struktury: co czyta, co pisze i kiedy wynik jest jeszcze potrzebny. Graf przejść zamienia kolejność wywołań w jawną zależność danych.",
                "A small renderer fits in one function. A large one needs structure: what each pass reads, what it writes and when its result is still needed. A pass graph turns call order into explicit data dependency."
              )),
              p(b(
                "Każdy pass deklaruje zasoby wejściowe i wyjściowe. Graf sortuje je topologicznie, wykrywa cykle i pozwala wyciąć passy, których wynik nie jest używany — na przykład cień, gdy światło jest wyłączone. To także miejsce na automatyczne dobieranie formatów i rozdzielczości pośrednich.",
                "Every pass declares input and output resources. The graph sorts them topologically, detects cycles and lets you cull passes whose output is unused — a shadow pass when the light is off, for example. It is also the place to choose intermediate formats and resolutions automatically."
              )),
              code("JavaScript", b("szkic grafu", "graph sketch"), `const passes = [
  { name: "shadow", reads: [], writes: ["shadowMap"] },
  { name: "gbuffer", reads: ["shadowMap"], writes: ["albedo", "normal", "depth"] },
  { name: "lighting", reads: ["albedo", "normal", "depth", "shadowMap"], writes: ["hdr"] },
  { name: "bloom", reads: ["hdr"], writes: ["bloom"] },
  { name: "composite", reads: ["hdr", "bloom"], writes: ["canvas"] }
];

// topological sort + culling passes,
// whose result does not reach "canvas"`),
              h(b("Pule zasobów", "Resource pools")),
              p(b(
                "Tworzenie tekstury 4K co klatkę to gwarantowany spadek wydajności i fragmentacja pamięci. Pula trzyma zasoby wolnе po przejściu i wydaje je ponownie, gdy potrzebny jest podobny rozmiar i format. Klucz to format, wymiary, usage i sampleCount — wszystko, co wpływa na zgodność.",
                "Creating a 4K texture every frame guarantees a performance drop and memory fragmentation. A pool keeps resources free after a pass and hands them out again when a similar size and format is needed. The key is format, dimensions, usage and sampleCount — everything that affects compatibility."
              )),
              list(
                b("<strong>Transient</strong> — zasoby żyjące w obrębie klatki; zwracane do puli po composite.", "<strong>Transient</strong> — resources living within a frame; returned to the pool after composite."),
                b("<strong>Persistent</strong> — zasoby sceny: siatki, tekstury, mapy cieni. Zarządzane przez właściciela, nie przez pulę.", "<strong>Persistent</strong> — scene resources: meshes, textures, shadow maps. Owned by their owner, not the pool."),
                b("<strong>Klucz</strong> — nigdy nie zakładaj, że dwie tekstury „się zamienią”, jeśli różnią się usage lub sampleCount.", "<strong>Key</strong> — never assume two textures are interchangeable if usage or sampleCount differ."),
                b("<strong>Limit</strong> — pula powinna mieć górny rozmiar; po przekroczeniu zwalniaj najdawniej używane zasoby.", "<strong>Limit</strong> — the pool needs a maximum size; beyond it release least recently used resources.")
              ),
              note(b("Brak aliasingu", "No aliasing"), b(
                "WebGPU nie pozwala nakładać dwóch tekstur na tę samą pamięć. Nie ma więc klasycznego aliasingu z Vulkanu — oszczędność uzyskujesz przez ponowne użycie i mniejsze formaty, nie przez współdzielenie adresów.",
                "WebGPU does not let two textures alias the same memory. There is no Vulkan-style aliasing — you save through reuse and smaller formats, not shared addresses."
              )),
              tip(b("Nazwij wszystko", "Label everything"), b(
                "Etykiety zasobów i passów to nie kosmetyka. W komunikacie walidacji bez etykiety widzisz „GPUBuffer”, z etykietą — „instance-data”. Ta różnica to godziny.",
                "Resource and pass labels are not cosmetic. Without a label validation says “GPUBuffer”; with one it says “instance-data”. That difference is hours."
              )),
              exercise(b("Graf i pula", "Graph and pool"), b(
                "Zaimplementuj prosty graf dla cienia, sceny i postprocessingu. Dodaj wyłączanie passu cienia i pulę tekstur pośrednich. Zweryfikuj, że liczba alokacji nie rośnie z każdą klatką.",
                "Implement a simple graph for shadow, scene and postprocessing. Add shadow pass toggling and an intermediate texture pool. Verify allocation count does not grow every frame."
              ),
                b("Passy są sortowane po zależnościach", "Passes are sorted by dependencies"),
                b("Wyłączony pass nie jest wykonywany", "A disabled pass is not executed"),
                b("Pula nie rośnie w nieskończoność", "The pool does not grow indefinitely"))
            ]),

          l("n8-02", b("Worker, OffscreenCanvas i transfer danych", "Worker, OffscreenCanvas and data transfer"), 65, 90,
            b("Renderowanie poza wątkiem głównym i koszt komunikacji, o którym się zapomina.", "Rendering off the main thread and the communication cost people forget."), [
              lead(b(
                "Główny wątek obsługuje UI, więc każda milisekunda w pętli renderowania to potencjalne zacięcie interfejsu. OffscreenCanvas pozwala przenieść cały rendering do workera.",
                "The main thread handles UI, so every millisecond in the render loop is a potential interface hitch. OffscreenCanvas lets you move the whole renderer into a worker."
              )),
              p(b(
                "Przekazujesz canvas metodą <code>transferControlToOffscreen()</code> i wysyłasz go do workera jako transferable. Worker tworzy własny device i kontekst, a komunikaty dotyczą rozmiaru, danych sceny i parametrów kamery — nie każdej klatki. Pamiętaj, że po transferze oryginalny canvas na stronie jest tylko miejscem prezentacji i nie można na nim rysować.",
                "You pass the canvas with <code>transferControlToOffscreen()</code> and send it to the worker as a transferable. The worker creates its own device and context, and messages concern size, scene data and camera parameters — not every frame. Remember that after transfer the original canvas on the page is only a presentation surface and cannot be drawn into."
              )),
              code("JavaScript", b("przekazanie canvasu", "transferring the canvas"), `// main.js
const canvas = document.querySelector("canvas");
const offscreen = canvas.transferControlToOffscreen();
const worker = new Worker("renderer.js", { type: "module" });

worker.postMessage({ type: "init", canvas: offscreen }, [offscreen]);

const rect = canvas.getBoundingClientRect();
worker.postMessage({
  type: "resize",
  width: rect.width * devicePixelRatio,
  height: rect.height * devicePixelRatio
});`),
              code("JavaScript", b("worker", "worker"), `// renderer.js
let context, device, format;

self.onmessage = async (event) => {
  const msg = event.data;

  if (msg.type === "init") {
    const adapter = await navigator.gpu.requestAdapter();
    device = await adapter.requestDevice();
    context = msg.canvas.getContext("webgpu");
    format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device, format, alphaMode: "opaque" });
    requestAnimationFrame(frame);
  }

  if (msg.type === "resize") {
    // set canvas.width/height here
  }
};

function frame() {
  // recording and submit
  requestAnimationFrame(frame);
}`),
              list(
                b("<strong>Transferable</strong> — ArrayBuffer przenoszony bez kopii; po transferze źródło jest puste.", "<strong>Transferable</strong> — an ArrayBuffer moved without copying; the source becomes empty after transfer."),
                b("<strong>Structured clone</strong> — obiekty są kopiowane; duże tablice kosztują i blokują oba wątki.", "<strong>Structured clone</strong> — objects are copied; large arrays cost and block both threads."),
                b("<strong>SharedArrayBuffer</strong> — współdzielona pamięć, ale wymaga nagłówków COOP/COEP i ostrożności z synchronizacją.", "<strong>SharedArrayBuffer</strong> — shared memory, but needs COOP/COEP headers and careful synchronisation."),
                b("<strong>Komunikaty</strong> — wysyłaj stan, nie strumień klatek. Im mniej postMessage, tym lepiej.", "<strong>Messages</strong> — send state, not a frame stream. Fewer postMessage calls is better.")
              ),
              note(b("Brak DOM w workerze", "No DOM in a worker"), b(
                "W workerze nie ma DOM ani <code>Image</code>. Obrazy ładujesz przez <code>fetch</code> i <code>createImageBitmap</code>. Tekst i UI zostaw na stronie.",
                "A worker has no DOM or <code>Image</code>. Load images with <code>fetch</code> and <code>createImageBitmap</code>. Keep text and UI on the page."
              )),
              tip(b("Mierz komunikację", "Measure messaging"), b(
                "Przy 60 fps masz 16 ms na klatkę. Jeśli postMessage z danymi trwa 3 ms, właśnie zjadłeś jedną piątą budżetu. Przenoś dane raz przy zmianie sceny, nie co klatkę.",
                "At 60 fps you have 16 ms per frame. If a data postMessage takes 3 ms, you just ate a fifth of the budget. Move data once on scene change, not every frame."
              )),
              warn(b(
                "Nie zakładaj, że worker zwolni Cię z optymalizacji. Wąskie gardło GPU pozostaje wąskim gardłem — przeniesienie CPU tylko odsłania prawdziwy limit.",
                "Do not assume a worker frees you from optimisation. A GPU bottleneck stays a GPU bottleneck — moving CPU work only reveals the real limit."
              )),
              exercise(b("Renderer w workerze", "A renderer in a worker"), b(
                "Przenieś dotychczasowy renderer do workera. Zostaw na stronie panel z fps i suwakiem ekspozycji, a dane wysyłaj jako komunikaty. Sprawdź, że UI nie zacina się podczas ładowania tekstur.",
                "Move your existing renderer into a worker. Keep an fps panel and exposure slider on the page and send data as messages. Verify the UI does not hitch while textures load."
              ),
                b("Canvas jest przekazany jako OffscreenCanvas", "The canvas is transferred as OffscreenCanvas"),
                b("Resize działa po obu stronach", "Resize works on both sides"),
                b("UI pozostaje responsywne", "The UI stays responsive"))
            ])
        ]
      },
      {
        title: b("Diagnoza", "Diagnosis"),
        lessons: [
          l("n8-03", b("Debugowanie: od czarnego ekranu do przyczyny", "Debugging: from black screen to cause"), 60, 85,
            b("Error scopes, etykiety, utrata urządzenia i lista kontrolna najczęstszych błędów.", "Error scopes, labels, device loss and a checklist of the most common failures."), [
              lead(b(
                "WebGPU rzadko rzuca wyjątki. Błędy walidacji trafiają do konsoli lub do error scopes, a obraz po prostu się nie pojawia. Dobry debuger to proces, nie intuicja.",
                "WebGPU rarely throws. Validation errors go to the console or an error scope and the image simply does not appear. Good debugging is a process, not intuition."
              )),
              p(b(
                "Zacznij od sprawdzenia, czy urządzenie i kontekst istnieją. Potem skompiluj shadery i wypisz <code>getCompilationInfo()</code>. Następnie otocz podejrzane wywołania <code>pushErrorScope(\"validation\")</code> i wypisz wynik z <code>popErrorScope()</code>. Na końcu dodaj globalny handler <code>uncapturederror</code>, żeby nie przegapić niczego poza zakresem.",
                "Start by checking that the device and context exist. Then compile shaders and print <code>getCompilationInfo()</code>. Next wrap suspicious calls in <code>pushErrorScope(\"validation\")</code> and print the <code>popErrorScope()</code> result. Finally add a global <code>uncapturederror</code> handler so nothing outside the scopes is missed."
              )),
              code("JavaScript", b("zakres walidacji", "a validation scope"), `device.pushErrorScope("validation");

const pipeline = device.createRenderPipeline({
  /* ... */
});

const error = await device.popErrorScope();
if (error) {
  console.error("Pipeline:", error.message);
}

device.addEventListener("uncapturederror", (e) => {
  console.error("Uncaptured:", e.error.message);
});`),
              h(b("Lista kontrolna czarnego ekranu", "Black screen checklist")),
              list(
                b("Czy <code>submit</code> zostało wywołane, a pass zamknięty przez <code>end()</code>?", "Was <code>submit</code> called and the pass closed with <code>end()</code>?"),
                b("Czy format pipeline'u zgadza się z formatem celu?", "Does the pipeline format match the target format?"),
                b("Czy entry point istnieje i ma właściwy etap?", "Does the entry point exist and match the stage?"),
                b("Czy bufor ma usage wymagany przez binding (VERTEX, UNIFORM, STORAGE)?", "Does the buffer have the usage the binding requires (VERTEX, UNIFORM, STORAGE)?"),
                b("Czy dane są w zakresie 0–1, a kamera nie patrzy w pustkę?", "Is data within 0–1 and is the camera not looking at nothing?"),
                b("Czy bind group jest ustawiony przed draw i w rosnącej kolejności?", "Is the bind group set before draw and in ascending order?"),
                b("Czy tekstura ma poprawny widok (aspect, mip, warstwy)?", "Does the texture have the correct view (aspect, mip, layers)?")
              ),
              note(b("Utrata urządzenia", "Device loss"), b(
                "Jeśli <code>device.lost</code> rozwiązuje się z reason „unknown”, sterownik padł. Zapisz komunikat, zatrzymaj pętlę i zaproponuj odświeżenie. Nie próbuj reanimować tego samego urządzenia.",
                "If <code>device.lost</code> resolves with reason “unknown”, the driver crashed. Log the message, stop the loop and offer a reload. Do not try to revive the same device."
              )),
              tip(b("Minimalny przypadek", "Minimum case"), b(
                "Gdy nie wiesz, gdzie jest błąd, usuń wszystko poza jednym trójkątem. Działający minimalny przypadek to punkt odniesienia; dokładaj elementy po jednym.",
                "When you do not know where the bug is, remove everything except one triangle. A working minimum is a reference point; add elements one at a time."
              )),
              warn(b(
                "Nie wyciszaj walidacji, żeby „działało szybciej”. Ostrzeżenia, które ignorujesz, wracają jako artefakty na innym GPU albo po aktualizacji sterownika.",
                "Do not silence validation to “make it faster”. Warnings you ignore return as artefacts on another GPU or after a driver update."
              )),
              exercise(b("Polowanie na błąd", "Bug hunt"), b(
                "Celowo zepsuj pipeline: zły format, brakujący binding, zła kolejność setBindGroup. Za każdym razem odczytaj komunikat i zapisz, jaka informacja pozwoliła znaleźć przyczynę.",
                "Deliberately break the pipeline: wrong format, missing binding, wrong setBindGroup order. Each time read the message and note which information identified the cause."
              ),
                b("Każdy błąd ma opis przyczyny", "Each bug has a described cause"),
                b("Naprawa jest potwierdzona obrazem", "The fix is confirmed visually"),
                b("Walidacja nie zgłasza ostrzeżeń", "Validation reports no warnings"))
            ]),

          l("n8-04", b("Ostatnia optymalizacja: lista kontrolna", "Final optimisation: the checklist"), 65, 90,
            b("Precyzja, rozgałęzienia, overdraw i pasmo pamięci — co naprawdę kosztuje.", "Precision, branches, overdraw and memory bandwidth — what actually costs."), [
              lead(b(
                "Optymalizacja shadera to nie skracanie kodu, lecz zmniejszanie pracy na piksel i na bajt. GPU czeka na pamięć częściej niż na instrukcje.",
                "Shader optimisation is not shortening code but reducing work per pixel and per byte. The GPU waits on memory more often than on instructions."
              )),
              p(b(
                "Największe zyski daje kolejność: mniej overdraw, mniej tekstur na piksel, mniejsza precyzja, mniej odczytów z pamięci. Dopiero potem mikrooptymalizacje. Zmierz koszt przed i po, bo intuicja w shaderach myli — rozgałęzienie, które „na pewno jest drogie”, bywa darmowe, gdy cała grupa podejmuje tę samą decyzję.",
                "The biggest wins come from ordering: less overdraw, fewer textures per pixel, lower precision, fewer memory reads. Micro-optimisations come after. Measure cost before and after, because shader intuition misleads — a branch that “must be expensive” is free when the whole group makes the same decision."
              )),
              list(
                b("<strong>Overdraw</strong> — sortuj od przodu, używaj depth prepass, unikaj ogromnych przezroczystych płaszczyzn.", "<strong>Overdraw</strong> — sort front to back, use a depth prepass, avoid huge transparent planes."),
                b("<strong>Pasmo</strong> — łączenie tekstur w tablice i mniejsze formaty redukują odczyty.", "<strong>Bandwidth</strong> — texture arrays and smaller formats reduce reads."),
                b("<strong>Precyzja</strong> — <code>f16</code> (funkcja <code>shader-f16</code>) wystarcza do kolorów i normalnych; nie używaj jej do współrzędnych świata.", "<strong>Precision</strong> — <code>f16</code> (the <code>shader-f16</code> feature) suffices for colour and normals; do not use it for world coordinates."),
                b("<strong>Rozgałęzienia</strong> — kosztują przy rozjeździe w obrębie grupy; unikaj per-piksel warunków zależnych od tekstury.", "<strong>Branches</strong> — costly when a group diverges; avoid per-pixel conditions driven by a texture."),
                b("<strong>Pochodne</strong> — <code>dpdx</code>/<code>dpdy</code> są tanie, ale <code>fwidth</code> na całym ekranie bywa kosztowny przy MSAA.", "<strong>Derivatives</strong> — <code>dpdx</code>/<code>dpdy</code> are cheap, but <code>fwidth</code> across the screen can cost with MSAA."),
                b("<strong>Async pipeline</strong> — <code>createRenderPipelineAsync</code> eliminuje zacięcia przy kompilacji.", "<strong>Async pipelines</strong> — <code>createRenderPipelineAsync</code> removes compilation hitches."),
                b("<strong>Rozdzielczość</strong> — renderuj pośrednie passy w połowie rozdzielczości, gdy jakość na to pozwala.", "<strong>Resolution</strong> — render intermediate passes at half resolution when quality allows."),
                b("<strong>Odczyt</strong> — każdy <code>mapAsync</code> w klatce to potencjalne zatrzymanie; przenieś odczyty poza pętlę.", "<strong>Readback</strong> — every <code>mapAsync</code> in a frame is a potential stall; move reads out of the loop.")
              ),
              code("JSON", b("arkusz pomiarów", "measurement sheet"), `{
  "scene": "50k instances",
  "gpu_ms_median": 8.4,
  "draw_calls": 12,
  "pipeline_switches": 4,
  "texture_mb": 84,
  "resolution": "1920x1080 @ dpr 2",
  "changes": [
    { "what": "depth prepass", "before": 8.4, "after": 7.9 },
    { "what": "rgba8 albedo", "before": 7.9, "after": 7.4 }
  ]
}`),
              note(b("Nie optymalizuj na ślepo", "Do not optimise blindly"), b(
                "Zły pomiar jest gorszy niż brak pomiaru, bo daje pewność siebie bez podstaw. Zapisuj wersję, sprzęt, rozdzielczość i medianę z wielu klatek.",
                "A bad measurement is worse than none because it gives confidence without basis. Record version, hardware, resolution and a median over many frames."
              )),
              tip(b("Budżet zamiast celu", "Budget instead of a target"), b(
                "Zamiast „chcę 60 fps” przyjmij budżet: 16.6 ms na klatkę, z czego 8 ms scena, 3 ms cienie, 2 ms postprocessing, reszta zapas. Wiesz wtedy, gdzie ciąć.",
                "Instead of “I want 60 fps”, set a budget: 16.6 ms per frame, of which 8 ms scene, 3 ms shadows, 2 ms postprocessing, the rest headroom. Then you know where to cut."
              )),
              exercise(b("Jedna optymalizacja", "One optimisation"), b(
                "Wybierz najdroższy pass i wykonaj jedną zmianę: mniejszy format, depth prepass albo połowę rozdzielczości. Zmierz medianę przed i po, opisz wynik w notatce.",
                "Pick the most expensive pass and make one change: smaller format, depth prepass or half resolution. Measure the median before and after and describe the result in a note."
              ),
                b("Zmiana jest pojedyncza", "The change is single"),
                b("Pomiar jest powtarzalny", "The measurement is repeatable"),
                b("Wniosek jest zapisany", "The conclusion is recorded"))
            ])
        ]
      }
    ],
    project: {
      title: b("Projekt końcowy: mini-renderer", "Final project: a mini renderer"),
      text: b(
        "Złóż wszystko w mały renderer: graf przejść, pulę tekstur, cienie, HDR i renderowanie w workerze. Dodaj panel diagnostyczny z czasem GPU, liczbą draw calli i pamięcią. To projekt, który możesz pokazać — i punkt wyjścia do własnej gry lub wizualizacji.",
        "Assemble everything into a small renderer: a pass graph, texture pool, shadows, HDR and worker rendering. Add a diagnostics panel with GPU time, draw calls and memory. It is a project you can show — and a starting point for your own game or visualisation."
      ),
      checklist: [
        b("Graf wycina nieużywane passy", "The graph culls unused passes"),
        b("Brak alokacji zasobów co klatkę", "No per-frame resource allocation"),
        b("Pomiar GPU jest widoczny w UI", "GPU timing is visible in the UI"),
        b("Renderer działa po resize i w tle", "The renderer survives resize and backgrounding")
      ]
    }
  });
})();

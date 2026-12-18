/* LUMEN — kurs 04: Pipeline i głębia / Pipelines and depth */
(function () {
  const { b, p, h, lead, list, tip, warn, note, code, exercise, l, c } = window.WD;

  c({
    id: "pipeline",
    title: b("Render pipeline i głębia", "Render pipelines and depth"),
    subtitle: b("Niezmienny stan, blending, MSAA, instancje i wiele przejść w jednej klatce.", "Immutable state, blending, MSAA, instancing and multiple passes in one frame."),
    level: "mid",
    hours: 3,
    palette: ["#10b981", "#0ea5e9"],
    motif: "layers",
    icon: "layers",
    description: b(
      "Pipeline to zamrożony opis całego stanu renderowania. Kurs pokazuje, jak go projektować świadomie: od cullingu i blendu, przez głębię i MSAA, po instancing, indirect draw i render bundles.",
      "A pipeline is a frozen description of the entire render state. This course shows how to design it deliberately: from culling and blending through depth and MSAA to instancing, indirect draws and render bundles."
    ),
    outcomes: [
      b("Projektujesz warianty pipeline'ów zamiast przełączać globalny stan.", "You design pipeline variants instead of switching global state."),
      b("Poprawnie konfigurujesz głębię, MSAA i resolve.", "You configure depth, MSAA and resolve correctly."),
      b("Rysujesz tysiące instancji i używasz indirect draw oraz render bundles.", "You draw thousands of instances and use indirect draws and render bundles.")
    ],
    modules: [
      {
        title: b("Stan i obraz", "State and image"),
        lessons: [
          l("p4-01", b("Stan pipeline'u: topologia, culling, blending", "Pipeline state: topology, culling, blending"), 55, 70,
            b("Wszystko, co niezmienne, i konsekwencje tej niezmienności.", "Everything that is immutable, and the consequences of that immutability."), [
              lead(b(
                "W WebGPU nie ma funkcji typu „włącz blending”. Jest deskryptor, który opisuje cały stan naraz. Pipeline tworzysz raz, a potem tylko go bindujesz.",
                "WebGPU has no “enable blending” call. There is a descriptor describing all state at once. You create the pipeline once, then only bind it."
              )),
              p(b(
                "Topologia decyduje, jak wierzchołki łączą się w prymitywy: <code>triangle-list</code>, <code>triangle-strip</code>, <code>line-list</code>, <code>point-list</code>. <code>frontFace</code> i <code>cullMode</code> decydują, które trójkąty w ogóle trafią do rasteryzacji. Odrzucenie tylnych ścian to darmowy zysk wydajności — o ile wiesz, jak zbudowana jest siatka.",
                "Topology decides how vertices form primitives: <code>triangle-list</code>, <code>triangle-strip</code>, <code>line-list</code>, <code>point-list</code>. <code>frontFace</code> and <code>cullMode</code> decide which triangles reach rasterisation at all. Back-face culling is free performance — if you know how the mesh is built."
              )),
              code("JavaScript", b("stan przezroczystości", "transparency state"), `const pipeline = device.createRenderPipeline({
  layout: pipelineLayout,
  vertex: { module, entryPoint: "vs_main", buffers: [vertexLayout] },
  fragment: {
    module,
    entryPoint: "fs_main",
    targets: [{
      format,
      blend: {
        color: {
          srcFactor: "src-alpha",
          dstFactor: "one-minus-src-alpha",
          operation: "add"
        },
        alpha: {
          srcFactor: "one",
          dstFactor: "one-minus-src-alpha",
          operation: "add"
        }
      },
      writeMask: GPUColorWrite.ALL
    }]
  },
  primitive: {
    topology: "triangle-list",
    frontFace: "ccw",
    cullMode: "back"
  }
});`),
              h(b("Warianty zamiast flag", "Variants instead of flags")),
              p(b(
                "Każda kombinacja blendu, formatu i cullingu to osobny pipeline. To nie wada, lecz okazja: zamiast rozgałęzień w kodzie masz jawną listę wariantów, którą można skompilować asynchronicznie. Trzymaj je w mapie pod kluczem (materiał, tryb, format) i pobieraj w czasie renderowania.",
                "Every combination of blend, format and culling is a separate pipeline. That is not a flaw but an opportunity: instead of branches in code you get an explicit variant list that can compile asynchronously. Keep them in a map keyed by (material, mode, format) and fetch them at render time."
              )),
              note(b("writeMask", "writeMask"), b(
                "writeMask pozwala pisać tylko do wybranych kanałów — przydatne przy maskach i debugowaniu. Domyślnie wszystkie kanały są zapisywane.",
                "writeMask writes only selected channels — useful for masks and debugging. By default all channels are written."
              )),
              tip(b("Premultiplied alpha", "Premultiplied alpha"), b(
                "Wiele nowoczesnych potoków używa alfa premultiplied: kolor jest już pomnożony przez alfa, więc blend to <code>srcFactor: \"one\"</code>. Mniej artefaktów przy wielokrotnym składaniu.",
                "Many modern pipelines use premultiplied alpha: colour is already multiplied by alpha, so blending uses <code>srcFactor: \"one\"</code>. Fewer artefacts when compositing repeatedly."
              )),
              warn(b(
                "Pipeline musi być zgodny z formatami attachmentów. Renderowanie pipeline'u z formatem <code>rgba8unorm</code> do celu <code>bgra8unorm</code> to błąd walidacji, nawet jeśli oba mają 8 bitów na kanał.",
                "A pipeline must match attachment formats. Rendering a pipeline with <code>rgba8unorm</code> into a <code>bgra8unorm</code> target is a validation error even though both are 8 bits per channel."
              )),
              exercise(b("Trzy warianty", "Three variants"), b(
                "Zbuduj jeden shader i trzy pipeline'y: nieprzezroczysty, alfa-blend i addytywny. Narysuj nakładające się kwadraty i sprawdź, że kolejność ma znaczenie tylko dla alfa-blendu.",
                "Build one shader and three pipelines: opaque, alpha-blended and additive. Draw overlapping quads and verify order matters only for alpha blending."
              ),
                b("Wszystkie warianty powstają z jednego modułu", "All variants come from one module"),
                b("Culling nie psuje widoczności", "Culling does not break visibility"),
                b("Blend wygląda poprawnie na tle", "Blending looks correct over a background"))
            ]),

          l("p4-02", b("Głębia, MSAA i resolve", "Depth, MSAA and resolve"), 60, 80,
            b("Test głębi, tekstury wielopróbkowe i koszt wygładzania krawędzi.", "Depth testing, multisampled textures and the cost of edge smoothing."), [
              lead(b(
                "Bez głębi trójkąty rysują się w kolejności wywołań. Z głębią GPU decyduje, który fragment jest bliżej kamery — niezależnie od kolejności geometrii.",
                "Without depth, triangles draw in call order. With depth, the GPU decides which fragment is closer to the camera — regardless of geometry order."
              )),
              p(b(
                "Attachment głębi to tekstura w formacie <code>depth24plus</code> lub <code>depth32float</code>. Pipeline deklaruje ten sam format, <code>depthCompare: \"less\"</code> i <code>depthWriteEnabled: true</code>. Pass czyści głębię do 1.0 i zapisuje wynik. Jeśli pipeline nie ma <code>depthStencil</code>, a pass ma attachment głębi, walidacja zgłosi niezgodność.",
                "The depth attachment is a texture in <code>depth24plus</code> or <code>depth32float</code>. The pipeline declares the same format, <code>depthCompare: \"less\"</code> and <code>depthWriteEnabled: true</code>. The pass clears depth to 1.0 and stores the result. If the pipeline lacks <code>depthStencil</code> while the pass has a depth attachment, validation reports a mismatch."
              )),
              code("JavaScript", b("pass z głębią", "a pass with depth"), `const depthTexture = device.createTexture({
  size: [canvas.width, canvas.height],
  format: "depth24plus",
  usage: GPUTextureUsage.RENDER_ATTACHMENT
});

const pass = encoder.beginRenderPass({
  colorAttachments: [{
    view: context.getCurrentTexture().createView(),
    loadOp: "clear",
    storeOp: "store",
    clearValue: { r: 0.05, g: 0.06, b: 0.09, a: 1 }
  }],
  depthStencilAttachment: {
    view: depthTexture.createView(),
    depthClearValue: 1.0,
    depthLoadOp: "clear",
    depthStoreOp: "store"
  }
});`),
              h(b("MSAA", "MSAA")),
              p(b(
                "Wygładzanie krawędzi wymaga tekstury z <code>sampleCount: 4</code> jako celu i zwykłej tekstury jako <code>resolveTarget</code>. Canvas ma zawsze jedną próbkę, więc nie renderujesz do niego bezpośrednio w MSAA — renderujesz do tekstury 4× i rozwiązujesz wynik do widoku canvasu. Koszt: czterokrotnie więcej pamięci i pracy fragmentów.",
                "Edge smoothing needs a texture with <code>sampleCount: 4</code> as the target and a regular texture as <code>resolveTarget</code>. The canvas always has one sample, so you do not render MSAA into it directly — render into a 4× texture and resolve the result into the canvas view. Cost: four times the memory and fragment work."
              )),
              code("JavaScript", b("MSAA z resolve", "MSAA with resolve"), `const msaa = device.createTexture({
  size: [canvas.width, canvas.height],
  format,
  sampleCount: 4,
  usage: GPUTextureUsage.RENDER_ATTACHMENT
});

const pass = encoder.beginRenderPass({
  colorAttachments: [{
    view: msaa.createView(),
    resolveTarget: context.getCurrentTexture().createView(),
    loadOp: "clear",
    storeOp: "discard", // the result goes to resolveTarget anyway
    clearValue: { r: 0, g: 0, b: 0, a: 1 }
  }]
});`),
              note(b("discard po resolve", "discard after resolve"), b(
                "Gdy używasz <code>resolveTarget</code>, zapis tekstury MSAA nie jest potrzebny. <code>storeOp: \"discard\"</code> oszczędza przepustowość, bo wynik już został rozwiązany.",
                "When using <code>resolveTarget</code> the MSAA texture does not need storing. <code>storeOp: \"discard\"</code> saves bandwidth because the result is already resolved."
              )),
              tip(b("Depth prepass", "Depth prepass"), b(
                "Najpierw narysuj geometrię tylko do głębi, potem pełny shading z <code>depthCompare: \"equal\"</code>. Nadmiarowe fragmenty zostaną odrzucone wcześniej, co przy drogich shaderach daje realny zysk.",
                "First draw geometry into depth only, then full shading with <code>depthCompare: \"equal\"</code>. Overdrawn fragments are rejected earlier, a real win with expensive shaders."
              )),
              warn(b(
                "Po zmianie rozmiaru canvasu odtwórz tekstury głębi i MSAA. Stara tekstura ma inne wymiary niż nowy cel koloru i pass zostanie odrzucony.",
                "After resizing the canvas, recreate depth and MSAA textures. The old texture has different dimensions than the new colour target and the pass is rejected."
              )),
              exercise(b("Porównanie kosztu", "Cost comparison"), b(
                "Zmierz czas klatki bez MSAA, z MSAA 4× i z depth prepass. Użyj timestamp queries, jeśli są dostępne, albo licznika fps z wygładzaniem.",
                "Measure frame time without MSAA, with 4× MSAA and with a depth prepass. Use timestamp queries when available, or a smoothed fps counter."
              ),
                b("Wszystkie trzy warianty działają", "All three variants work"),
                b("Krawędzie są wygładzone tylko z MSAA", "Edges are smoothed only with MSAA"),
                b("Pomiar jest powtarzalny", "The measurement is repeatable"))
            ])
        ]
      },
      {
        title: b("Skala i porządek", "Scale and order"),
        lessons: [
          l("p4-03", b("Instancing i indirect draw", "Instancing and indirect draws"), 60, 80,
            b("Tysiące obiektów bez tysiąca draw calli i argumenty rysowania z GPU.", "Thousands of objects without thousands of draw calls, and draw arguments from the GPU."), [
              lead(b(
                "Instancing to jeden draw i wiele kopii geometrii. Różnice między kopiami pochodzą z atrybutów o <code>stepMode: \"instance\"</code> albo z bufora instancji czytanego w shaderze.",
                "Instancing is one draw and many copies of geometry. Differences between copies come from attributes with <code>stepMode: \"instance\"</code> or from an instance buffer read in the shader."
              )),
              p(b(
                "Bufor instancji może zawierać macierz modelu, kolor i indeks materiału. Przy 10 000 instancji macierz 4×4 to 640 KB — nadal mieści się w jednym buforze. Jeśli dane są większe, użyj storage buffer i <code>@builtin(instance_index)</code> jako indeksu.",
                "An instance buffer can hold a model matrix, colour and material index. At 10,000 instances a 4×4 matrix is 640 KB — still fine in one buffer. If data grows, use a storage buffer and <code>@builtin(instance_index)</code> as the index."
              )),
              code("JavaScript", b("jeden draw, wiele instancji", "one draw, many instances"), `pass.setPipeline(pipeline);
pass.setVertexBuffer(0, mesh.vertices);
pass.setIndexBuffer(mesh.indices, "uint32");
pass.setBindGroup(0, frameGroup);
pass.setBindGroup(1, instanceGroup);

pass.drawIndexed(mesh.indexCount, instanceCount, 0, 0, 0);`),
              code("WGSL", b("dane z bufora instancji", "data from an instance buffer"), `struct Instance {
  model: mat4x4f,
  color: vec4f,
};

@group(1) @binding(0) var<storage, read> instances: array<Instance>;

@vertex
fn vs_main(
  @location(0) pos: vec3f,
  @builtin(instance_index) iid: u32
) -> @builtin(position) vec4f {
  return frame.viewProj * instances[iid].model * vec4f(pos, 1.0);
}`),
              h(b("Indirect draw", "Indirect draw")),
              p(b(
                "<code>drawIndirect</code> czyta argumenty z bufora GPU. To otwiera drzwi do renderowania sterowanego przez GPU: compute shader liczy, które obiekty są widoczne, zapisuje ich indeksy i liczbę, a CPU tylko wysyła komendę. Argumenty muszą leżeć dokładnie w kolejności: <code>vertexCount, instanceCount, firstVertex, firstInstance</code> dla draw albo <code>indexCount, instanceCount, firstIndex, baseVertex, firstInstance</code> dla drawIndexed.",
                "<code>drawIndirect</code> reads arguments from a GPU buffer. That opens the door to GPU-driven rendering: a compute shader determines visible objects, writes their indices and count, and the CPU only issues the command. Arguments must sit exactly in order: <code>vertexCount, instanceCount, firstVertex, firstInstance</code> for draw or <code>indexCount, instanceCount, firstIndex, baseVertex, firstInstance</code> for drawIndexed."
              )),
              code("JavaScript", b("bufor argumentów", "argument buffer"), `const args = new Uint32Array([36, 1, 0, 0, 0]);

const argsBuffer = device.createBuffer({
  size: args.byteLength,
  usage: GPUBufferUsage.INDIRECT | GPUBufferUsage.COPY_DST
});
device.queue.writeBuffer(argsBuffer, 0, args);

pass.drawIndexedIndirect(argsBuffer, 0);`),
              note(b("Kolejność bajtów", "Byte order"), b(
                "Argumenty indirect to <code>u32</code> pisane little-endian. Nie pakuj ich jako float ani nie dodawaj paddingu między polami — struktura jest ścisła.",
                "Indirect arguments are <code>u32</code> written little-endian. Do not pack them as floats or add padding between fields — the struct is strict."
              )),
              tip(b("Instancje sortuj po materiale", "Sort instances by material"), b(
                "Jeden draw na materiał to minimum przełączeń pipeline'u. Instancje tego samego materiału trzymaj w jednym buforze, a różnice koduj w danych.",
                "One draw per material minimises pipeline switches. Keep instances of the same material in one buffer and encode differences in data."
              )),
              exercise(b("Las z instancji", "A forest of instances"), b(
                "Narysuj 5 000 drzew jako instancje jednej siatki. Umieść je losowo, obróć wokół osi Y i zróżnicuj kolor. Następnie przenieś dane do storage buffera i porównaj wydajność z atrybutami instancji.",
                "Draw 5,000 trees as instances of one mesh. Place them randomly, rotate around Y and vary colour. Then move data to a storage buffer and compare performance with instance attributes."
              ),
                b("5 000 instancji w jednym draw", "5,000 instances in one draw"),
                b("Każde drzewo ma inną transformację", "Every tree has a different transform"),
                b("Porównanie obu wariantów jest opisane", "Both variants are compared"))
            ]),

          l("p4-04", b("Render bundles i wiele przejść", "Render bundles and multiple passes"), 60, 75,
            b("Nagrywanie raz, odtwarzanie wiele razy i składanie klatki z przejść.", "Record once, replay many times, and assemble a frame from passes."), [
              lead(b(
                "Render bundle to nagrany fragment strumienia komend, który można odtworzyć wielokrotnie. Idealny dla statycznej geometrii, UI i cienia, które nie zmieniają się między klatkami.",
                "A render bundle is a recorded fragment of the command stream that can be replayed many times. Ideal for static geometry, UI and shadows that do not change between frames."
              )),
              p(b(
                "Bundle nagrywasz przez <code>createRenderBundleEncoder</code>, podając formaty celów i sampleCount. W środku działają te same metody co w passie: pipeline, bind group, vertex buffer, draw. Wynik odtwarzasz przez <code>executeBundles</code> w pasie o zgodnych formatach. Bundle nie może zmieniać stanu, którego nie zna — nie ustawia viewportu ani scissor poza descriptorem.",
                "You record a bundle with <code>createRenderBundleEncoder</code>, supplying target formats and sampleCount. Inside, the same methods as in a pass work: pipeline, bind group, vertex buffer, draw. Replay with <code>executeBundles</code> in a pass with matching formats. A bundle cannot change state it does not know — it does not set viewport or scissor beyond the descriptor."
              )),
              code("JavaScript", b("bundle UI", "a UI bundle"), `const bundleEncoder = device.createRenderBundleEncoder({
  colorFormats: [format],
  sampleCount: 1
});

bundleEncoder.setPipeline(uiPipeline);
bundleEncoder.setBindGroup(0, uiGroup);
bundleEncoder.setVertexBuffer(0, uiVertices);
bundleEncoder.draw(uiVertexCount);
const uiBundle = bundleEncoder.finish();

// every frame
pass.executeBundles([uiBundle]);`),
              h(b("Wiele przejść", "Multiple passes")),
              p(b(
                "Klatka często składa się z kilku passów: cień, głębia, kolor, postprocessing. Każdy pass ma własne attachmenty i własny load/store. <code>load</code> zachowuje poprzednią treść, <code>clear</code> ją czyści, a <code>discard</code> pozwala pominąć zapis, gdy wynik nie jest potrzebny dalej.",
                "A frame often consists of several passes: shadow, depth, colour, postprocessing. Each pass has its own attachments and load/store. <code>load</code> preserves previous content, <code>clear</code> wipes it, and <code>discard</code> skips the write when the result is not needed later."
              )),
              code("JavaScript", b("dwa przejścia w jednej klatce", "two passes in one frame"), `// 1. scene into an HDR texture
const scenePass = encoder.beginRenderPass({
  colorAttachments: [{
    view: hdrView,
    loadOp: "clear",
    storeOp: "store",
    clearValue: { r: 0, g: 0, b: 0, a: 1 }
  }]
});
scenePass.setPipeline(scenePipeline);
scenePass.draw(sceneVertexCount);
scenePass.end();

// 2. post-processing to the canvas
const postPass = encoder.beginRenderPass({
  colorAttachments: [{
    view: context.getCurrentTexture().createView(),
    loadOp: "clear",
    storeOp: "store",
    clearValue: { r: 0, g: 0, b: 0, a: 1 }
  }]
});
postPass.setPipeline(postPipeline);
postPass.setBindGroup(0, postGroup);
postPass.draw(3);
postPass.end();`),
              note(b("Bundle nie jest darmowy", "Bundles are not free"), b(
                "Odtworzenie bundle'a ma koszt, ale mniejszy niż ponowne nagrywanie setek komend. Opłaca się przy dużej, powtarzalnej geometrii; przy kilku draw callach strata może przewyższyć zysk.",
                "Replaying a bundle costs something, but less than re-recording hundreds of commands. Worth it for large repetitive geometry; with a few draw calls the overhead may outweigh the gain."
              )),
              tip(b("Zmierz, nie zgaduj", "Measure, do not guess"), b(
                "Liczba przejść i bundle'y to decyzje wydajnościowe. Zanim je wprowadzisz, zmierz klatkę. Optymalizacja bez pomiaru to zgadywanie z ładną nazwą.",
                "Pass count and bundles are performance decisions. Measure the frame before introducing them. Optimising without measurement is guessing with a nice name."
              )),
              exercise(b("Klatka z trzech przejść", "A three-pass frame"), b(
                "Zbuduj klatkę: cień do tekstury głębi, scena do HDR, postprocessing do canvasu. UI przenieś do render bundle'a i sprawdź, czy obraz się nie zmienia.",
                "Build a frame: shadow into a depth texture, scene into HDR, postprocessing into the canvas. Move UI into a render bundle and verify the image stays the same."
              ),
                b("Trzy przejścia mają poprawne formaty", "All three passes use matching formats"),
                b("HDR nie jest przycinany do 1.0", "HDR is not clamped to 1.0"),
                b("Bundle odtwarza się bez błędów", "The bundle replays without errors"))
            ])
        ]
      }
    ],
    project: {
      title: b("Projekt kursu: scena z cieniami", "Course project: a scene with shadows"),
      text: b(
        "Zbuduj scenę z podłogą, kilkoma bryłami i kamerą sterowaną myszą. Dodaj pass cienia z teksturą głębi, MSAA 4× i przezroczysty materiał z alfa-blendem. Wszystkie statyczne obiekty przenieś do render bundle'a.",
        "Build a scene with a floor, several solids and a mouse-controlled camera. Add a shadow pass with a depth texture, 4× MSAA and a transparent material with alpha blending. Move all static objects into a render bundle."
      ),
      checklist: [
        b("Cień reaguje na pozycję światła", "The shadow responds to light position"),
        b("Krawędzie są wygładzone", "Edges are smoothed"),
        b("Przezroczystość jest sortowana", "Transparency is sorted"),
        b("Bundle nie psuje obrazu", "The bundle does not break the image")
      ]
    }
  });
})();

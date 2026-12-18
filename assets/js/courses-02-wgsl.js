/* LUMEN — kurs 02: WGSL i bufory / WGSL and buffers */
(function () {
  const { b, p, h, lead, list, tip, warn, note, code, exercise, l, c } = window.WD;

  c({
    id: "wgsl",
    title: b("WGSL i bufory", "WGSL and buffers"),
    subtitle: b("Język shaderów, układy wierzchołków i wyrównanie pamięci, które decyduje o poprawności danych.", "The shader language, vertex layouts and the memory alignment that decides data correctness."),
    level: "basics",
    hours: 3,
    palette: ["#8b5cf6", "#ec4899"],
    motif: "shader",
    icon: "code",
    description: b(
      "Od typów WGSL, przez atrybuty wierzchołków, po uniform buffer z poprawnym paddingiem. Ten kurs tłumaczy, dlaczego dane „wyglądają dobrze” w JavaScript, a w shaderze są przesunięte o cztery bajty.",
      "From WGSL types through vertex attributes to a correctly padded uniform buffer. This course explains why data that “looks fine” in JavaScript is shifted by four bytes in the shader."
    ),
    outcomes: [
      b("Piszesz funkcje WGSL i rozumiesz rolę @location, @builtin i @group.", "You write WGSL functions and understand the roles of @location, @builtin and @group."),
      b("Opisujesz bufor wierzchołków bez błędów w offsetach i stride.", "You describe a vertex buffer without offset or stride mistakes."),
      b("Budujesz uniform buffer zgodny z regułami wyrównania i dynamicznych offsetów.", "You build a uniform buffer that follows alignment and dynamic offset rules.")
    ],
    modules: [
      {
        title: b("Język i dane", "Language and data"),
        lessons: [
          l("w2-01", b("WGSL od zera: typy, funkcje, struktury", "WGSL from scratch: types, functions, structs"), 55, 65,
            b("Składnia, wektory, macierze, atrybuty i pułapki konwersji.", "Syntax, vectors, matrices, attributes and conversion traps."), [
              lead(b(
                "WGSL jest małym, statycznie typowanym językiem. Nie ma wskaźników ani klas; są typy skalarne, wektory, macierze, tablice i struktury. Wystarczy opanować garść reguł, by czytać każdy shader.",
                "WGSL is a small, statically typed language. There are no pointers or classes; there are scalars, vectors, matrices, arrays and structs. A handful of rules is enough to read any shader."
              )),
              p(b(
                "Każda funkcja ma jawny typ zwracany. <code>let</code> tworzy niezmienną wartość, <code>var</code> — zmienną, a <code>const</code> jest stałą kompilacji. Konwersje są jawne: <code>f32(i)</code>, <code>vec3f(1.0)</code>. Nie ma niejawnego mieszania typów, więc błąd „expected f32, found i32” pojawia się częściej niż w GLSL.",
                "Every function has an explicit return type. <code>let</code> creates an immutable value, <code>var</code> a mutable one, and <code>const</code> is a compile-time constant. Conversions are explicit: <code>f32(i)</code>, <code>vec3f(1.0)</code>. There is no implicit type mixing, so “expected f32, found i32” appears more often than in GLSL."
              )),
              h(b("Wektory i macierze", "Vectors and matrices")),
              p(b(
                "Wektory mają skrócone nazwy: <code>vec2f</code>, <code>vec3f</code>, <code>vec4f</code>, a także warianty całkowite <code>vec3u</code> i <code>vec4i</code>. Dostęp do składowych przez <code>.x</code>, <code>.y</code>, <code>.z</code>, <code>.w</code> lub swizzle <code>.xyz</code>. Macierze to <code>mat4x4f</code> — kolumna po kolumnie, co ma znaczenie przy mnożeniu i wysyłaniu danych z CPU.",
                "Vectors have short names: <code>vec2f</code>, <code>vec3f</code>, <code>vec4f</code>, plus integer variants <code>vec3u</code> and <code>vec4i</code>. Access components with <code>.x</code>, <code>.y</code>, <code>.z</code>, <code>.w</code> or swizzle <code>.xyz</code>. Matrices are <code>mat4x4f</code> — column-major, which matters when multiplying and uploading from the CPU."
              )),
              code("WGSL", b("typy i struktury", "types and structs"), `struct Light {
  position: vec3f,
  intensity: f32,
};

struct Uniforms {
  viewProj: mat4x4f,
  ambient: vec3f,
  time: f32,
};

@group(0) @binding(0) var<uniform> u: Uniforms;

fn attenuate(distance: f32, radius: f32) -> f32 {
  let x = clamp(distance / radius, 0.0, 1.0);
  return 1.0 - x * x;
}

@fragment
fn fs_main(@location(0) normal: vec3f) -> @location(0) vec4f {
  let n = normalize(normal);
  let d = max(dot(n, vec3f(0.0, 1.0, 0.0)), 0.0);
  return vec4f(u.ambient * d, 1.0);
}`),
              list(
                b("<strong>@location</strong> — numer wejścia lub wyjścia między etapami; musi zgadzać się z JS/deskryptorem.", "<strong>@location</strong> — input or output slot between stages; must match JS and the descriptor."),
                b("<strong>@builtin</strong> — wartości systemowe, np. position, vertex_index, instance_index, frag_depth, global_invocation_id.", "<strong>@builtin</strong> — system values such as position, vertex_index, instance_index, frag_depth, global_invocation_id."),
                b("<strong>@group/@binding</strong> — adres zasobu w bind groupie; para musi istnieć w layoutcie.", "<strong>@group/@binding</strong> — resource address in a bind group; the pair must exist in the layout."),
                b("<strong>@interpolate</strong> — sposób interpolacji między wierzchołkami (perspective, linear, flat).", "<strong>@interpolate</strong> — interpolation between vertices (perspective, linear, flat).")
              ),
              note(b("Kolejność macierzy", "Matrix order"), b(
                "WGSL traktuje macierz jako tablicę kolumn. Jeśli w JS budujesz macierz wierszowo, transponuj ją przed wysłaniem albo odwróć kolejność mnożenia.",
                "WGSL treats a matrix as an array of columns. If you build a row-major matrix in JS, transpose it before upload or reverse the multiplication order."
              )),
              tip(b("Czytaj komunikaty kompilatora", "Read compiler messages"), b(
                "<code>getCompilationInfo()</code> podaje numer linii i kolumny. Zamiast zgadywać, wypisz komunikaty zaraz po utworzeniu modułu.",
                "<code>getCompilationInfo()</code> reports line and column. Instead of guessing, print messages right after creating the module."
              )),
              exercise(b("Funkcja w WGSL", "A WGSL function"), b(
                "Napisz shader, który liczy kolor z pozycji i czasu, z funkcją pomocniczą przyjmującą wektor i zwracającą skalar. Wywołaj ją z fragment shadera i sprawdź, że animacja zależy od uniformu.",
                "Write a shader that computes colour from position and time, with a helper function taking a vector and returning a scalar. Call it from the fragment shader and verify the animation depends on a uniform."
              ),
                b("Shader kompiluje się bez błędów", "The shader compiles without errors"),
                b("Funkcja pomocnicza jest używana", "The helper function is used"),
                b("Czas pochodzi z uniform buffer", "Time comes from a uniform buffer"))
            ]),

          l("w2-02", b("Układ wierzchołków: stride, offset, stepMode", "Vertex layout: stride, offset, stepMode"), 55, 70,
            b("Jak GPU czyta bufor wierzchołków i dlaczego kolejność atrybutów ma znaczenie.", "How the GPU reads a vertex buffer and why attribute order matters."), [
              lead(b(
                "Bufor wierzchołków to surowe bajty. Deskryptor mówi GPU, gdzie w tych bajtach zaczyna się pozycja, gdzie normalna i ile bajtów ma jeden wierzchołek.",
                "A vertex buffer is raw bytes. The descriptor tells the GPU where position starts, where the normal starts and how many bytes one vertex occupies."
              )),
              p(b(
                "Najprostszy układ to struktura przeplatana (interleaved): pozycja, normalna i UV w jednym buforze. GPU czyta wtedy jeden spójny fragment pamięci na wierzchołek, co zwykle jest szybsze niż trzy osobne bufory. Układ rozdzielony (planar) bywa wygodniejszy, gdy aktualizujesz tylko część danych.",
                "The simplest layout is an interleaved struct: position, normal and UV in one buffer. The GPU then reads one contiguous memory span per vertex, usually faster than three separate buffers. A planar layout is more convenient when you update only part of the data."
              )),
              code("WGSL", b("wejście wierzchołka", "vertex input"), `struct VSIn {
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) uv: vec2f,
};

struct VSOut {
  @builtin(position) pos: vec4f,
  @location(0) normal: vec3f,
  @location(1) uv: vec2f,
};

@vertex
fn vs_main(in: VSIn) -> VSOut {
  var out: VSOut;
  out.pos = vec4f(in.position, 1.0);
  out.normal = in.normal;
  out.uv = in.uv;
  return out;
}`),
              code("JavaScript", b("deskryptor bufora", "buffer descriptor"), `const vertexLayout = {
  arrayStride: 32, // 3 + 3 + 2 floats
  stepMode: "vertex",
  attributes: [
    { shaderLocation: 0, offset: 0,  format: "float32x3" }, // position
    { shaderLocation: 1, offset: 12, format: "float32x3" }, // normal
    { shaderLocation: 2, offset: 24, format: "float32x2" }  // uv
  ]
};

// stride = sum of all fields, offset = start of the field in bytes`),
              h(b("Formaty atrybutów", "Attribute formats")),
              p(b(
                "Formatów jest kilka rodzin: <code>float32</code>, <code>float16</code>, <code>uint32</code>, <code>sint32</code> oraz znormalizowane <code>unorm8x4</code> i <code>snorm16x2</code>. Znormalizowane mieszczą kolor lub wagę w mniejszej liczbie bajtów, ale w shaderze i tak dostajesz float. Uważaj na <code>uint8x4</code> — to nie to samo co <code>unorm8x4</code>; pierwszy daje liczby całkowite 0–255, drugi 0.0–1.0.",
                "Formats come in a few families: <code>float32</code>, <code>float16</code>, <code>uint32</code>, <code>sint32</code> and normalised <code>unorm8x4</code>, <code>snorm16x2</code>. Normalised formats pack colour or weight into fewer bytes while still yielding floats in the shader. Beware of <code>uint8x4</code> — it is not <code>unorm8x4</code>; the first gives integers 0–255, the second 0.0–1.0."
              )),
              note(b("stepMode: instance", "stepMode: instance"), b(
                "Ustaw <code>stepMode: \"instance\"</code>, gdy ten sam bufor ma dostarczać dane per instancja — macierz modelu, kolor, indeks materiału. GPU przesunie odczyt o jeden rekord na instancję zamiast na wierzchołek.",
                "Set <code>stepMode: \"instance\"</code> when the same buffer supplies per-instance data — model matrix, colour, material index. The GPU advances one record per instance instead of per vertex."
              )),
              warn(b(
                "Offset atrybutu i arrayStride muszą być wielokrotnością 4 (dla formatów 8/16-bitowych bywa inaczej, ale trzymanie się 4 jest bezpieczne). Błąd tutaj nie zawsze jest głośny — geometria po prostu wygląda jak przypadek.",
                "Attribute offset and arrayStride must be multiples of 4 (8/16-bit formats can differ, but sticking to 4 is safe). A mistake here is not always loud — geometry just looks random."
              )),
              exercise(b("Dwa bufory, jeden pipeline", "Two buffers, one pipeline"), b(
                "Rozdziel pozycje i kolory do dwóch buforów wierzchołków. Skonfiguruj dwa sloty w <code>vertex.buffers</code> i ustaw oba przez <code>setVertexBuffer</code>.",
                "Split positions and colours into two vertex buffers. Configure two slots in <code>vertex.buffers</code> and bind both with <code>setVertexBuffer</code>."
              ),
                b("Oba bufory mają poprawne stride i offsety", "Both buffers have correct stride and offsets"),
                b("Shader czyta oba atrybuty", "The shader reads both attributes"),
                b("Geometria jest poprawna po zmianie kolejności", "Geometry stays correct after reordering"))
            ])
        ]
      },
      {
        title: b("Pamięć i wiązanie", "Memory and binding"),
        lessons: [
          l("w2-03", b("Uniform buffer i wyrównanie do 16 bajtów", "Uniform buffers and 16-byte alignment"), 60, 75,
            b("Reguły, które decydują, czy macierz trafi w odpowiednie miejsce w shaderze.", "The rules that decide whether a matrix lands in the right place in the shader."), [
              lead(b(
                "W uniform buffer nie obowiązuje układ z C++. GPU ma własne reguły wyrównania, a WGSL wymusza je bezlitośnie. Jeśli je zignorujesz, dane będą przesunięte i żadna walidacja tego nie zgłosi.",
                "C++ layout rules do not apply to uniform buffers. The GPU has its own alignment rules and WGSL enforces them ruthlessly. Ignore them and data is shifted, with no validation error to tell you."
              )),
              p(b(
                "Najważniejsze reguły: <code>vec3f</code> ma rozmiar 12, ale wyrównanie 16; <code>mat4x4f</code> ma wyrównanie 16; tablica w przestrzeni uniform ma krok będący wielokrotnością 16; struktura zaczyna się na wyrównaniu 16. Dlatego <code>vec3f + f32</code> zajmuje 16 bajtów i to jest poprawne, ale <code>vec3f + vec3f</code> zajmie 32, nie 24.",
                "The key rules: <code>vec3f</code> has size 12 but alignment 16; <code>mat4x4f</code> has alignment 16; arrays in the uniform address space have a stride that is a multiple of 16; a struct starts at 16-byte alignment. That is why <code>vec3f + f32</code> occupies 16 bytes and is correct, while <code>vec3f + vec3f</code> takes 32, not 24."
              )),
              code("WGSL", b("struktura bez pułapek", "a struct without traps"), `struct Frame {
  viewProj: mat4x4f,   // offset 0,  size 64
  cameraPos: vec3f,    // offset 64, size 12 + 4 padding
  time: f32,           // offset 76
  lightDir: vec3f,     // offset 80, size 12 + 4 padding
  exposure: f32,       // offset 92
};                     // size 96, alignment 16

@group(0) @binding(0) var<uniform> frame: Frame;`),
              code("JavaScript", b("ten sam układ po stronie CPU", "the same layout on the CPU"), `// 24 floats = 96 bytes
const data = new Float32Array(24);

// viewProj: 16 floats
data.set(matrix, 0);

// cameraPos + time (3 + 1)
data[16] = cam.x;
data[17] = cam.y;
data[18] = cam.z;
data[19] = time;

// lightDir + exposure (3 + 1)
data[20] = dir.x;
data[21] = dir.y;
data[22] = dir.z;
data[23] = exposure;

device.queue.writeBuffer(frameBuffer, 0, data);`),
              note(b("Dlaczego nie 6 floatów", "Why not 6 floats"), b(
                "Dwa wektory <code>vec3f</code> pod rząd nie leżą ciasno. Drugi zaczyna się na offsecie 16, a nie 12. Jeśli wpiszesz dane „ciasno”, shader odczyta śmieci z paddingu.",
                "Two consecutive <code>vec3f</code> vectors are not packed. The second starts at offset 16, not 12. If you write data “tightly”, the shader reads garbage from the padding."
              )),
              tip(b("Trzymaj struktury proste", "Keep structs simple"), b(
                "Najmniej błędów generują struktury zbudowane z <code>vec4f</code> i <code>mat4x4f</code>. Jeśli możesz, upakuj dane w czwórki — wtedy układ jest oczywisty i przenośny.",
                "Structs built from <code>vec4f</code> and <code>mat4x4f</code> produce the fewest bugs. When possible, pack data into fours — then layout is obvious and portable."
              )),
              warn(b(
                "Minimalne wyrównanie dynamicznego offsetu uniformu to zwykle 256 bajtów. Jeśli pakujesz obiekty co 64 bajty i używasz dynamic offsets, walidacja odrzuci dostęp.",
                "The minimum uniform dynamic offset alignment is usually 256 bytes. If you pack objects every 64 bytes and use dynamic offsets, validation rejects the access."
              )),
              exercise(b("Padding pod kontrolą", "Padding under control"), b(
                "Dodaj do struktury kolor <code>vec4f</code> i drugi <code>vec3f</code>. Policz rozmiar na papierze, potem sprawdź w JS przez <code>buffer.size</code> i porównaj z danymi wysyłanymi do shadera.",
                "Add a <code>vec4f</code> colour and a second <code>vec3f</code> to the struct. Compute the size on paper, then check it against your JS buffer size and uploaded data."
              ),
                b("Rozmiar jest wielokrotnością 16", "The size is a multiple of 16"),
                b("Kolejność pól w JS odpowiada WGSL", "Field order in JS matches WGSL"),
                b("Shader pokazuje oczekiwane wartości", "The shader shows the expected values"))
            ]),

          l("w2-04", b("Bind groupy, widoczność i dynamiczne offsety", "Bind groups, visibility and dynamic offsets"), 65, 80,
            b("Jedna grupa dla wielu obiektów zamiast alokacji co klatkę.", "One group for many objects instead of per-frame allocation."), [
              lead(b(
                "Bind group to zestaw zasobów widzianych przez shader pod jednym numerem. Layout opisuje kontrakt, grupa dostarcza konkretne bufory i tekstury, a pipeline łączy oba światy.",
                "A bind group is a set of resources the shader sees under one index. The layout describes the contract, the group supplies concrete buffers and textures, and the pipeline joins both worlds."
              )),
              p(b(
                "Widoczność (<code>visibility</code>) decyduje, które etapy mogą czytać binding. Vertex shader nie zobaczy uniformu zadeklarowanego tylko dla FRAGMENT. Zbyt szeroka widoczność nie jest błędem, ale utrudnia sterownikowi optymalizację. Deklaruj dokładnie te etapy, które naprawdę korzystają z zasobu.",
                "Visibility decides which stages may read a binding. A vertex shader will not see a uniform declared for FRAGMENT only. Too-broad visibility is not an error but hinders driver optimisation. Declare exactly the stages that really use the resource."
              )),
              h(b("Dynamiczne offsety", "Dynamic offsets")),
              p(b(
                "Gdy layout ma <code>hasDynamicOffset: true</code>, ta sama bind group może obsłużyć wiele obiektów: offset wybierasz przy <code>setBindGroup</code>. To eliminuje tworzenie grupy na obiekt. Pamiętaj o wyrównaniu — dla uniformów zwykle 256 bajtów, dla storage 256 lub mniej, zależnie od urządzenia.",
                "When the layout sets <code>hasDynamicOffset: true</code>, one bind group can serve many objects: you choose the offset in <code>setBindGroup</code>. That removes per-object group creation. Mind alignment — usually 256 bytes for uniforms and 256 or less for storage, depending on the device."
              )),
              code("WGSL", b("jeden obiekt na binding", "one object per binding"), `struct Object {
  model: mat4x4f,
  color: vec4f,
};

@group(0) @binding(0) var<uniform> frame: Frame;
@group(1) @binding(0) var<uniform> object: Object;`),
              code("JavaScript", b("layout i grupa", "layout and group"), `const layout = device.createBindGroupLayout({
  entries: [{
    binding: 0,
    visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
    buffer: { type: "uniform", hasDynamicOffset: true, minBindingSize: 80 }
  }]
});

const bindGroup = device.createBindGroup({
  layout,
  entries: [{ binding: 0, resource: { buffer: objectBuffer, size: 80 } }]
});

// each object starts at an offset that is a multiple of 256
pass.setBindGroup(1, bindGroup, [index * 256]);`),
              list(
                b("<strong>Grupuj rzadko zmieniane dane osobno.</strong> Frame, materiał i obiekt to trzy naturalne grupy.", "<strong>Group rarely changing data separately.</strong> Frame, material and object are three natural groups."),
                b("<strong>Nie twórz grup w pętli draw.</strong> Zbuduj je przy ładowaniu sceny albo przy zmianie materiału.", "<strong>Do not create groups inside the draw loop.</strong> Build them at scene load or on material change."),
                b("<strong>Jawny layout jest kontraktem.</strong> Pozwala tworzyć grupy przed pipeline'em i współdzielić je między wariantami.", "<strong>An explicit layout is a contract.</strong> It lets you create groups before the pipeline and share them across variants.")
              ),
              note(b("Auto layout", "Auto layout"), b(
                "Pipeline z <code>layout: \"auto\"</code> sam wylicza layout, ale nie da się go współdzielić z innym pipeline'em. W prototypie to wygodne; w produkcji buduj jawny layout, inaczej każdy wariant shadera wymusi nowe grupy.",
                "A pipeline with <code>layout: \"auto\"</code> derives its layout but cannot share it with another pipeline. Fine in a prototype; in production build an explicit layout or every shader variant forces new groups."
              )),
              tip(b("Nazwij bindingi w głowie", "Name bindings mentally"), b(
                "Ustal konwencję: grupa 0 — kamera i czas, grupa 1 — materiał, grupa 2 — obiekt. Konsekwencja w numeracji oszczędza godziny debugowania.",
                "Adopt a convention: group 0 — camera and time, group 1 — material, group 2 — object. Consistent numbering saves hours of debugging."
              )),
              exercise(b("Instancje z jednym bind groupem", "Instances with one bind group"), b(
                "Zamiast osobnego bind groupu na obiekt użyj jednego bufora z tablicą modeli i dynamicznego offsetu. Narysuj 100 instancji w pętli i porównaj liczbę utworzonych grup.",
                "Instead of a bind group per object, use one buffer holding an array of models with a dynamic offset. Draw 100 instances in a loop and compare the number of created groups."
              ),
                b("Powstaje jedna grupa na obiekt-typ, nie na instancję", "One group per object type, not per instance"),
                b("Offset jest wyrównany do device.limits", "The offset is aligned to device.limits"),
                b("Wszystkie instancje mają różne transformacje", "All instances have different transforms"))
            ])
        ]
      }
    ],
    project: {
      title: b("Projekt kursu: scena z buforami", "Course project: a buffered scene"),
      text: b(
        "Zbuduj scenę z co najmniej 20 instancji tej samej siatki. Dane per obiekt trzymaj w jednym uniform bufferze z dynamicznym offsetem, a kamerę w osobnym bind groupie. Dodaj drugą siatkę z własnym buforem wierzchołków.",
        "Build a scene with at least 20 instances of the same mesh. Keep per-object data in one uniform buffer with a dynamic offset and the camera in a separate bind group. Add a second mesh with its own vertex buffer."
      ),
      checklist: [
        b("Bufor wierzchołków ma poprawny stride i offsety", "The vertex buffer has correct stride and offsets"),
        b("Uniform buffer nie ma błędów paddingu", "The uniform buffer has no padding errors"),
        b("Kamera i obiekty są w osobnych grupach", "Camera and objects are in separate groups"),
        b("Instancje różnią się transformacją", "Instances differ in transform")
      ]
    }
  });
})();

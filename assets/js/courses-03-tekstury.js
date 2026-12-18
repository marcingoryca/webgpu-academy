/* LUMEN — kurs 03: Tekstury i samplery / Textures and samplers */
(function () {
  const { b, p, h, lead, list, tip, warn, note, code, exercise, l, c } = window.WD;

  c({
    id: "tekstury",
    title: b("Tekstury i samplery", "Textures and samplers"),
    subtitle: b("Obrazy na GPU: formaty, widoki, mipmapy, filtrowanie i przestrzeń kolorów.", "Images on the GPU: formats, views, mipmaps, filtering and colour space."),
    level: "mid",
    hours: 3,
    palette: ["#f59e0b", "#ef4444"],
    motif: "texture",
    icon: "image",
    description: b(
      "Tekstura to nie „obrazek”, lecz wielowymiarowa tablica tekseli z formatem, użyciem i łańcuchem mipmap. Kurs prowadzi od surowych bajtów do poprawnego próbkowania, ładowania plików i tablic warstw.",
      "A texture is not a “picture” but a multidimensional array of texels with a format, usage and mip chain. This course goes from raw bytes to correct sampling, file loading and layered arrays."
    ),
    outcomes: [
      b("Tworzysz tekstury z poprawnym usage, mipami i widokami.", "You create textures with correct usage, mips and views."),
      b("Dobierasz sampler i rozumiesz, kiedy potrzebny jest comparison sampler.", "You choose samplers and know when a comparison sampler is required."),
      b("Ładujesz obrazy bez błędów wyrównania i bez podwójnej korekcji gamma.", "You load images without alignment errors and without double gamma correction.")
    ],
    modules: [
      {
        title: b("Obraz na GPU", "The image on the GPU"),
        lessons: [
          l("t3-01", b("Tekstury, widoki i mipmapy", "Textures, views and mipmaps"), 55, 70,
            b("Format, usage, łańcuch mipmap i kopiowanie danych z bufora.", "Format, usage, the mip chain and copying data from a buffer."), [
              lead(b(
                "Tekstura ma wymiary, format i usage. Widok decyduje, jak shader lub attachment zobaczy tę teksturę: jako 2D, tablicę warstw, cube albo pojedynczy mip.",
                "A texture has dimensions, a format and usage. The view decides how a shader or attachment sees it: as 2D, a layer array, a cube or a single mip."
              )),
              p(b(
                "Usage jest kontraktem i nie da się go zmienić po utworzeniu. <code>TEXTURE_BINDING</code> pozwala próbkować, <code>RENDER_ATTACHMENT</code> — renderować do tekstury, <code>COPY_DST</code> — wysyłać dane, <code>STORAGE_BINDING</code> — pisać z compute. Zbyt wąski usage kończy się błędem walidacji przy pierwszym użyciu, nie przy tworzeniu.",
                "Usage is a contract and cannot change after creation. <code>TEXTURE_BINDING</code> allows sampling, <code>RENDER_ATTACHMENT</code> allows rendering into it, <code>COPY_DST</code> allows uploads, <code>STORAGE_BINDING</code> allows compute writes. Too narrow a usage fails at first use, not at creation."
              )),
              h(b("Mipmapy", "Mipmaps")),
              p(b(
                "Mipmapy to kolejne połowy rozdzielczości. Zmniejszają aliasing i koszt pamięci tekstury w oddali. WebGPU nie generuje ich automatycznie: tworzysz teksturę z <code>mipLevelCount</code> i sam wypełniasz każdy poziom — przez render pass, compute albo wgranie gotowych danych.",
                "Mipmaps are successive halves of resolution. They reduce aliasing and texture fetch cost in the distance. WebGPU does not generate them automatically: create the texture with <code>mipLevelCount</code> and fill each level yourself — via a render pass, compute or precomputed data."
              )),
              code("JavaScript", b("tekstura z pełnym łańcuchem", "texture with a full chain"), `const mipLevelCount = Math.floor(Math.log2(Math.max(w, h))) + 1;

const texture = device.createTexture({
  size: [w, h],
  format: "rgba8unorm",
  mipLevelCount,
  usage:
    GPUTextureUsage.TEXTURE_BINDING |
    GPUTextureUsage.COPY_DST |
    GPUTextureUsage.RENDER_ATTACHMENT
});

// mip level 0
device.queue.writeTexture(
  { texture, mipLevel: 0 },
  pixels,
  { bytesPerRow: w * 4, rowsPerImage: h },
  [w, h, 1]
);`),
              note(b("Widok to nie kopia", "A view is not a copy"), b(
                "Kilka widoków może wskazywać tę samą teksturę: pełny łańcuch, pojedynczy mip, jedna warstwa. Widoki są tanie, ale nie zmieniają danych — tylko sposób ich interpretacji.",
                "Several views can point at the same texture: the full chain, a single mip, one layer. Views are cheap but do not change data — only how it is interpreted."
              )),
              warn(b(
                "Kopiowanie z bufora do tekstury wymaga <code>bytesPerRow</code> będącego wielokrotnością 256. Obraz 300 px szerokości w RGBA8 ma 1200 bajtów wiersza — musisz dopisać padding do 1280.",
                "Buffer-to-texture copies require <code>bytesPerRow</code> to be a multiple of 256. A 300 px wide RGBA8 image has a 1200-byte row — you must pad it to 1280."
              )),
              exercise(b("Mipmapy ręcznie", "Mipmaps by hand"), b(
                "Wygeneruj łańcuch mipmap przez kolejne render passy: każdy poziom próbkuje poprzedni z filtrowaniem liniowym. Sprawdź, że tekstura w oddali przestaje migotać.",
                "Generate the mip chain with successive render passes: each level samples the previous one with linear filtering. Verify that distant texture stops shimmering."
              ),
                b("Każdy poziom ma własny widok", "Each level has its own view"),
                b("Rozmiary maleją o połowę", "Sizes halve"),
                b("Tekstura w oddali jest stabilna", "The distant texture is stable"))
            ]),

          l("t3-02", b("Samplery i filtrowanie", "Samplers and filtering"), 50, 60,
            b("Nearest czy linear, clamp czy repeat, anizotropia i sampler porównania.", "Nearest or linear, clamp or repeat, anisotropy and comparison samplers."), [
              lead(b(
                "Sampler to stan próbkowania: jak łączyć teksle, co zrobić poza zakresem UV i czy porównywać wartości głębi. Tekstura mówi „co”, sampler mówi „jak”.",
                "A sampler is sampling state: how to blend texels, what to do outside the UV range and whether to compare depth values. The texture says “what”, the sampler says “how”."
              )),
              p(b(
                "<code>nearest</code> zwraca najbliższy teksel i daje ostry, pikselowy obraz. <code>linear</code> interpoluje cztery teksle i wygładza. <code>mipmapFilter</code> decyduje o przejściu między poziomami. Adresowanie <code>repeat</code> nadaje się do kafelków, <code>clamp-to-edge</code> do UI i atlasów, a <code>mirror-repeat</code> do efektów symetrycznych.",
                "<code>nearest</code> returns the closest texel for a sharp, pixelated look. <code>linear</code> interpolates four texels and smooths. <code>mipmapFilter</code> decides transitions between levels. <code>repeat</code> addressing suits tiles, <code>clamp-to-edge</code> suits UI and atlases, and <code>mirror-repeat</code> suits symmetric effects."
              )),
              code("JavaScript", b("dwa samplery", "two samplers"), `const linear = device.createSampler({
  magFilter: "linear",
  minFilter: "linear",
  mipmapFilter: "linear",
  addressModeU: "repeat",
  addressModeV: "repeat",
  maxAnisotropy: 8
});

const pixel = device.createSampler({
  magFilter: "nearest",
  minFilter: "nearest",
  addressModeU: "clamp-to-edge",
  addressModeV: "clamp-to-edge"
});`),
              h(b("Anizotropia i LOD", "Anisotropy and LOD")),
              p(b(
                "Anizotropia poprawia jakość tekstur oglądanych pod kątem — podłóg, dróg, ścian. Wymaga filtrowania linear i wsparcia urządzenia. <code>lodMinClamp</code> i <code>lodMaxClamp</code> ograniczają zakres poziomów mipmap, co przydaje się przy efektach typu blur lub przy teksturach bez mipów.",
                "Anisotropy improves textures seen at a grazing angle — floors, roads, walls. It requires linear filtering and device support. <code>lodMinClamp</code> and <code>lodMaxClamp</code> restrict the mip range, useful for blur-like effects or textures without mips."
              )),
              note(b("Porównanie głębi", "Depth comparison"), b(
                "Sampler z <code>compare: \"less\"</code> działa tylko z <code>textureSampleCompare</code> i teksturą głębi. Zwraca cień jako 0 lub 1 z interpolacją — dokładnie to, czego potrzebuje PCF.",
                "A sampler with <code>compare: \"less\"</code> works only with <code>textureSampleCompare</code> and a depth texture. It returns shadow as 0 or 1 with interpolation — exactly what PCF needs."
              )),
              warn(b(
                "Filtrowanie linear nie działa dla formatów nie-filtrowalnych, np. <code>rgba32float</code> bez funkcji <code>float32-filterable</code>. Użyj <code>rgba16float</code> albo samplera nearest.",
                "Linear filtering does not work for non-filterable formats such as <code>rgba32float</code> without the <code>float32-filterable</code> feature. Use <code>rgba16float</code> or a nearest sampler."
              )),
              exercise(b("Atlas bez przecieków", "A leak-free atlas"), b(
                "Zbuduj atlas 4×4 i próbkuj go z clamp-to-edge oraz paddingiem pół teksela. Porównaj z repeat i bez paddingu, żeby zobaczyć bleeding.",
                "Build a 4×4 atlas and sample it with clamp-to-edge and half-texel padding. Compare with repeat and no padding to see bleeding."
              ),
                b("Atlas ma padding", "The atlas has padding"),
                b("Sampler używa clamp-to-edge", "The sampler uses clamp-to-edge"),
                b("Brak przecieków między kafelkami", "No bleeding between tiles"))
            ])
        ]
      },
      {
        title: b("Dane i przestrzeń kolorów", "Data and colour space"),
        lessons: [
          l("t3-03", b("Ładowanie obrazów, sRGB i gamma", "Loading images, sRGB and gamma"), 60, 75,
            b("createImageBitmap, copyExternalImageToTexture i podwójna korekcja, która psuje kolory.", "createImageBitmap, copyExternalImageToTexture and the double correction that ruins colours."), [
              lead(b(
                "Obraz z pliku jest zwykle zapisany w sRGB. GPU liczy światło liniowo. Pomiędzy tymi światami musi wydarzyć się konwersja — dokładnie jedna, w dobrze wybranym miejscu.",
                "An image file is usually stored in sRGB. The GPU computes light linearly. A conversion must happen between those worlds — exactly one, in a well-chosen place."
              )),
              p(b(
                "Najprostsza droga to <code>createImageBitmap</code> i <code>queue.copyExternalImageToTexture</code>. Przeglądarka sama dekoduje plik, a Ty wybierasz orientację i obsługę alfa. Jeśli wgrywasz surowe bajty przez <code>writeTexture</code>, musisz pamiętać o paddingu wiersza i formacie.",
                "The simplest path is <code>createImageBitmap</code> and <code>queue.copyExternalImageToTexture</code>. The browser decodes the file and you choose orientation and alpha handling. If you upload raw bytes with <code>writeTexture</code>, remember row padding and format."
              )),
              code("JavaScript", b("ładowanie obrazu", "image loading"), `async function loadTexture(url) {
  const blob = await (await fetch(url)).blob();
  const bitmap = await createImageBitmap(blob, {
    imageOrientation: "flipY",
    premultiplyAlpha: "none",
    colorSpaceConversion: "none"
  });

  const texture = device.createTexture({
    size: [bitmap.width, bitmap.height],
    format: "rgba8unorm",
    usage:
      GPUTextureUsage.TEXTURE_BINDING |
      GPUTextureUsage.COPY_DST |
      GPUTextureUsage.RENDER_ATTACHMENT
  });

  device.queue.copyExternalImageToTexture(
    { source: bitmap, flipY: false },
    { texture },
    [bitmap.width, bitmap.height]
  );

  return texture;
}`),
              h(b("Jedna konwersja, nie dwie", "One conversion, not two")),
              p(b(
                "Jeśli format tekstury ma sufiks <code>-srgb</code>, sprzęt dekoduje sRGB do liniowego przy próbkowaniu. Wynik w shaderze jest liniowy i tak powinien pozostać aż do końcowego zapisu. Canvas w formacie <code>bgra8unorm</code> nie robi automatycznej konwersji — kompozytor interpretuje zapisane bajty jako sRGB. Dlatego na końcu łańcucha wykonujesz tonemapping i kodowanie gamma samodzielnie.",
                "If a texture format has the <code>-srgb</code> suffix, hardware decodes sRGB to linear when sampling. The shader result is linear and should stay linear until the final write. A canvas in <code>bgra8unorm</code> does not convert automatically — the compositor interprets the stored bytes as sRGB. That is why you perform tonemapping and gamma encoding yourself at the end of the chain."
              )),
              list(
                b("<strong>Albedo</strong> — <code>rgba8unorm-srgb</code>, bo to kolor zapisany w sRGB.", "<strong>Albedo</strong> — <code>rgba8unorm-srgb</code>, because it is colour stored in sRGB."),
                b("<strong>Normalne, roughness, metalness</strong> — format liniowy, np. <code>rgba8unorm</code>.", "<strong>Normals, roughness, metalness</strong> — a linear format such as <code>rgba8unorm</code>."),
                b("<strong>HDR</strong> — <code>rgba16float</code>, bez kodowania gamma.", "<strong>HDR</strong> — <code>rgba16float</code>, no gamma encoding."),
                b("<strong>UI</strong> — zwykle sRGB, ale bez tonemappingu.", "<strong>UI</strong> — usually sRGB but without tonemapping.")
              ),
              note(b("flipY", "flipY"), b(
                "WebGPU ma początek tekstury w lewym górnym rogu, tak jak obrazy. Jeśli Twoje UV pochodzą z GL (lewy dolny róg), włącz <code>flipY</code> przy dekodowaniu albo odwróć V w shaderze.",
                "WebGPU textures start at the top-left, like images. If your UVs come from GL (bottom-left), enable <code>flipY</code> when decoding or invert V in the shader."
              )),
              warn(b(
                "Podwójna gamma to najczęstszy błąd wizualny: obraz jest wyprany i zbyt jasny. Sprawdź format tekstury, końcowy zapis i to, czy nie konwertujesz koloru dwa razy.",
                "Double gamma is the most common visual bug: the image looks washed out and too bright. Check the texture format, the final write and whether you convert colour twice."
              )),
              exercise(b("Kontrola koloru", "Colour control"), b(
                "Wgraj tę samą teksturę jako <code>rgba8unorm</code> i <code>rgba8unorm-srgb</code>. Wyświetl obie obok siebie i wyjaśnij różnicę. Dodaj przełącznik gamma w shaderze.",
                "Upload the same texture as <code>rgba8unorm</code> and <code>rgba8unorm-srgb</code>. Show both side by side and explain the difference. Add a gamma toggle in the shader."
              ),
                b("Oba warianty są widoczne", "Both variants are visible"),
                b("Różnica jest opisana w notatce", "The difference is described in a note"),
                b("Shader ma przełącznik konwersji", "The shader has a conversion toggle"))
            ]),

          l("t3-04", b("Tablice tekstur, atlasy i storage textures", "Texture arrays, atlases and storage textures"), 65, 80,
            b("Warstwy zamiast tysięcy bindingów oraz tekstury zapisywane z GPU.", "Layers instead of thousands of bindings, and textures written by the GPU."), [
              lead(b(
                "Jedna tekstura z wieloma warstwami jest tańsza niż wiele osobnych tekstur: jeden binding, jedna bind group, mniej przełączeń. To pierwszy krok w stronę renderowania materiałów na skalę.",
                "One texture with many layers is cheaper than many separate textures: one binding, one bind group, fewer switches. It is the first step towards material rendering at scale."
              )),
              p(b(
                "W shaderze tablica warstw to <code>texture_2d_array&lt;f32&gt;</code>, a warstwę wybierasz czwartym argumentem <code>textureSample</code>. W widoku ustawiasz <code>dimension: \"2d-array\"</code> i <code>arrayLayerCount</code>. Wszystkie warstwy muszą mieć ten sam rozmiar i format.",
                "In the shader a layer array is <code>texture_2d_array&lt;f32&gt;</code>, and you pick a layer with the fourth argument of <code>textureSample</code>. The view sets <code>dimension: \"2d-array\"</code> and <code>arrayLayerCount</code>. All layers must share size and format."
              )),
              code("WGSL", b("próbkowanie warstwy", "sampling a layer"), `@group(0) @binding(0) var albedo: texture_2d_array<f32>;
@group(0) @binding(1) var albedoSampler: sampler;

@fragment
fn fs_main(
  @location(0) uv: vec2f,
  @location(1) @interpolate(flat) layer: u32
) -> @location(0) vec4f {
  return textureSample(albedo, albedoSampler, uv, layer);
}`),
              h(b("Atlas czy tablica?", "Atlas or array?")),
              list(
                b("<strong>Tablica</strong> — najlepsza, gdy wszystkie tekstury mają ten sam rozmiar i format. Brak bleeding, prosty LOD.", "<strong>Array</strong> — best when all textures share size and format. No bleeding, simple LOD."),
                b("<strong>Atlas</strong> — oszczędza pamięć przy różnych rozmiarach, ale wymaga paddingu i ręcznego liczenia UV.", "<strong>Atlas</strong> — saves memory with mixed sizes but needs padding and manual UV maths."),
                b("<strong>Storage texture</strong> — gdy GPU ma pisać do tekstury: LUT, pola cząstek, obrazy generowane w compute.", "<strong>Storage texture</strong> — when the GPU writes into a texture: LUTs, particle fields, compute-generated images.")
              ),
              p(b(
                "Storage texture deklarujesz w WGSL jako <code>texture_storage_2d&lt;rgba8unorm, write&gt;</code> i zapisujesz przez <code>textureStore</code>. W layoutcie podajesz <code>storageTexture: { access: \"write-only\", format: \"rgba8unorm\" }</code>. Odczyt z tej samej tekstury w tym samym shaderze wymaga dostępu <code>read-write</code> i formatu, który go wspiera.",
                "Declare a storage texture in WGSL as <code>texture_storage_2d&lt;rgba8unorm, write&gt;</code> and write with <code>textureStore</code>. In the layout supply <code>storageTexture: { access: \"write-only\", format: \"rgba8unorm\" }</code>. Reading the same texture in the same shader needs <code>read-write</code> access and a format that supports it."
              )),
              code("WGSL", b("zapis do tekstury", "writing to a texture"), `@group(0) @binding(0) var output: texture_storage_2d<rgba8unorm, write>;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let dims = textureDimensions(output);
  if (id.x >= dims.x || id.y >= dims.y) { return; }

  let uv = vec2f(id.xy) / vec2f(dims);
  let color = vec4f(uv, 0.5, 1.0);
  textureStore(output, vec2i(id.xy), color);
}`),
              note(b("Brak mipmap dla storage", "No mips for storage"), b(
                "Tekstura z STORAGE_BINDING nie może być jednocześnie celem renderu i źródłem próbkowania w tym samym przejściu. Zaplanuj kopię lub osobne przejście.",
                "A texture with STORAGE_BINDING cannot be a render target and a sampled source in the same pass. Plan a copy or a separate pass."
              )),
              tip(b("Warstwa jako liczba całkowita", "Layer as an integer"), b(
                "W vertex shaderze przekaż numer warstwy jako <code>u32</code> z <code>@interpolate(flat)</code>. Interpolacja liczby całkowitej między wierzchołkami nie ma sensu i WGSL ją odrzuci.",
                "Pass the layer index as <code>u32</code> with <code>@interpolate(flat)</code>. Interpolating an integer across vertices makes no sense and WGSL rejects it."
              )),
              exercise(b("100 materiałów", "100 materials"), b(
                "Zbuduj tablicę 8×8 tekstur 64×64 i narysuj 64 kwadraty, każdy z inną warstwą. Następnie wygeneruj jedną z warstw w compute shaderze.",
                "Build a 64-layer array of 64×64 textures and draw 64 quads, each with a different layer. Then generate one layer in a compute shader."
              ),
                b("Jeden binding obsługuje wszystkie warstwy", "One binding serves all layers"),
                b("Warstwa trafia do shadera bez interpolacji", "The layer reaches the shader without interpolation"),
                b("Compute generuje widoczną warstwę", "Compute generates a visible layer"))
            ])
        ]
      }
    ],
    project: {
      title: b("Projekt kursu: materiał z teksturą", "Course project: a textured material"),
      text: b(
        "Zbuduj scenę z płaszczyzną i kostką, obie z teksturą albedo, normalną i roughness. Zapewnij mipmapy, anizotropię i poprawną obsługę sRGB. Dodaj możliwość podmiany tekstury bez tworzenia nowego pipeline'u.",
        "Build a scene with a plane and a cube, both using albedo, normal and roughness textures. Provide mipmaps, anisotropy and correct sRGB handling. Allow swapping the texture without creating a new pipeline."
      ),
      checklist: [
        b("Mipmapy są generowane lub wgrane", "Mipmaps are generated or uploaded"),
        b("Kolor nie jest wyprany", "Colours are not washed out"),
        b("Anizotropia działa pod kątem", "Anisotropy works at grazing angles"),
        b("Podmiana tekstury nie tworzy pipeline'u", "Texture swapping does not create a pipeline")
      ]
    }
  });
})();

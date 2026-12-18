/* ============================================================
   LUMEN — kompendium API WebGPU / WebGPU API reference
   Każdy wpis: sygnatura, zwracany typ, parametry, uwagi i przykład.
   Every entry: signature, return type, parameters, notes and example.
   ============================================================ */
(function () {
  const b = (pl, en) => ({ pl, en });

  window.WEBGPU_API_CATEGORIES = [
    { id: "init", label: b("Start i urządzenie", "Startup and device") },
    { id: "buffers", label: b("Bufory", "Buffers") },
    { id: "textures", label: b("Tekstury i samplery", "Textures and samplers") },
    { id: "shaders", label: b("Shadery i WGSL", "Shaders and WGSL") },
    { id: "pipelines", label: b("Pipeline'y", "Pipelines") },
    { id: "bindings", label: b("Bind groups", "Bind groups") },
    { id: "encoding", label: b("Kodowanie komend", "Command encoding") },
    { id: "queue", label: b("Kolejka i transfer", "Queue and transfers") },
    { id: "canvas", label: b("Canvas i prezentacja", "Canvas and presentation") },
    { id: "queries", label: b("Zapytania i pomiar", "Queries and timing") },
    { id: "debug", label: b("Błędy i debug", "Errors and debugging") }
  ];

  window.WEBGPU_API = [
    /* ---------------- INIT ---------------- */
    {
      id: "navigator-gpu",
      cat: "init",
      sig: "navigator.gpu",
      ret: "GPU | undefined",
      desc: b(
        "Punkt wejścia do całego API. To obiekt, nie funkcja — jeśli przeglądarka nie wspiera WebGPU, wartość jest undefined i żadne dalsze wywołanie nie zadziała.",
        "The entry point to the whole API. It is an object, not a function — if the browser lacks WebGPU support the value is undefined and nothing else will work."
      ),
      params: [],
      note: b(
        "Sprawdzaj wsparcie raz, na starcie aplikacji, i pokaż komunikat zamiast pozwolić, by pierwszy await rzucił TypeError.",
        "Check support once at startup and show a message instead of letting the first await throw a TypeError."
      ),
      example: 'if (!navigator.gpu) {\n  throw new Error("WebGPU is not available");\n}'
    },
    {
      id: "request-adapter",
      cat: "init",
      sig: "navigator.gpu.requestAdapter(options?)",
      ret: "Promise<GPUAdapter | null>",
      desc: b(
        "Prosi przeglądarkę o adapter — fizyczne GPU lub jego programową emulację. Zwraca null, gdy nie ma żadnego dostępnego adaptera; to nie jest wyjątek, więc musisz sprawdzić wynik.",
        "Asks the browser for an adapter — a physical GPU or its software emulation. Returns null when no adapter is available; that is not an exception, so you must check the result."
      ),
      params: [
        { name: "options.powerPreference", type: '"low-power" | "high-performance"', desc: b("Preferencja wyboru GPU. Na laptopach z dwoma kartami high-performance prosi o dedykowaną.", "GPU selection preference. On dual-GPU laptops high-performance asks for the discrete card.") },
        { name: "options.forceFallbackAdapter", type: "boolean", desc: b("Wymusza adapter programowy (jeśli istnieje). Przydatne do testów, bardzo wolne w praktyce.", "Forces the software adapter when available. Useful for tests, very slow in practice.") },
        { name: "options.featureLevel", type: '"core" | "compatibility"', desc: b("Wybór poziomu zgodności. compatibility celuje w starsze urządzenia i zmniejsza limity.", "Selects the feature level. compatibility targets older devices and lowers limits.") }
      ],
      note: b(
        "Nie zakładaj, że high-performance zawsze wygrywa — przeglądarka może zignorować preferencję, jeśli karta jest zajęta lub uśpiona.",
        "Do not assume high-performance always wins — the browser may ignore the preference when the GPU is busy or asleep."
      ),
      example: 'const adapter = await navigator.gpu.requestAdapter({\n  powerPreference: "high-performance"\n});\nif (!adapter) throw new Error("No adapter");'
    },
    {
      id: "get-preferred-format",
      cat: "init",
      sig: "navigator.gpu.getPreferredCanvasFormat()",
      ret: "GPUTextureFormat",
      desc: b(
        "Zwraca format tekstury, który jest najszybszy dla canvasu na tej platformie — zwykle bgra8unorm na Windows i rgba8unorm na niektórych systemach mobilnych.",
        "Returns the canvas texture format that is fastest on this platform — usually bgra8unorm on Windows and rgba8unorm on some mobile systems."
      ),
      params: [],
      note: b(
        "Używaj tej wartości w context.configure i w target format render pipeline'u. Ręczne wpisanie rgba8unorm działa, ale może wymusić konwersję przy prezentacji.",
        "Use this value in context.configure and in the render pipeline target format. Hardcoding rgba8unorm works but may force a conversion at presentation."
      ),
      example: 'const format = navigator.gpu.getPreferredCanvasFormat();'
    },
    {
      id: "request-device",
      cat: "init",
      sig: "adapter.requestDevice(descriptor?)",
      ret: "Promise<GPUDevice>",
      desc: b(
        "Tworzy logiczne urządzenie — właściwy obiekt, przez który tworzysz zasoby i nagrywasz komendy. W deskryptorze deklarujesz, jakie funkcje i limity są Ci potrzebne.",
        "Creates the logical device — the object you use to create resources and record commands. The descriptor declares which features and limits you need."
      ),
      params: [
        { name: "descriptor.requiredFeatures", type: "Iterable<GPUFeatureName>", desc: b("Lista funkcji opcjonalnych, np. timestamp-query. Jeśli adapter ich nie ma, requestDevice odrzuci obietnicę.", "Optional feature list, e.g. timestamp-query. If the adapter lacks them, requestDevice rejects.") },
        { name: "descriptor.requiredLimits", type: "Record<string, number>", desc: b("Podniesienie limitów powyżej wartości domyślnych. Proś tylko o to, czego naprawdę używasz.", "Raises limits above defaults. Ask only for what you actually use.") },
        { name: "descriptor.label", type: "string", desc: b("Etykieta widoczna w komunikatach walidacji i narzędziach.", "Label shown in validation messages and tools.") }
      ],
      note: b(
        "Urządzenie jest drogie w utworzeniu i rzadko się je traci — twórz je raz i współdziel między widokami aplikacji.",
        "A device is expensive to create and rarely lost — create it once and share it across app views."
      ),
      example: 'const device = await adapter.requestDevice({\n  requiredFeatures: ["timestamp-query"],\n  requiredLimits: { maxStorageBufferBindingSize: 256 * 1024 * 1024 }\n});'
    },
    {
      id: "adapter-info",
      cat: "init",
      sig: "adapter.info",
      ret: "GPUAdapterInfo",
      desc: b(
        "Informacje o adapterze: vendor, architecture, device, description. Od Chrome 128 zastępuje usunięte requestAdapterInfo().",
        "Adapter information: vendor, architecture, device, description. Since Chrome 128 it replaces the removed requestAdapterInfo()."
      ),
      params: [],
      note: b(
        "Nie buduj na tym logiki jakości — to dane diagnostyczne. Do decyzji używaj features i limits.",
        "Do not drive quality logic from this — it is diagnostic data. Use features and limits for decisions."
      ),
      example: 'console.log(adapter.info.vendor, adapter.info.architecture);'
    },
    {
      id: "device-lost",
      cat: "init",
      sig: "device.lost",
      ret: "Promise<GPUDeviceLostInfo>",
      desc: b(
        "Obietnica, która rozwiązuje się, gdy urządzenie zostanie utracone — przez błąd sterownika, reset GPU lub jawne destroy(). reason to \"destroyed\" albo \"unknown\".",
        "A promise that resolves when the device is lost — driver error, GPU reset or an explicit destroy(). reason is either \"destroyed\" or \"unknown\"."
      ),
      params: [],
      note: b(
        "Obsłuż utratę urządzenia: zatrzymaj pętlę, zwolnij zasoby i zaproponuj odtworzenie kontekstu. Bez tego użytkownik widzi zamrożony obraz.",
        "Handle device loss: stop the loop, release resources and offer to recreate the context. Without it the user sees a frozen frame."
      ),
      example: 'device.lost.then((info) => {\n  console.warn("Device lost:", info.reason, info.message);\n});'
    },
    {
      id: "device-destroy",
      cat: "init",
      sig: "device.destroy()",
      ret: "undefined",
      desc: b(
        "Zwalnia urządzenie i wszystkie jego zasoby. Wywołanie jest idempotentne; dalsze użycie obiektów kończy się błędem walidacji.",
        "Releases the device and all its resources. The call is idempotent; using its objects afterwards is a validation error."
      ),
      params: [],
      note: b(
        "Wywołuj przy demontażu aplikacji lub po przełączeniu kontekstu. To także sygnał dla przeglądarki, że może zwolnić pamięć GPU.",
        "Call it on teardown or after switching contexts. It also tells the browser it may reclaim GPU memory."
      ),
      example: 'device.destroy();'
    },

    /* ---------------- BUFFERS ---------------- */
    {
      id: "create-buffer",
      cat: "buffers",
      sig: "device.createBuffer(descriptor)",
      ret: "GPUBuffer",
      desc: b(
        "Tworzy liniowy blok pamięci GPU. size musi być wielokrotnością 4, a usage określa, do czego bufor wolno wykorzystać. mappedAtCreation pozwala wypełnić pamięć od razu, bez stagingu.",
        "Creates a linear block of GPU memory. size must be a multiple of 4 and usage defines what the buffer may be used for. mappedAtCreation lets you fill it immediately without staging."
      ),
      params: [
        { name: "descriptor.size", type: "GPUSize64", desc: b("Rozmiar w bajtach, wielokrotność 4, nie większy niż device.limits.maxBufferSize.", "Size in bytes, a multiple of 4, no larger than device.limits.maxBufferSize.") },
        { name: "descriptor.usage", type: "GPUBufferUsageFlags", desc: b("Kombinacja flag: VERTEX, INDEX, UNIFORM, STORAGE, COPY_SRC, COPY_DST, MAP_READ, MAP_WRITE, INDIRECT, QUERY_RESOLVE.", "Flag combination: VERTEX, INDEX, UNIFORM, STORAGE, COPY_SRC, COPY_DST, MAP_READ, MAP_WRITE, INDIRECT, QUERY_RESOLVE.") },
        { name: "descriptor.mappedAtCreation", type: "boolean", desc: b("Gdy true, bufor powstaje zamapowany i wyzerowany. Pamiętaj o unmap() przed użyciem w komendach.", "When true the buffer starts mapped and zeroed. Call unmap() before using it in commands.") },
        { name: "descriptor.label", type: "string", desc: b("Etykieta do debugowania.", "Debug label.") }
      ],
      note: b(
        "MAP_READ i MAP_WRITE wykluczają się wzajemnie. Bufor nie może być jednocześnie źródłem i celem mapowania.",
        "MAP_READ and MAP_WRITE are mutually exclusive. A buffer cannot be both a mapping source and destination."
      ),
      example: 'const buffer = device.createBuffer({\n  size: vertices.byteLength,\n  usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST\n});\ndevice.queue.writeBuffer(buffer, 0, vertices);'
    },
    {
      id: "map-async",
      cat: "buffers",
      sig: "buffer.mapAsync(mode, offset?, size?)",
      ret: "Promise<undefined>",
      desc: b(
        "Asynchronicznie mapuje zakres bufora do pamięci CPU. offset musi być wielokrotnością 8, size wielokrotnością 4. Po rozwiązaniu obietnicy dane czytasz przez getMappedRange().",
        "Asynchronously maps a buffer range into CPU memory. offset must be a multiple of 8 and size a multiple of 4. After the promise resolves, read data via getMappedRange()."
      ),
      params: [
        { name: "mode", type: 'GPUMapMode.READ | GPUMapMode.WRITE', desc: b("Kierunek dostępu. Wymaga odpowiedniej flagi usage na buforze.", "Access direction. Requires the matching usage flag on the buffer.") },
        { name: "offset", type: "GPUSize64", desc: b("Początek zakresu w bajtach, domyślnie 0, wyrównany do 8.", "Range start in bytes, defaults to 0, aligned to 8.") },
        { name: "size", type: "GPUSize64", desc: b("Długość zakresu, domyślnie do końca bufora, wyrównana do 4.", "Range length, defaults to the buffer end, aligned to 4.") }
      ],
      note: b(
        "Nie trzymaj bufora zamapowanego dłużej niż trzeba — zmapowany zakres blokuje niektóre optymalizacje sterownika i uniemożliwia użycie w komendach.",
        "Do not keep a buffer mapped longer than needed — a mapped range blocks some driver optimisations and prevents command use."
      ),
      example: 'await buffer.mapAsync(GPUMapMode.READ);\nconst data = new Float32Array(buffer.getMappedRange());\nbuffer.unmap();'
    },
    {
      id: "get-mapped-range",
      cat: "buffers",
      sig: "buffer.getMappedRange(offset?, size?)",
      ret: "ArrayBuffer",
      desc: b(
        "Zwraca widok ArrayBuffer na zmapowany zakres. Kolejne wywołania z tymi samymi argumentami zwracają ten sam bufor; po unmap() dostęp jest nieaktualny.",
        "Returns an ArrayBuffer view over the mapped range. Repeated calls with the same arguments return the same buffer; after unmap() the view is stale."
      ),
      params: [
        { name: "offset", type: "GPUSize64", desc: b("Przesunięcie względem początku mapowania, domyślnie 0.", "Offset relative to the mapping start, defaults to 0.") },
        { name: "size", type: "GPUSize64", desc: b("Długość widoku; domyślnie cały zmapowany zakres.", "View length; defaults to the whole mapped range.") }
      ],
      note: b(
        "Twórz na tym widoku typowane tablice (Float32Array, Uint32Array) i kopiuj dane od razu. Nie przechowuj referencji po unmap().",
        "Create typed arrays (Float32Array, Uint32Array) over the view and copy data immediately. Do not keep references after unmap()."
      ),
      example: 'const view = new DataView(buffer.getMappedRange());\nconsole.log(view.getFloat32(0, true));\nbuffer.unmap();'
    },
    {
      id: "unmap",
      cat: "buffers",
      sig: "buffer.unmap()",
      ret: "undefined",
      desc: b(
        "Kończy mapowanie i oddaje bufor GPU. Zmiany zapisane w trybie WRITE stają się widoczne dla dalszych komend.",
        "Ends the mapping and returns the buffer to the GPU. Changes written in WRITE mode become visible to subsequent commands."
      ),
      params: [],
      note: b(
        "Wywołuj w finally — wyjątek w kodzie przetwarzającym dane nie może zostawić bufora zablokowanego.",
        "Call it in finally — an exception in data processing must not leave the buffer locked."
      ),
      example: 'try {\n  await buffer.mapAsync(GPUMapMode.WRITE);\n  new Float32Array(buffer.getMappedRange()).set(values);\n} finally {\n  buffer.unmap();\n}'
    },
    {
      id: "buffer-destroy",
      cat: "buffers",
      sig: "buffer.destroy()",
      ret: "undefined",
      desc: b(
        "Niszczy bufor i zwalnia jego pamięć. Wywołanie jest bezpieczne wielokrotnie; dalsze użycie obiektu to błąd walidacji.",
        "Destroys the buffer and frees its memory. Safe to call repeatedly; using the object afterwards is a validation error."
      ),
      params: [],
      note: b(
        "W rendererze z pulą buforów rzadko niszczysz je co klatkę — zwracaj je do puli i nadpisuj danymi.",
        "In a pooled renderer you rarely destroy buffers per frame — return them to the pool and overwrite."
      ),
      example: 'buffer.destroy();'
    },

    /* ---------------- TEXTURES ---------------- */
    {
      id: "create-texture",
      cat: "textures",
      sig: "device.createTexture(descriptor)",
      ret: "GPUTexture",
      desc: b(
        "Tworzy teksturę 1D, 2D lub 3D. size to tablica [szerokość, wysokość, warstwy]; dla 1D podajesz tylko szerokość, dla 3D trzy wymiary.",
        "Creates a 1D, 2D or 3D texture. size is [width, height, layers]; for 1D only width, for 3D all three dimensions."
      ),
      params: [
        { name: "descriptor.size", type: "[number, number?, number?]", desc: b("Wymiary w tekselach. Wysokość i warstwy domyślnie 1.", "Dimensions in texels. Height and layers default to 1.") },
        { name: "descriptor.format", type: "GPUTextureFormat", desc: b("Format teksela, np. rgba8unorm, rgba16float, depth24plus. Decyduje o precyzji i użyciu.", "Texel format, e.g. rgba8unorm, rgba16float, depth24plus. Determines precision and use.") },
        { name: "descriptor.usage", type: "GPUTextureUsageFlags", desc: b("RENDER_ATTACHMENT, TEXTURE_BINDING, COPY_SRC, COPY_DST, STORAGE_BINDING.", "RENDER_ATTACHMENT, TEXTURE_BINDING, COPY_SRC, COPY_DST, STORAGE_BINDING.") },
        { name: "descriptor.mipLevelCount", type: "number", desc: b("Liczba poziomów mipmap. Dla pełnego łańcucha: floor(log2(max(w,h))) + 1.", "Mip level count. Full chain: floor(log2(max(w,h))) + 1.") },
        { name: "descriptor.sampleCount", type: "number", desc: b("Liczba próbek MSAA: 1 lub 4. Tekstura MSAA nie może mieć mipmap ani być 3D.", "MSAA sample count: 1 or 4. An MSAA texture cannot have mips or be 3D.") }
      ],
      note: b(
        "Tekstura bez TEXTURE_BINDING nie da się podać do shadera, a bez RENDER_ATTACHMENT nie może być celem renderu. Ustala to usage, nie format.",
        "A texture without TEXTURE_BINDING cannot be sampled and without RENDER_ATTACHMENT cannot be a render target. usage decides, not format."
      ),
      example: 'const texture = device.createTexture({\n  size: [width, height],\n  format: "rgba8unorm",\n  usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST\n});'
    },
    {
      id: "create-view",
      cat: "textures",
      sig: "texture.createView(descriptor?)",
      ret: "GPUTextureView",
      desc: b(
        "Tworzy widok na teksturę — to widoki, nie same tekstury, trafiają do bind groupów i attachmentów. Widok może obejmować podzakres mipów lub warstw.",
        "Creates a view onto a texture — views, not textures, go into bind groups and attachments. A view can cover a subset of mips or layers."
      ),
      params: [
        { name: "descriptor.dimension", type: '"1d" | "2d" | "3d"', desc: b("Interpretacja danych. Dla tablicy warstw użyj 2d z arrayLayerCount.", "Data interpretation. For layered arrays use 2d with arrayLayerCount.") },
        { name: "descriptor.baseMipLevel / mipLevelCount", type: "number", desc: b("Zakres poziomów mipmap widoczny w widoku.", "Mip range exposed by the view.") },
        { name: "descriptor.baseArrayLayer / arrayLayerCount", type: "number", desc: b("Zakres warstw — dla texture_2d_array i cube.", "Layer range — for texture_2d_array and cube.") },
        { name: "descriptor.aspect", type: '"all" | "depth-only" | "stencil-only"', desc: b("Dla formatów głębi/stencil wybiera aspekt.", "For depth/stencil formats selects the aspect.") }
      ],
      note: b(
        "Cube view wymaga 6 warstw i kwadratowej tekstury. Dla depth-only użyj aspect: \"depth-only\".",
        "A cube view needs 6 layers and a square texture. For depth-only use aspect: \"depth-only\"."
      ),
      example: 'const view = texture.createView({ dimension: "2d" });'
    },
    {
      id: "create-sampler",
      cat: "textures",
      sig: "device.createSampler(descriptor?)",
      ret: "GPUSampler",
      desc: b(
        "Definiuje sposób próbkowania: filtrowanie, adresowanie poza zakresem, anizotropię i porównywanie dla cieni.",
        "Defines sampling: filtering, out-of-range addressing, anisotropy and comparison for shadows."
      ),
      params: [
        { name: "descriptor.magFilter / minFilter", type: '"nearest" | "linear"', desc: b("Filtrowanie powiększenia i pomniejszenia. nearest daje ostry, pikselowy obraz.", "Magnification and minification filtering. nearest gives a sharp, pixelated look.") },
        { name: "descriptor.mipmapFilter", type: '"nearest" | "linear"', desc: b("Filtrowanie między poziomami mipmap.", "Filtering between mip levels.") },
        { name: "descriptor.addressModeU/V/W", type: '"clamp-to-edge" | "repeat" | "mirror-repeat"', desc: b("Zachowanie poza zakresem UV.", "Behaviour outside the UV range.") },
        { name: "descriptor.compare", type: 'GPUCompareFunction', desc: b("Włącza sampler porównania dla textureSampleCompare (cienie).", "Enables a comparison sampler for textureSampleCompare (shadows).") },
        { name: "descriptor.maxAnisotropy", type: "number", desc: b("Maksymalna anizotropia, zwykle 1–16. Wymaga filtrowania linear.", "Maximum anisotropy, usually 1–16. Requires linear filtering.") }
      ],
      note: b(
        "Sampler porównania nie może być użyty z textureSample — tylko z textureSampleCompare. To najczęstszy błąd przy cieniach.",
        "A comparison sampler cannot be used with textureSample — only textureSampleCompare. This is the classic shadow bug."
      ),
      example: 'const sampler = device.createSampler({\n  magFilter: "linear", minFilter: "linear",\n  addressModeU: "repeat", addressModeV: "repeat"\n});'
    },
    {
      id: "write-texture",
      cat: "textures",
      sig: "queue.writeTexture(destination, data, dataLayout, size)",
      ret: "undefined",
      desc: b(
        "Wysyła dane CPU do tekstury. W copyBufferToTexture, gdzie źródłem jest bufor GPU, bytesPerRow musi być wielokrotnością 256. writeTexture kopiuje prosto z pamięci JS i tego ograniczenia nie ma.",
        "Uploads CPU data into a texture. In copyBufferToTexture, where the source is a GPU buffer, bytesPerRow must be a multiple of 256. writeTexture copies straight from JS memory and has no such restriction."
      ),
      params: [
        { name: "destination", type: "{ texture, mipLevel?, origin?, aspect? }", desc: b("Tekstura docelowa i miejsce zapisu.", "Target texture and write location.") },
        { name: "data", type: "BufferSource", desc: b("Bajty do wysłania. Dla rgba8unorm to 4 bajty na teksel.", "Bytes to upload. For rgba8unorm that is 4 bytes per texel.") },
        { name: "dataLayout.bytesPerRow", type: "number", desc: b("Liczba bajtów w wierszu obrazu źródłowego.", "Bytes per row in the source image.") },
        { name: "size", type: "[number, number, number]", desc: b("Rozmiar kopiowanego regionu w tekselach.", "Size of the copied region in texels.") }
      ],
      note: b(
        "Dla tekstur z mipami wyślij każdy poziom osobno. writeTexture nie generuje mipmap — zrobisz to compute shaderem albo shaderem pełnoekranowym.",
        "For mipped textures upload each level separately. writeTexture does not generate mips — do it with a compute or fullscreen shader."
      ),
      example: 'device.queue.writeTexture(\n  { texture },\n  imageData.data,\n  { bytesPerRow: 4 * width, rowsPerImage: height },\n  [width, height, 1]\n);'
    },
    {
      id: "import-external-texture",
      cat: "textures",
      sig: "device.importExternalTexture({ source })",
      ret: "GPUExternalTexture",
      desc: b(
        "Importuje klatkę wideo (HTMLVideoElement) bez kopiowania do własnej tekstury. Wynik jest krótkotrwały: pobieraj go tuż przed nagraniem komend i nie przechowuj między klatkami.",
        "Imports a video frame (HTMLVideoElement) without copying into your own texture. The result is short-lived: obtain it right before recording commands and never keep it across frames."
      ),
      params: [
        { name: "source", type: "HTMLVideoElement", desc: b("Element wideo z gotową klatką (readyState >= HAVE_CURRENT_DATA).", "A video element with a decoded frame (readyState >= HAVE_CURRENT_DATA).") }
      ],
      note: b(
        "Do bind groupu podajesz GPUExternalTexture bezpośrednio, nie przez createView. Nie przechowuj go między klatkami.",
        "Bind the GPUExternalTexture directly, not via createView. Do not keep it across frames."
      ),
      example: 'const external = device.importExternalTexture({ source: video });'
    },

    /* ---------------- SHADERS ---------------- */
    {
      id: "create-shader-module",
      cat: "shaders",
      sig: "device.createShaderModule(descriptor)",
      ret: "GPUShaderModule",
      desc: b(
        "Kompiluje kod WGSL do modułu shadera. Sam moduł nie jest jeszcze pipeline'em — dopiero deskryptor pipeline'u wskazuje entry point i etap.",
        "Compiles WGSL source into a shader module. A module is not a pipeline — the pipeline descriptor selects the entry point and stage."
      ),
      params: [
        { name: "descriptor.code", type: "string", desc: b("Źródło WGSL jako string — plik pobierasz sam przez fetch().", "WGSL source. WebGPU takes a string, so fetch the file yourself.") },
        { name: "descriptor.label", type: "string", desc: b("Etykieta modułu w komunikatach kompilacji.", "Module label in compilation messages.") }
      ],
      note: b(
        "Błędy składni nie rzucają wyjątku w createShaderModule. Sprawdzaj getCompilationInfo() albo twórz pipeline asynchronicznie.",
        "Syntax errors do not throw in createShaderModule. Check getCompilationInfo() or create the pipeline asynchronously."
      ),
      example: 'const module = device.createShaderModule({ code: wgsl, label: "triangle" });'
    },
    {
      id: "get-compilation-info",
      cat: "shaders",
      sig: "shaderModule.getCompilationInfo()",
      ret: "Promise<GPUCompilationInfo>",
      desc: b(
        "Zwraca listę komunikatów kompilatora WGSL: type (error/warning/info), message, lineNum, linePos, offset i length.",
        "Returns WGSL compiler messages: type (error/warning/info), message, lineNum, linePos, offset and length."
      ),
      params: [],
      note: b(
        "Wypisuj komunikaty w konsoli z numerem linii. To najszybsza droga od „czarny ekran” do konkretnej literówki.",
        "Log messages with line numbers. It is the fastest route from a black screen to a concrete typo."
      ),
      example: 'const info = await module.getCompilationInfo();\ninfo.messages.forEach(m => console.error(m.lineNum, m.message));'
    },
    {
      id: "render-pipeline",
      cat: "pipelines",
      sig: "device.createRenderPipeline(descriptor)",
      ret: "GPURenderPipeline",
      desc: b(
        "Tworzy kompletny stan renderowania: shadery, layout wierzchołków, prymitywy, głębię, MSAA i cele koloru. Wszystko jest niezmienne — zmiana stanu wymaga nowego pipeline'u.",
        "Creates the complete render state: shaders, vertex layout, primitives, depth, MSAA and color targets. Everything is immutable — changing state requires a new pipeline."
      ),
      params: [
        { name: "descriptor.layout", type: '"auto" | GPUPipelineLayout', desc: b("auto tworzy layout z shaderów, ale nie pozwala go współdzielić. Do produkcji buduj jawny layout.", "auto derives a layout from the shaders but cannot be shared. Build an explicit layout for production.") },
        { name: "descriptor.vertex", type: "{ module, entryPoint, buffers }", desc: b("Moduł, nazwa funkcji @vertex i opis buforów wierzchołków (arrayStride, stepMode, attributes).", "Module, @vertex function name and vertex buffer description (arrayStride, stepMode, attributes).") },
        { name: "descriptor.fragment", type: "{ module, entryPoint, targets }", desc: b("Moduł, funkcja @fragment i lista celów koloru z formatem, blendem i writeMask.", "Module, @fragment function and color targets with format, blend and writeMask.") },
        { name: "descriptor.primitive", type: "{ topology, cullMode, frontFace }", desc: b("Sposób składania trójkątów i odrzucanie tylnych ścian.", "Triangle assembly and back-face culling.") },
        { name: "descriptor.depthStencil", type: "{ format, depthWriteEnabled, depthCompare }", desc: b("Konfiguracja testu głębi; wymagana, gdy pass ma attachment głębi.", "Depth test configuration; required when the pass has a depth attachment.") },
        { name: "descriptor.multisample", type: "{ count, alphaToCoverageEnabled }", desc: b("Liczba próbek musi zgadzać się z teksturami passu.", "Sample count must match the pass textures.") }
      ],
      note: b(
        "Używaj createRenderPipelineAsync w czasie ładowania — kompilacja nie zablokuje wątku i unikniesz zacięć animacji.",
        "Use createRenderPipelineAsync while loading — compilation will not block the thread and you avoid animation hitches."
      ),
      example: 'const pipeline = device.createRenderPipeline({\n  layout: "auto",\n  vertex: { module, entryPoint: "vs_main" },\n  fragment: { module, entryPoint: "fs_main", targets: [{ format }] }\n});'
    },
    {
      id: "compute-pipeline",
      cat: "pipelines",
      sig: "device.createComputePipeline(descriptor)",
      ret: "GPUComputePipeline",
      desc: b(
        "Tworzy pipeline compute z jednym entry pointem @compute. Zakres pracy określasz później przez dispatchWorkgroups.",
        "Creates a compute pipeline with one @compute entry point. Work size is set later via dispatchWorkgroups."
      ),
      params: [
        { name: "descriptor.layout", type: '"auto" | GPUPipelineLayout', desc: b("Jak w pipeline graficznym: auto lub jawny layout.", "As in a render pipeline: auto or an explicit layout.") },
        { name: "descriptor.compute.module", type: "GPUShaderModule", desc: b("Moduł zawierający funkcję @compute.", "Module containing the @compute function.") },
        { name: "descriptor.compute.entryPoint", type: "string", desc: b("Nazwa funkcji wejściowej.", "Entry function name.") },
        { name: "descriptor.compute.constants", type: "Record<string, number>", desc: b("Wartości dla override w WGSL, ustalane przy tworzeniu pipeline'u.", "Values for WGSL override constants, fixed at pipeline creation.") }
      ],
      note: b(
        "Pipeline compute współdzieli bind group layout z pipeline'em graficznym tylko wtedy, gdy używasz jawnego layoutu.",
        "A compute pipeline shares bind group layouts with a render pipeline only when you use an explicit layout."
      ),
      example: 'const pipeline = device.createComputePipeline({\n  layout: "auto",\n  compute: { module, entryPoint: "main" }\n});'
    },
    {
      id: "get-bind-group-layout",
      cat: "pipelines",
      sig: "pipeline.getBindGroupLayout(index)",
      ret: "GPUBindGroupLayout",
      desc: b(
        "Zwraca layout grupy o danym indeksie. Działa dla layoutu auto i jawnego — pozwala tworzyć bind groupy bez ręcznego powielania definicji.",
        "Returns the layout of the group at the given index. Works for auto and explicit layouts — lets you create bind groups without duplicating definitions."
      ),
      params: [
        { name: "index", type: "number", desc: b("Numer grupy zgodny z @group(n) w WGSL.", "Group index matching @group(n) in WGSL.") }
      ],
      note: b(
        "Dla layoutu auto to jedyny sposób poznania wymaganego layoutu. Dla jawnego lepiej trzymać się własnych obiektów.",
        "With auto layout this is the only way to learn the required layout. With explicit layouts, keep your own objects."
      ),
      example: 'const bgLayout = pipeline.getBindGroupLayout(0);'
    },

    /* ---------------- BINDINGS ---------------- */
    {
      id: "create-bind-group-layout",
      cat: "bindings",
      sig: "device.createBindGroupLayout(descriptor)",
      ret: "GPUBindGroupLayout",
      desc: b(
        "Opisuje, jakie zasoby shader może zobaczyć w danej grupie: typy bindingów, widoczność etapów i opcjonalne ograniczenia.",
        "Describes which resources a shader can see in a group: binding types, stage visibility and optional constraints."
      ),
      params: [
        { name: "entries[].binding", type: "number", desc: b("Numer binding zgodny z @binding(n).", "Binding index matching @binding(n).") },
        { name: "entries[].visibility", type: "GPUShaderStageFlags", desc: b("VERTEX, FRAGMENT, COMPUTE — gdzie binding jest widoczny.", "VERTEX, FRAGMENT, COMPUTE — where the binding is visible.") },
        { name: "entries[].buffer", type: "{ type, hasDynamicOffset?, minBindingSize? }", desc: b("Typ uniform/storage/read-only-storage i minimalny rozmiar.", "uniform/storage/read-only-storage type and minimum size.") },
        { name: "entries[].texture", type: "{ sampleType, viewDimension, multisampled }", desc: b("float, unfilterable-float, depth, sint, uint; wymiar widoku.", "float, unfilterable-float, depth, sint, uint; view dimension.") },
        { name: "entries[].storageTexture", type: "{ access, format, viewDimension }", desc: b("Dla textureStore: write-only lub read-write i konkretny format.", "For textureStore: write-only or read-write and a concrete format.") }
      ],
      note: b(
        "minBindingSize to tania walidacja: jeśli bufor jest mniejszy niż deklaracja, bind group odrzuci go od razu, zamiast powodować odczyt poza zakresem.",
        "minBindingSize is cheap validation: if the buffer is smaller than declared, the bind group rejects it instead of reading out of bounds."
      ),
      example: 'const layout = device.createBindGroupLayout({\n  entries: [{\n    binding: 0,\n    visibility: GPUShaderStage.VERTEX,\n    buffer: { type: "uniform" }\n  }]\n});'
    },
    {
      id: "create-bind-group",
      cat: "bindings",
      sig: "device.createBindGroup(descriptor)",
      ret: "GPUBindGroup",
      desc: b(
        "Wiąże konkretne zasoby z layoutem. Bind group jest niezmienna: zmiana tekstury oznacza nową grupę albo dynamiczny offset.",
        "Binds concrete resources to a layout. A bind group is immutable: changing a texture means a new group or a dynamic offset."
      ),
      params: [
        { name: "descriptor.layout", type: "GPUBindGroupLayout", desc: b("Layout zgodny z pipeline'em. Nie musi być tym samym obiektem, ale musi być kompatybilny.", "Layout compatible with the pipeline. It need not be the same object, but must be compatible.") },
        { name: "descriptor.entries[].binding", type: "number", desc: b("Numer binding do powiązania.", "Binding index to bind.") },
        { name: "descriptor.entries[].resource", type: "GPUBufferBinding | GPUSampler | GPUTextureView | GPUExternalTexture", desc: b("Zasób; dla bufora podaj { buffer, offset, size }.", "Resource; for a buffer pass { buffer, offset, size }.") }
      ],
      note: b(
        "Twórz bind groupy rzadko, a w pętli renderowania je tylko binduj. Alokacja grupy co klatkę to częsty powód spadków wydajności.",
        "Create bind groups rarely and only bind them in the render loop. Allocating a group per frame is a common performance killer."
      ),
      example: 'const bindGroup = device.createBindGroup({\n  layout: pipeline.getBindGroupLayout(0),\n  entries: [{ binding: 0, resource: { buffer: uniformBuffer } }]\n});'
    },
    {
      id: "create-pipeline-layout",
      cat: "bindings",
      sig: "device.createPipelineLayout(descriptor)",
      ret: "GPUPipelineLayout",
      desc: b(
        "Składa grupy w jedną deklarację używaną przez pipeline'y. Ten sam layout pozwala współdzielić bind groupy między pipeline'ami.",
        "Combines groups into one declaration used by pipelines. The same layout lets pipelines share bind groups."
      ),
      params: [
        { name: "descriptor.bindGroupLayouts", type: "GPUBindGroupLayout[]", desc: b("Kolejne grupy odpowiadają @group(0), @group(1) itd.", "Successive groups map to @group(0), @group(1), etc.") }
      ],
      note: b(
        "Jawny layout to podstawa architektury: pozwala tworzyć bind groupy przed pipeline'em i współdzielić je między wariantami shaderów.",
        "An explicit layout is an architectural foundation: it lets you create bind groups before the pipeline and share them across shader variants."
      ),
      example: 'const pipelineLayout = device.createPipelineLayout({\n  bindGroupLayouts: [frameLayout, materialLayout]\n});'
    },

    /* ---------------- ENCODING ---------------- */
    {
      id: "create-command-encoder",
      cat: "encoding",
      sig: "device.createCommandEncoder(descriptor?)",
      ret: "GPUCommandEncoder",
      desc: b(
        "Otwiera nagrywanie komend. Enkoder zbiera przejścia i kopie, a finish() zamienia je w niezmienny GPUCommandBuffer gotowy do wysłania.",
        "Opens command recording. The encoder collects passes and copies, and finish() turns them into an immutable GPUCommandBuffer ready to submit."
      ),
      params: [
        { name: "descriptor.label", type: "string", desc: b("Etykieta enkodera w narzędziach debugowania.", "Encoder label in debugging tools.") }
      ],
      note: b(
        "Jeden enkoder na klatkę to dobry start. Wiele enkoderów ma sens, gdy nagrywasz równolegle na workerach.",
        "One encoder per frame is a good start. Multiple encoders make sense when recording in parallel on workers."
      ),
      example: 'const encoder = device.createCommandEncoder({ label: "frame" });'
    },
    {
      id: "begin-render-pass",
      cat: "encoding",
      sig: "encoder.beginRenderPass(descriptor)",
      ret: "GPURenderPassEncoder",
      desc: b(
        "Rozpoczyna przejście renderowania z listą attachmentów koloru i opcjonalnym attachmentem głębi. loadOp decyduje, czy wyczyścić, czy zachować poprzednią zawartość.",
        "Starts a render pass with color attachments and an optional depth attachment. loadOp decides whether to clear or preserve previous contents."
      ),
      params: [
        { name: "colorAttachments[].view", type: "GPUTextureView", desc: b("Widok tekstury, do której pisze pass.", "Texture view the pass writes to.") },
        { name: "colorAttachments[].loadOp", type: '"clear" | "load"', desc: b("clear czyści kolorem clearValue, load zachowuje poprzednią treść.", "clear wipes with clearValue, load preserves previous contents.") },
        { name: "colorAttachments[].storeOp", type: '"store" | "discard"', desc: b("discard pozwala pominąć zapis, gdy wynik nie jest potrzebny.", "discard skips the write when the result is not needed.") },
        { name: "depthStencilAttachment", type: "{ view, depthClearValue, depthLoadOp, depthStoreOp }", desc: b("Konfiguracja głębi; format musi zgadzać się z pipeline'em.", "Depth configuration; format must match the pipeline.") }
      ],
      note: b(
        "Pass musi zostać zakończony przez end() przed finish(). Nie można zagnieżdżać przejść tego samego enkodera.",
        "A pass must be closed with end() before finish(). Passes of the same encoder cannot be nested."
      ),
      example: 'const pass = encoder.beginRenderPass({\n  colorAttachments: [{\n    view: context.getCurrentTexture().createView(),\n    clearValue: { r: 0, g: 0, b: 0, a: 1 },\n    loadOp: "clear",\n    storeOp: "store"\n  }]\n});'
    },
    {
      id: "set-pipeline",
      cat: "encoding",
      sig: "pass.setPipeline(pipeline)",
      ret: "undefined",
      desc: b(
        "Ustawia aktywny pipeline. Kolejne draw używają jego shaderów i stanu. Zmiana pipeline'u jest kosztowna — sortuj obiekty, by ograniczyć przełączenia.",
        "Sets the active pipeline. Subsequent draws use its shaders and state. Pipeline switches are costly — sort objects to reduce them."
      ),
      params: [
        { name: "pipeline", type: "GPURenderPipeline | GPUComputePipeline", desc: b("Pipeline zgodny z typem passu.", "Pipeline matching the pass type.") }
      ],
      note: b(
        "Pipeline musi być kompatybilny z formatami attachmentów passu, inaczej walidacja zgłosi błąd jeszcze przed rysowaniem.",
        "The pipeline must be compatible with the pass attachment formats or validation fails before drawing."
      ),
      example: 'pass.setPipeline(pipeline);'
    },
    {
      id: "set-bind-group",
      cat: "encoding",
      sig: "pass.setBindGroup(index, bindGroup, dynamicOffsets?)",
      ret: "undefined",
      desc: b(
        "Wiąże grupę zasobów z numerem @group. Dynamiczne offsety pozwalają użyć jednej grupy dla wielu obiektów, jeśli layout ma hasDynamicOffset.",
        "Binds a resource group to a @group index. Dynamic offsets let one group serve many objects when the layout uses hasDynamicOffset."
      ),
      params: [
        { name: "index", type: "number", desc: b("Numer grupy; musi być ustawiony rosnąco w obrębie passu.", "Group index; must be set in ascending order within a pass.") },
        { name: "bindGroup", type: "GPUBindGroup", desc: b("Grupa utworzona dla zgodnego layoutu.", "Group created for a compatible layout.") },
        { name: "dynamicOffsets", type: "number[]", desc: b("Przesunięcia dla bindingów oznaczonych hasDynamicOffset, wyrównane do 256.", "Offsets for bindings marked hasDynamicOffset, aligned to 256.") }
      ],
      note: b(
        "Kolejność ma znaczenie: setBindGroup(0) przed setBindGroup(1). Cofnięcie się do niższego indeksu wymaga nowego passu.",
        "Order matters: setBindGroup(0) before setBindGroup(1). Going back to a lower index requires a new pass."
      ),
      example: 'pass.setBindGroup(0, frameBindGroup);\npass.setBindGroup(1, objectBindGroup, [offset]);'
    },
    {
      id: "set-vertex-buffer",
      cat: "encoding",
      sig: "pass.setVertexBuffer(slot, buffer, offset?, size?)",
      ret: "undefined",
      desc: b(
        "Podłącza bufor wierzchołków do slotu opisanego w pipeline. Slot odpowiada kolejności w vertex.buffers.",
        "Attaches a vertex buffer to the slot described in the pipeline. The slot matches vertex.buffers order."
      ),
      params: [
        { name: "slot", type: "number", desc: b("Indeks bufora wierzchołków, od 0.", "Vertex buffer index, from 0.") },
        { name: "buffer", type: "GPUBuffer", desc: b("Bufor z flagą VERTEX.", "Buffer with the VERTEX usage flag.") },
        { name: "offset / size", type: "GPUSize64", desc: b("Zakres bufora używany przez draw.", "Buffer range used by the draw.") }
      ],
      note: b(
        "Bufor musi mieć usage VERTEX. COPY_DST nie wystarczy, nawet jeśli dane są poprawne.",
        "The buffer needs the VERTEX usage flag. COPY_DST is not enough even with correct data."
      ),
      example: 'pass.setVertexBuffer(0, vertexBuffer);'
    },
    {
      id: "set-index-buffer",
      cat: "encoding",
      sig: "pass.setIndexBuffer(buffer, format, offset?, size?)",
      ret: "undefined",
      desc: b(
        "Ustawia bufor indeksów. Format to uint16 lub uint32; wybór zależy od liczby wierzchołków i oszczędności pamięci.",
        "Sets the index buffer. Format is uint16 or uint32; the choice depends on vertex count and memory savings."
      ),
      params: [
        { name: "buffer", type: "GPUBuffer", desc: b("Bufor z flagą INDEX.", "Buffer with the INDEX usage flag.") },
        { name: "format", type: '"uint16" | "uint32"', desc: b("Szerokość indeksu w bajtach.", "Index width in bytes.") },
        { name: "offset", type: "GPUSize64", desc: b("Początek danych, wyrównany do rozmiaru indeksu.", "Data start, aligned to the index size.") }
      ],
      note: b(
        "uint16 wystarcza do 65 535 wierzchołków. Powyżej tej liczby musisz użyć uint32 albo dzielić siatkę.",
        "uint16 covers up to 65,535 vertices. Above that use uint32 or split the mesh."
      ),
      example: 'pass.setIndexBuffer(indexBuffer, "uint16");\npass.drawIndexed(indexCount);'
    },
    {
      id: "draw",
      cat: "encoding",
      sig: "pass.draw(vertexCount, instanceCount?, firstVertex?, firstInstance?)",
      ret: "undefined",
      desc: b(
        "Rysuje geometrię bez indeksów. firstVertex pozwala wskazać fragment bufora, a firstInstance numer instancji startowej.",
        "Draws geometry without indices. firstVertex selects a buffer slice and firstInstance sets the starting instance number."
      ),
      params: [
        { name: "vertexCount", type: "number", desc: b("Liczba wierzchołków do przetworzenia.", "Number of vertices to process.") },
        { name: "instanceCount", type: "number", desc: b("Liczba instancji, domyślnie 1.", "Instance count, defaults to 1.") },
        { name: "firstVertex", type: "number", desc: b("Przesunięcie w buforze wierzchołków.", "Offset into the vertex buffer.") },
        { name: "firstInstance", type: "number", desc: b("Wartość @builtin(instance_index) dla pierwszej instancji.", "The @builtin(instance_index) value of the first instance.") }
      ],
      note: b(
        "draw nie czyta bufora indeksów — jeśli go ustawiłeś, użyj drawIndexed. Pomylenie tych wywołań daje zniekształconą geometrię.",
        "draw ignores the index buffer — use drawIndexed if one is set. Mixing them up produces distorted geometry."
      ),
      example: 'pass.draw(3);\n// lub\npass.draw(vertexCount, instanceCount, 0, 0);'
    },
    {
      id: "draw-indexed",
      cat: "encoding",
      sig: "pass.drawIndexed(indexCount, instanceCount?, firstIndex?, baseVertex?, firstInstance?)",
      ret: "undefined",
      desc: b(
        "Rysuje z buforem indeksów. baseVertex dodaje przesunięcie do każdego indeksu, co pozwala łączyć siatki w jednym buforze.",
        "Draws using an index buffer. baseVertex adds an offset to every index, letting you merge meshes into one buffer."
      ),
      params: [
        { name: "indexCount", type: "number", desc: b("Liczba indeksów do przetworzenia.", "Number of indices to process.") },
        { name: "instanceCount", type: "number", desc: b("Liczba instancji, domyślnie 1.", "Instance count, defaults to 1.") },
        { name: "firstIndex", type: "number", desc: b("Przesunięcie w buforze indeksów (w indeksach, nie bajtach).", "Offset into the index buffer (in indices, not bytes).") },
        { name: "baseVertex", type: "number", desc: b("Wartość dodawana do każdego indeksu.", "Value added to each index.") }
      ],
      note: b(
        "firstIndex liczy się w indeksach. Mylenie go z bajtami to klasyczny błąd przy atlasach siatek.",
        "firstIndex counts indices. Confusing it with bytes is a classic mesh-atlas bug."
      ),
      example: 'pass.drawIndexed(36, 1, 0, 0, 0);'
    },
    {
      id: "draw-indirect",
      cat: "encoding",
      sig: "pass.drawIndirect(indirectBuffer, indirectOffset)",
      ret: "undefined",
      desc: b(
        "Rysuje, czytając parametry z bufora GPU. Pozwala compute shaderowi przygotować listę rysowań bez udziału CPU.",
        "Draws with parameters read from a GPU buffer. A compute shader can prepare the draw list without CPU involvement."
      ),
      params: [
        { name: "indirectBuffer", type: "GPUBuffer", desc: b("Bufor z flagą INDIRECT zawierający argumenty draw.", "Buffer with the INDIRECT flag holding draw arguments.") },
        { name: "indirectOffset", type: "GPUSize64", desc: b("Przesunięcie do struktury argumentów, wyrównane do 4.", "Offset to the argument struct, aligned to 4.") }
      ],
      note: b(
        "Liczba argumentów i ich kolejność muszą dokładnie odpowiadać draw/drawIndexed. Błąd w układzie kończy się ciszą na ekranie, nie wyjątkiem.",
        "Argument count and order must exactly match draw/drawIndexed. A layout mistake ends in a silent screen, not an exception."
      ),
      example: '// [vertexCount, instanceCount, firstVertex, firstInstance]\npass.drawIndirect(argsBuffer, 0);'
    },
    {
      id: "dispatch-workgroups",
      cat: "encoding",
      sig: "pass.dispatchWorkgroups(x, y?, z?)",
      ret: "undefined",
      desc: b(
        "Uruchamia compute shader dla siatki grup roboczych. Łączna liczba wywołań to x*y*z*workgroup_size.",
        "Runs the compute shader over a grid of workgroups. Total invocations are x*y*z*workgroup_size."
      ),
      params: [
        { name: "x, y, z", type: "number", desc: b("Liczba grup w każdym wymiarze; maksimum zależy od urządzenia (zwykle 65 535).", "Workgroup count per dimension; the maximum depends on the device (usually 65,535).") }
      ],
      note: b(
        "Nie dispatchuj pustych grup. Zaokrąglaj liczbę elementów w górę i odrzucaj nadmiarowe wywołania w shaderze przez sprawdzenie indeksu.",
        "Do not dispatch empty groups. Round element counts up and discard excess invocations in the shader by checking the index."
      ),
      example: 'const groups = Math.ceil(count / 64);\npass.dispatchWorkgroups(groups, 1, 1);'
    },
    {
      id: "copy-buffer-to-texture",
      cat: "encoding",
      sig: "encoder.copyBufferToTexture(source, destination, size)",
      ret: "undefined",
      desc: b(
        "Kopiuje dane z bufora do tekstury. To główna droga ładowania obrazów i mipmap, gdy dane są już w pamięci GPU.",
        "Copies data from a buffer into a texture. The main route for uploading images and mips when data already lives in GPU memory."
      ),
      params: [
        { name: "source", type: "{ buffer, offset?, bytesPerRow?, rowsPerImage? }", desc: b("Bufor źródłowy i układ wierszy; bytesPerRow musi być wielokrotnością 256.", "Source buffer and row layout; bytesPerRow must be a multiple of 256.") },
        { name: "destination", type: "{ texture, mipLevel?, origin?, aspect? }", desc: b("Tekstura i miejsce docelowe.", "Target texture and location.") },
        { name: "size", type: "[number, number, number]", desc: b("Rozmiar regionu w tekselach.", "Region size in texels.") }
      ],
      note: b(
        "Wyrównanie 256 bajtów na wiersz oznacza, że obraz 100 px szerokości zajmuje wiersz 512 bajtów. Bez tego kopiowanie zgłosi błąd walidacji.",
        "The 256-byte row alignment means a 100 px wide image occupies 512 bytes per row. Without it the copy is a validation error."
      ),
      example: 'encoder.copyBufferToTexture(\n  { buffer: staging, bytesPerRow: 256 * 4 },\n  { texture },\n  [width, height, 1]\n);'
    },
    {
      id: "finish",
      cat: "encoding",
      sig: "encoder.finish(descriptor?)",
      ret: "GPUCommandBuffer",
      desc: b(
        "Zamyka enkoder i zwraca niezmienny bufor komend. Po finish() nie można już nagrywać do tego enkodera.",
        "Closes the encoder and returns an immutable command buffer. After finish() the encoder cannot record more."
      ),
      params: [
        { name: "descriptor.label", type: "string", desc: b("Etykieta bufora komend.", "Command buffer label.") }
      ],
      note: b(
        "Każde przejście musi być zamknięte przed finish(). Otwarty pass to błąd walidacji i brak obrazu.",
        "Every pass must be closed before finish(). An open pass is a validation error and no image."
      ),
      example: 'const commandBuffer = encoder.finish();\ndevice.queue.submit([commandBuffer]);'
    },

    /* ---------------- QUEUE ---------------- */
    {
      id: "queue-submit",
      cat: "queue",
      sig: "device.queue.submit(commandBuffers)",
      ret: "undefined",
      desc: b(
        "Wysyła bufor komend do GPU. Kolejność w tablicy jest kolejnością wykonania; submit nie czeka na zakończenie pracy.",
        "Submits command buffers to the GPU. Array order is execution order; submit does not wait for completion."
      ),
      params: [
        { name: "commandBuffers", type: "GPUCommandBuffer[]", desc: b("Bufory komend do wykonania po kolei.", "Command buffers executed in order.") }
      ],
      note: b(
        "Nie czytaj wyników GPU natychmiast po submit. Użyj onSubmittedWorkDone() albo mapAsync na buforze docelowym.",
        "Do not read GPU results right after submit. Use onSubmittedWorkDone() or mapAsync on the destination buffer."
      ),
      example: 'device.queue.submit([commandBuffer]);'
    },
    {
      id: "write-buffer",
      cat: "queue",
      sig: "queue.writeBuffer(buffer, bufferOffset, data, dataOffset?, size?)",
      ret: "undefined",
      desc: b(
        "Kopiuje dane z pamięci JS do bufora GPU. Wygodne dla małych i średnich aktualizacji: uniformów, macierzy, list instancji.",
        "Copies JS memory into a GPU buffer. Convenient for small and medium updates: uniforms, matrices, instance lists."
      ),
      params: [
        { name: "buffer", type: "GPUBuffer", desc: b("Bufor z flagą COPY_DST.", "Buffer with the COPY_DST flag.") },
        { name: "bufferOffset", type: "GPUSize64", desc: b("Miejsce zapisu, wielokrotność 4.", "Write location, a multiple of 4.") },
        { name: "data", type: "BufferSource", desc: b("Dane; rozmiar musi być wielokrotnością 4.", "Data; size must be a multiple of 4.") },
        { name: "dataOffset / size", type: "number", desc: b("Zakres danych źródłowych w bajtach.", "Source data range in bytes.") }
      ],
      note: b(
        "writeBuffer nie jest darmowe: tworzy wewnętrzny staging i kopię. Przy dużych, częstych aktualizacjach lepszy jest własny bufor mapowany i podwójne buforowanie.",
        "writeBuffer is not free: it creates internal staging and a copy. For large frequent updates prefer your own mapped buffer with double buffering."
      ),
      example: 'device.queue.writeBuffer(uniformBuffer, 0, matrix);'
    },
    {
      id: "on-submitted-work-done",
      cat: "queue",
      sig: "queue.onSubmittedWorkDone()",
      ret: "Promise<undefined>",
      desc: b(
        "Rozwiązuje się, gdy cała praca wysłana do kolejki została wykonana. To najprostszy sposób synchronizacji CPU z GPU bez mapowania.",
        "Resolves when all work submitted to the queue has completed. The simplest CPU–GPU sync without mapping."
      ),
      params: [],
      note: b(
        "Nie wywołuj tego co klatkę — zatrzymuje potok. Używaj przy odczytach, zrzutach ekranu i pomiarach.",
        "Do not call it every frame — it stalls the pipeline. Use it for readbacks, screenshots and measurements."
      ),
      example: 'device.queue.submit([cmd]);\nawait device.queue.onSubmittedWorkDone();'
    },

    /* ---------------- CANVAS ---------------- */
    {
      id: "get-context",
      cat: "canvas",
      sig: "canvas.getContext(\"webgpu\")",
      ret: "GPUCanvasContext | null",
      desc: b(
        "Pobiera kontekst WebGPU z elementu canvas. Zwraca null, jeśli canvas ma już inny kontekst lub WebGPU jest niedostępne.",
        "Gets the WebGPU context from a canvas element. Returns null if the canvas already has another context or WebGPU is unavailable."
      ),
      params: [],
      note: b(
        "Jeden canvas ma jeden kontekst. Nie wywołuj getContext(\"2d\") i getContext(\"webgpu\") na tym samym elemencie.",
        "One canvas has one context. Do not call getContext(\"2d\") and getContext(\"webgpu\") on the same element."
      ),
      example: 'const context = canvas.getContext("webgpu");'
    },
    {
      id: "configure",
      cat: "canvas",
      sig: "context.configure(configuration)",
      ret: "undefined",
      desc: b(
        "Wiąże kontekst z urządzeniem i formatem. Od tej chwili getCurrentTexture() zwraca teksturę gotową do renderu i prezentacji.",
        "Binds the context to a device and format. From then on getCurrentTexture() returns a texture ready to render into and present."
      ),
      params: [
        { name: "configuration.device", type: "GPUDevice", desc: b("Urządzenie, na którym będzie renderowany canvas.", "Device that renders the canvas.") },
        { name: "configuration.format", type: "GPUTextureFormat", desc: b("Zwykle navigator.gpu.getPreferredCanvasFormat().", "Usually navigator.gpu.getPreferredCanvasFormat().") },
        { name: "configuration.usage", type: "GPUTextureUsageFlags", desc: b("Domyślnie RENDER_ATTACHMENT; dodaj COPY_SRC do zrzutów ekranu.", "Defaults to RENDER_ATTACHMENT; add COPY_SRC for screenshots.") },
        { name: "configuration.alphaMode", type: '"opaque" | "premultiplied"', desc: b("Sposób traktowania kanału alfa przy prezentacji.", "How alpha is treated during presentation.") }
      ],
      note: b(
        "Po zmianie rozmiaru canvasu nie trzeba konfigurować ponownie — tekstura dopasowuje się do canvas.width/height. Rekonfiguruj przy zmianie urządzenia.",
        "Resizing the canvas needs no reconfiguration — the texture follows canvas.width/height. Reconfigure when the device changes."
      ),
      example: 'context.configure({\n  device,\n  format: navigator.gpu.getPreferredCanvasFormat(),\n  alphaMode: "opaque"\n});'
    },
    {
      id: "get-current-texture",
      cat: "canvas",
      sig: "context.getCurrentTexture()",
      ret: "GPUTexture",
      desc: b(
        "Zwraca teksturę bieżącej klatki. W tej samej klatce kolejne wywołania zwracają tę samą teksturę; po prezentacji zmienia się ona w następną z łańcucha.",
        "Returns the current frame texture. Within one frame repeated calls return the same texture; after presentation it advances to the next in the swap chain."
      ),
      params: [],
      note: b(
        "Nie przechowuj tej tekstury między klatkami. Do odczytu użyj własnej tekstury i skopiuj wynik.",
        "Do not keep this texture across frames. For readback use your own texture and copy the result."
      ),
      example: 'const view = context.getCurrentTexture().createView();'
    },
    {
      id: "unconfigure",
      cat: "canvas",
      sig: "context.unconfigure()",
      ret: "undefined",
      desc: b(
        "Odpina kontekst od urządzenia i zwalnia zasoby prezentacji. Canvas przestaje być aktualizowany.",
        "Detaches the context from the device and releases presentation resources. The canvas stops updating."
      ),
      params: [],
      note: b(
        "Przydatne przy zmianie urządzenia, wejściu w tryb uśpienia karty albo demontażu komponentu.",
        "Useful when switching devices, entering a tab sleep state or unmounting a component."
      ),
      example: 'context.unconfigure();'
    },

    /* ---------------- QUERIES ---------------- */
    {
      id: "create-query-set",
      cat: "queries",
      sig: "device.createQuerySet({ type, count })",
      ret: "GPUQuerySet",
      desc: b(
        "Tworzy zestaw zapytań. type to \"timestamp\" (pomiar czasu, wymaga funkcji timestamp-query) lub \"occlusion\" (czy piksele przeszły test głębi).",
        "Creates a query set. type is \"timestamp\" (timing, requires the timestamp-query feature) or \"occlusion\" (whether pixels passed the depth test)."
      ),
      params: [
        { name: "type", type: '"timestamp" | "occlusion"', desc: b("Rodzaj zapytania.", "Query kind.") },
        { name: "count", type: "number", desc: b("Liczba miejsc w zestawie; każdy pomiar zużywa jedno.", "Number of slots; each measurement consumes one.") }
      ],
      note: b(
        "Timestampy mierzą czas GPU, nie CPU. Wynik odczytasz po resolveQuerySet do bufora z flagami QUERY_RESOLVE i MAP_READ, a potem przez mapAsync.",
        "Timestamps measure GPU time, not CPU. Read results via resolveQuerySet into a buffer with QUERY_RESOLVE and MAP_READ, then mapAsync."
      ),
      example: 'const querySet = device.createQuerySet({ type: "timestamp", count: 2 });'
    },
    {
      id: "write-timestamp",
      cat: "queries",
      sig: "encoder.writeTimestamp(querySet, queryIndex)",
      ret: "undefined",
      desc: b(
        "Zapisuje znacznik czasu w danym miejscu strumienia komend. W passie renderowania użyj timestampWrites w deskryptorze passu.",
        "Writes a timestamp at that point in the command stream. Inside a render pass use timestampWrites in the pass descriptor."
      ),
      params: [
        { name: "querySet", type: "GPUQuerySet", desc: b("Zestaw typu timestamp.", "A timestamp query set.") },
        { name: "queryIndex", type: "number", desc: b("Indeks miejsca w zestawie.", "Slot index in the set.") }
      ],
      note: b(
        "Wartości timestampów są w nanosekundach, ale ich dokładność zależy od sterownika. Mierz różnice, nie wartości absolutne.",
        "Timestamp values are in nanoseconds, but accuracy depends on the driver. Measure differences, not absolute values."
      ),
      example: 'encoder.writeTimestamp(querySet, 0);\n// ... render ...\nencoder.writeTimestamp(querySet, 1);'
    },
    {
      id: "resolve-query-set",
      cat: "queries",
      sig: "encoder.resolveQuerySet(querySet, firstQuery, queryCount, destination, destinationOffset)",
      ret: "undefined",
      desc: b(
        "Kopiuje wyniki zapytań do bufora. Bufor musi mieć flagę QUERY_RESOLVE i COPY_SRC (lub MAP_READ), a offset być wyrównany.",
        "Copies query results into a buffer. The buffer needs QUERY_RESOLVE and COPY_SRC (or MAP_READ), and the offset must be aligned."
      ),
      params: [
        { name: "querySet", type: "GPUQuerySet", desc: b("Źródłowy zestaw.", "Source query set.") },
        { name: "firstQuery / queryCount", type: "number", desc: b("Zakres zapytań do skopiowania.", "Range of queries to copy.") },
        { name: "destination", type: "GPUBuffer", desc: b("Bufor wyników, 8 bajtów na timestamp.", "Result buffer, 8 bytes per timestamp.") },
        { name: "destinationOffset", type: "GPUSize64", desc: b("Przesunięcie zapisu, wyrównane do 256.", "Write offset, aligned to 256.") }
      ],
      note: b(
        "Po resolve wyślij komendę i poczekaj na onSubmittedWorkDone lub mapAsync, zanim odczytasz liczby.",
        "After resolve, submit and wait for onSubmittedWorkDone or mapAsync before reading numbers."
      ),
      example: 'encoder.resolveQuerySet(querySet, 0, 2, resultBuffer, 0);'
    },

    /* ---------------- DEBUG ---------------- */
    {
      id: "push-error-scope",
      cat: "debug",
      sig: "device.pushErrorScope(filter)",
      ret: "undefined",
      desc: b(
        "Otwiera zakres przechwytywania błędów. filter to \"validation\", \"out-of-memory\" lub \"internal\". Błędy w zakresie nie trafiają do konsoli, tylko do popErrorScope().",
        "Opens an error-capturing scope. filter is \"validation\", \"out-of-memory\" or \"internal\". Errors inside the scope do not reach the console but popErrorScope()."
      ),
      params: [
        { name: "filter", type: '"validation" | "out-of-memory" | "internal"', desc: b("Rodzaj błędów do przechwycenia.", "Kind of errors to capture.") }
      ],
      note: b(
        "Zakresy można zagnieżdżać. Zamykaj je zawsze w odwrotnej kolejności do tej, w jakiej je otworzyłeś.",
        "Scopes can be nested. Always close them in the reverse order they were opened."
      ),
      example: 'device.pushErrorScope("validation");\n// risky call\ndevice.popErrorScope().then(err => { if (err) console.error(err.message); });'
    },
    {
      id: "pop-error-scope",
      cat: "debug",
      sig: "device.popErrorScope()",
      ret: "Promise<GPUError | null>",
      desc: b(
        "Zamyka zakres i zwraca pierwszy przechwycony błąd albo null. Działa asynchronicznie, bo walidacja może być odroczona.",
        "Closes the scope and returns the first captured error or null. It is asynchronous because validation may be deferred."
      ),
      params: [],
      note: b(
        "To najwygodniejszy sposób testowania pojedynczego wywołania API bez globalnego handlera. Pamiętaj, że błąd nie zatrzymuje wykonania.",
        "The most convenient way to test a single API call without a global handler. Remember the error does not stop execution."
      ),
      example: 'const error = await device.popErrorScope();'
    },
    {
      id: "uncaptured-error",
      cat: "debug",
      sig: 'device.addEventListener("uncapturederror", handler)',
      ret: "void",
      desc: b(
        "Zdarzenie dla błędów, których nie przechwycił żaden zakres. To ostatnia linia obrony przed cichym zniknięciem klatki.",
        "Event for errors not captured by any scope. It is the last line of defence against silently missing frames."
      ),
      params: [
        { name: "event.error", type: "GPUError", desc: b("Obiekt błędu z message i typem.", "Error object with message and type.") }
      ],
      note: b(
        "Podłącz handler raz po utworzeniu urządzenia i loguj błędy razem z etykietami zasobów — bez nich komunikat jest bezużyteczny.",
        "Attach the handler once after device creation and log errors with resource labels — without them the message is useless."
      ),
      example: 'device.addEventListener("uncapturederror", (e) => {\n  console.error("WebGPU error:", e.error.message);\n});'
    }
  ];
})();

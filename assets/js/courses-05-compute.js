/* LUMEN — kurs 05: Compute i dane / Compute and data */
(function () {
  const { b, p, h, lead, list, tip, warn, note, code, exercise, l, c } = window.WD;

  c({
    id: "compute",
    title: b("Compute i praca z danymi", "Compute and data work"),
    subtitle: b("Shader compute, grupy robocze, pamięć współdzielona i odczyt wyników na CPU.", "Compute shaders, workgroups, shared memory and reading results back on the CPU."),
    level: "advanced",
    hours: 3,
    palette: ["#6366f1", "#22d3ee"],
    motif: "compute",
    icon: "grid",
    description: b(
      "GPU to nie tylko trójkąty. Kurs pokazuje, jak uruchomić obliczenia równoległe, policzyć redukcję i bezpiecznie przesłać wynik z powrotem do JavaScriptu — z poszanowaniem opóźnień i wyrównań.",
      "The GPU is not only triangles. This course shows how to run parallel computations, compute a reduction and safely return results to JavaScript — respecting latency and alignment."
    ),
    outcomes: [
      b("Piszesz pipeline compute i dobierasz rozmiar grup roboczych.", "You write compute pipelines and size workgroups."),
      b("Używasz storage buffers, atomics i pamięci współdzielonej.", "You use storage buffers, atomics and shared memory."),
      b("Odczytujesz dane z GPU bez blokowania klatki.", "You read data from the GPU without blocking the frame.")
    ],
    modules: [
      {
        title: b("Równoległość", "Parallelism"),
        lessons: [
          l("c5-01", b("Compute pipeline i grupy robocze", "Compute pipelines and workgroups"), 55, 75,
            b("Dispatch, workgroup_size i arytmetyka indeksów, która nie wychodzi za zakres.", "Dispatch, workgroup_size and index arithmetic that stays in bounds."), [
              lead(b(
                "Compute shader nie rysuje. Uruchamia się dla siatki wywołań i zapisuje wynik do buforów lub tekstur. To najczystsza forma pracy z GPU: bez rasteryzacji i bez stanu graficznego.",
                "A compute shader does not draw. It runs for a grid of invocations and writes results into buffers or textures. It is the cleanest form of GPU work: no rasterisation and no graphics state."
              )),
              p(b(
                "Liczbę wywołań określasz przez <code>dispatchWorkgroups(x, y, z)</code> oraz <code>@workgroup_size</code>. Jeśli shader ma <code>@workgroup_size(8, 8)</code> i wywołasz <code>dispatchWorkgroups(16, 16)</code>, powstanie 128×128 wywołań. Granice są twarde: maksymalna liczba wywołań w grupie to zwykle 256, a wymiary dispatchu zwykle 65 535.",
                "The invocation count is set by <code>dispatchWorkgroups(x, y, z)</code> and <code>@workgroup_size</code>. If the shader uses <code>@workgroup_size(8, 8)</code> and you call <code>dispatchWorkgroups(16, 16)</code>, you get 128×128 invocations. Limits are hard: the maximum invocations per group is usually 256 and dispatch dimensions usually 65,535."
              )),
              code("WGSL", b("shader z granicami", "a shader with bounds"), `@group(0) @binding(0) var<storage, read> input: array<f32>;
@group(0) @binding(1) var<storage, read_write> output: array<f32>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= arrayLength(&input)) { return; }
  output[i] = sqrt(input[i]);
}`),
              code("JavaScript", b("dispatch z zaokrągleniem", "rounded dispatch"), `const pipeline = device.createComputePipeline({
  layout: "auto",
  compute: { module, entryPoint: "main" }
});

const bindGroup = device.createBindGroup({
  layout: pipeline.getBindGroupLayout(0),
  entries: [
    { binding: 0, resource: { buffer: inputBuffer } },
    { binding: 1, resource: { buffer: outputBuffer } }
  ]
});

const encoder = device.createCommandEncoder();
const pass = encoder.beginComputePass();
pass.setPipeline(pipeline);
pass.setBindGroup(0, bindGroup);
pass.dispatchWorkgroups(Math.ceil(count / 64));
pass.end();
device.queue.submit([encoder.finish()]);`),
              h(b("Dobór rozmiaru grupy", "Choosing group size")),
              p(b(
                "Grupa 64 lub 256 w jednym wymiarze to bezpieczny start. Dla obrazów używaj 8×8, bo lepiej wykorzystuje pamięć cache i mapuje się na kafelki. Zbyt mała grupa zwiększa narzut, zbyt duża ogranicza elastyczność i może przekroczyć limit urządzenia. Sprawdź <code>device.limits.maxComputeInvocationsPerWorkgroup</code>.",
                "A group of 64 or 256 in one dimension is a safe start. For images use 8×8 because it uses cache better and maps to tiles. Too small a group adds overhead; too large limits flexibility and may exceed the device limit. Check <code>device.limits.maxComputeInvocationsPerWorkgroup</code>."
              )),
              note(b("arrayLength", "arrayLength"), b(
                "<code>arrayLength(&amp;buffer)</code> zwraca liczbę elementów dla bufora runtime-sized. To wygodniejsze niż przekazywanie rozmiaru w uniformie i mniej podatne na rozjazd.",
                "<code>arrayLength(&amp;buffer)</code> returns the element count for a runtime-sized buffer. It is more convenient than passing a size in a uniform and less prone to drift."
              )),
              warn(b(
                "Brak sprawdzenia indeksu to najczęstszy błąd compute. Nadmiarowe wywołania nie są automatycznie wycinane — zapiszą śmieci poza zakresem albo zostaną odrzucone przez walidację.",
                "A missing index check is the most common compute bug. Excess invocations are not culled automatically — they write garbage out of bounds or get rejected by validation."
              )),
              exercise(b("Mnożenie macierzy", "Matrix multiplication"), b(
                "Napisz compute shader, który mnoży dwie macierze 64×64 zapisane w storage buffers. Użyj grupy 8×8 i sprawdź wynik na CPU dla małego przypadku.",
                "Write a compute shader multiplying two 64×64 matrices stored in storage buffers. Use an 8×8 group and verify the result on the CPU for a small case."
              ),
                b("Indeksy nie wychodzą za zakres", "Indices stay in bounds"),
                b("Wynik zgadza się z CPU", "The result matches the CPU"),
                b("Dispatch obejmuje całą macierz", "Dispatch covers the whole matrix"))
            ]),

          l("c5-02", b("Storage buffers, atomics i bariery", "Storage buffers, atomics and barriers"), 60, 80,
            b("Zapis z wielu wątków bez wyścigów: atomicAdd i workgroupBarrier.", "Writing from many threads without races: atomicAdd and workgroupBarrier."), [
              lead(b(
                "W compute tysiące wywołań pracują równocześnie. Jeśli dwa zapiszą do tej samej komórki, wynik zależy od kolejności — a kolejności nie kontrolujesz. Atomics i bariery to narzędzia, które przywracają porządek.",
                "In compute thousands of invocations run concurrently. If two write the same cell, the result depends on order — and you do not control order. Atomics and barriers restore order."
              )),
              p(b(
                "<code>var&lt;storage, read_write&gt;</code> pozwala pisać do bufora. <code>atomicAdd(&amp;counter, 1)</code> wykonuje niepodzielny odczyt i zapis. Bariera <code>workgroupBarrier()</code> synchronizuje wywołania w obrębie jednej grupy, a <code>storageBarrier()</code> porządkuje dostęp do pamięci storage. Bariera nie synchronizuje różnych grup roboczych — do tego potrzebny jest osobny dispatch.",
                "<code>var&lt;storage, read_write&gt;</code> allows writing to a buffer. <code>atomicAdd(&amp;counter, 1)</code> performs an indivisible read-modify-write. <code>workgroupBarrier()</code> synchronises invocations within one group, and <code>storageBarrier()</code> orders storage accesses. A barrier does not synchronise different workgroups — that needs a separate dispatch."
              )),
              code("WGSL", b("licznik z atomikiem", "an atomic counter"), `struct Counters {
  visible: atomic<u32>,
  total: atomic<u32>,
};

@group(0) @binding(0) var<storage, read_write> counters: Counters;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  atomicAdd(&counters.total, 1u);
  if (isVisible(gid.x)) {
    atomicAdd(&counters.visible, 1u);
  }
}`),
              h(b("Kiedy atomik jest zły", "When atomics are bad")),
              p(b(
                "Atomik na jednej zmiennej tworzy wąskie gardło: wszystkie wątki ustawiają się w kolejce. Jeśli tylko liczysz wystąpienia, policz je lokalnie w grupie, a potem wykonaj jeden atomicAdd na grupę. To klasyczny wzór redukcji i potrafi przyspieszyć shader o rząd wielkości.",
                "An atomic on one variable is a bottleneck: all threads queue up. If you only count occurrences, count locally within the group and then do one atomicAdd per group. That is the classic reduction pattern and can speed a shader up by an order of magnitude."
              )),
              code("WGSL", b("lokalny licznik", "a local counter"), `var<workgroup> localCount: atomic<u32>;

@compute @workgroup_size(64)
fn main(@builtin(local_invocation_index) lid: u32) {
  if (lid == 0u) { atomicStore(&localCount, 0u); }
  workgroupBarrier();

  if (isVisible(lid)) { atomicAdd(&localCount, 1u); }
  workgroupBarrier();

  if (lid == 0u) {
    atomicAdd(&counters.visible, atomicLoad(&localCount));
  }
}`),
              note(b("Bariera a pamięć", "Barrier and memory"), b(
                "<code>workgroupBarrier()</code> synchronizuje wykonanie, ale dostęp do storage wymaga dodatkowo <code>storageBarrier()</code>. W praktyce często używa się obu, jeśli dane przechodzą między pamięcią współdzieloną a storage.",
                "<code>workgroupBarrier()</code> synchronises execution, but storage access additionally needs <code>storageBarrier()</code>. In practice both are often used when data moves between shared memory and storage."
              )),
              warn(b(
                "Bariera w rozgałęzieniu, które nie jest wykonywane przez całą grupę, prowadzi do zakleszczenia. Wywołuj ją bezwarunkowo, poza instrukcjami if.",
                "A barrier inside a branch not taken by the whole group deadlocks. Call it unconditionally, outside if statements."
              )),
              exercise(b("Histogram", "Histogram"), b(
                "Policz histogram 256 wartości w buforze 1 MB. Najpierw wersja z atomikiem globalnym, potem z lokalnym licznikiem na grupę. Porównaj czasy.",
                "Compute a 256-bin histogram over a 1 MB buffer. First with a global atomic, then with a local per-group counter. Compare timings."
              ),
                b("Suma histogramu równa się liczbie elementów", "The histogram sum equals the element count"),
                b("Oba warianty dają ten sam wynik", "Both variants produce the same result"),
                b("Wersja lokalna jest szybsza", "The local version is faster"))
            ])
        ]
      },
      {
        title: b("Dane i wynik", "Data and results"),
        lessons: [
          l("c5-03", b("Redukcja i pamięć współdzielona", "Reduction and shared memory"), 65, 85,
            b("Suma, minimum i prefiks bez wyścigów — od pojedynczej grupy do wielu.", "Sum, minimum and prefix without races — from one group to many."), [
              lead(b(
                "Redukcja to sprowadzenie tysięcy wartości do jednej. Najpierw każdy wątek liczy swoją część, potem grupa łączy wyniki w pamięci współdzielonej, a na końcu jedna wartość trafia do bufora.",
                "Reduction collapses thousands of values into one. First each thread computes its part, then the group combines results in shared memory, and finally one value reaches the buffer."
              )),
              p(b(
                "Pamięć <code>var&lt;workgroup&gt;</code> jest współdzielona przez całą grupę i znacznie szybsza niż storage. Redukcja drzewiasta zmniejsza liczbę aktywnych wątków o połowę na każdym kroku: 256 → 128 → 64 → … → 1. Każdy krok wymaga bariery, inaczej część wątków odczyta nieaktualne dane.",
                "<code>var&lt;workgroup&gt;</code> memory is shared by the whole group and much faster than storage. Tree reduction halves active threads each step: 256 → 128 → 64 → … → 1. Each step needs a barrier or some threads read stale data."
              )),
              code("WGSL", b("redukcja drzewiasta", "tree reduction"), `var<workgroup> tile: array<f32, 256>;

@compute @workgroup_size(256)
fn main(
  @builtin(local_invocation_index) lid: u32,
  @builtin(workgroup_id) wid: vec3u
) {
  var sum = 0.0;
  var i = wid.x * 256u + lid;
  while (i < arrayLength(&input)) {
    sum += input[i];
    i += 256u * numWorkgroups.x;
  }
  tile[lid] = sum;
  workgroupBarrier();

  var stride = 128u;
  while (stride > 0u) {
    if (lid < stride) { tile[lid] += tile[lid + stride]; }
    workgroupBarrier();
    stride >>= 1u;
  }

  if (lid == 0u) {
    partial[wid.x] = tile[0];
  }
}`),
              h(b("Dwa etapy", "Two stages")),
              p(b(
                "Powyższy shader zapisuje częściowe sumy — po jednej na grupę. Drugi dispatch redukuje te części do jednej liczby. To wzór skalowalny: pierwszy etap można uruchomić na milionach elementów, drugi na kilkuset grupach. Nie próbuj robić całej redukcji w jednej grupie, bo limit 256 wywołań szybko stanie się wąskim gardłem.",
                "The shader above writes partial sums — one per group. A second dispatch reduces them to a single number. The pattern scales: the first stage handles millions of elements, the second a few hundred groups. Do not try a whole reduction in one group; the 256-invocation limit becomes a bottleneck quickly."
              )),
              note(b("Bank conflicts", "Bank conflicts"), b(
                "Pamięć współdzielona jest podzielona na banki. Gdy wiele wątków czyta z tego samego banku, dostęp jest serializowany. Redukcja drzewiasta z krokiem potęgi dwójki jest pod tym względem bezpieczna.",
                "Shared memory is divided into banks. When many threads read the same bank, access is serialised. Tree reduction with power-of-two strides is safe in that respect."
              )),
              tip(b("Prefiks sum", "Prefix sum"), b(
                "Licznik skumulowany (scan) buduje się podobnie, ale z dwoma przebiegami: redukcja w górę i dystrybucja w dół. Używaj go do kompakcji list i strumieniowania geometrii.",
                "A prefix sum (scan) is built similarly but in two sweeps: reduce up, distribute down. Use it for list compaction and geometry streaming."
              )),
              exercise(b("Suma 1 miliona", "Sum one million"), b(
                "Policz sumę miliona floatów dwuetapową redukcją. Porównaj z sumą na CPU i sprawdź, czy wynik mieści się w tolerancji błędów zmiennoprzecinkowych.",
                "Sum one million floats with a two-stage reduction. Compare with a CPU sum and check the result is within floating-point tolerance."
              ),
                b("Wynik jest zbliżony do CPU", "The result is close to the CPU"),
                b("Każdy etap ma własny pipeline lub wariant", "Each stage has its own pipeline or variant"),
                b("Liczba grup mieści się w limitach", "The workgroup count stays within limits"))
            ]),

          l("c5-04", b("Odczyt z GPU: mapAsync i staging", "GPU readback: mapAsync and staging"), 60, 80,
            b("Jak nie zatrzymać klatki, czekając na wynik obliczeń.", "How not to stall the frame while waiting for compute results."), [
              lead(b(
                "GPU liczy asynchronicznie. Odczyt wyniku to osobna operacja: skopiuj dane do bufora z MAP_READ, poczekaj na zakończenie pracy i dopiero wtedy mapuj. Zrobienie tego w środku klatki kosztuje płynność.",
                "The GPU computes asynchronously. Reading a result is a separate operation: copy data into a MAP_READ buffer, wait for completion, then map. Doing it mid-frame costs smoothness."
              )),
              p(b(
                "Bufor odczytu musi mieć <code>MAP_READ | COPY_DST</code>. Po <code>copyBufferToBuffer</code> i <code>submit</code> wywołujesz <code>mapAsync(GPUMapMode.READ)</code>. Obietnica rozwiązuje się, gdy dane są gotowe. Wzorzec produkcyjny to podwójne lub potrójne buforowanie: wynik z klatki N odczytujesz w klatce N+2, a bieżąca klatka nie czeka.",
                "The read buffer needs <code>MAP_READ | COPY_DST</code>. After <code>copyBufferToBuffer</code> and <code>submit</code> you call <code>mapAsync(GPUMapMode.READ)</code>. The promise resolves when data is ready. The production pattern is double or triple buffering: read frame N's result during frame N+2, so the current frame never waits."
              )),
              code("JavaScript", b("bezpieczny odczyt", "safe readback"), `const readBuffer = device.createBuffer({
  size: resultByteSize,
  usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
});

async function readResult() {
  const encoder = device.createCommandEncoder();
  encoder.copyBufferToBuffer(resultBuffer, 0, readBuffer, 0, resultByteSize);
  device.queue.submit([encoder.finish()]);

  await readBuffer.mapAsync(GPUMapMode.READ);
  const data = new Float32Array(readBuffer.getMappedRange().slice(0));
  readBuffer.unmap();
  return data;
}`),
              h(b("Opóźnienie i kolejność", "Latency and ordering")),
              p(b(
                "Odczyt z GPU ma opóźnienie rzędu kilku klatek. Nie projektuj interakcji, która wymaga wyniku natychmiast — zamiast tego użyj ostatniego znanego wyniku. Jeśli potrzebujesz czytać co klatkę, rozważ, czy obliczenia nie da się przenieść na CPU albo czy wynik nie może zostać na GPU.",
                "GPU readback has latency of several frames. Do not design interactions requiring an immediate result — use the last known one instead. If you need per-frame reads, consider whether the computation belongs on the CPU or whether the result can stay on the GPU."
              )),
              list(
                b("<strong>Nie mapuj</strong> bufora, który jest używany przez komendy w kolejce.", "<strong>Do not map</strong> a buffer used by commands still in the queue."),
                b("<strong>Kopiuj do osobnego bufora</strong> — nie mieszaj roli źródła i celu.", "<strong>Copy into a dedicated buffer</strong> — do not mix source and destination roles."),
                b("<strong>Unmap natychmiast</strong> po skopiowaniu danych do JS.", "<strong>Unmap immediately</strong> after copying data into JS."),
                b("<strong>Nie używaj</strong> <code>onSubmittedWorkDone</code> co klatkę; wystarczy mapAsync.", "<strong>Do not use</strong> <code>onSubmittedWorkDone</code> every frame; mapAsync is enough.")
              ),
              note(b("Staging upload", "Staging upload"), b(
                "Ten sam mechanizm działa w drugą stronę: bufor MAP_WRITE wypełniany w JS i kopiowany do bufora GPU. Przy dużych, częstych aktualizacjach jest szybszy niż <code>writeBuffer</code>, bo unika wewnętrznej alokacji.",
                "The same mechanism works in reverse: a MAP_WRITE buffer filled in JS and copied to a GPU buffer. For large frequent updates it is faster than <code>writeBuffer</code> because it avoids internal allocation."
              )),
              exercise(b("Odczyt w tle", "Background readback"), b(
                "Uruchom compute, który co klatkę liczy jedną liczbę. Odczytuj ją z opóźnieniem dwóch klatek i pokazuj w DOM. Sprawdź, że fps nie spada.",
                "Run a compute job that produces one number per frame. Read it with a two-frame delay and display it in the DOM. Verify fps does not drop."
              ),
                b("Klatka nie czeka na mapAsync", "The frame does not wait for mapAsync"),
                b("Wynik pojawia się z opóźnieniem", "The result appears with latency"),
                b("Bufor jest unmapped po odczycie", "The buffer is unmapped after reading"))
            ])
        ]
      }
    ],
    project: {
      title: b("Projekt kursu: symulacja cząstek", "Course project: a particle simulation"),
      text: b(
        "Zbuduj symulację 100 000 cząstek w compute shaderze: pozycja, prędkość i życie w storage bufferach. Cząstki przyciąga pole gravitacyjne, a wynik rysujesz jako punkty. Dodaj redukcję liczącą średnią prędkość i odczyt jej na CPU co 30 klatek.",
        "Build a 100,000-particle simulation in a compute shader: position, velocity and life in storage buffers. A gravitational field attracts particles and you draw the result as points. Add a reduction computing average speed and read it on the CPU every 30 frames."
      ),
      checklist: [
        b("Symulacja jest stabilna przez wiele klatek", "The simulation stays stable over many frames"),
        b("Rysowanie nie tworzy buforów co klatkę", "Drawing does not allocate buffers per frame"),
        b("Redukcja daje sensowne wartości", "The reduction gives sensible values"),
        b("Odczyt nie blokuje pętli", "Readback does not block the loop")
      ]
    }
  });
})();

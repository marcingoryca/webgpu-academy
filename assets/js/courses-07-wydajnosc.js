/* LUMEN — kurs 07: Wydajność i skala / Performance and scale */
(function () {
  const { b, p, h, lead, list, tip, warn, note, code, exercise, l, c } = window.WD;

  c({
    id: "wydajnosc",
    title: b("Wydajność i skala", "Performance and scale"),
    subtitle: b("Pomiar czasu GPU, budżet draw calli, culling na GPU i gospodarka pamięcią.", "GPU timing, draw call budget, GPU culling and memory management."),
    level: "advanced",
    hours: 3,
    palette: ["#14b8a6", "#6366f1"],
    motif: "gauge",
    icon: "zap",
    description: b(
      "Optymalizacja bez pomiaru jest zgadywaniem. Kurs daje narzędzia: timestamp queries, metodologię porównań, sortowanie batchy, culling w compute i planowanie pamięci tak, by nie zabić przeglądarki.",
      "Optimisation without measurement is guessing. This course gives you tools: timestamp queries, a comparison methodology, batch sorting, compute culling and memory planning that does not kill the browser."
    ),
    outcomes: [
      b("Mierzysz czas GPU i odróżniasz koszt CPU od kosztu GPU.", "You measure GPU time and separate CPU cost from GPU cost."),
      b("Porządkujesz rysowanie według materiału, pipeline'u i kolejności.", "You order drawing by material, pipeline and order."),
      b("Budujesz culling na GPU i planujesz budżet pamięci.", "You build GPU culling and plan a memory budget.")
    ],
    modules: [
      {
        title: b("Pomiar i porządek", "Measurement and order"),
        lessons: [
          l("p7-01", b("Timestamp queries i metodologia pomiaru", "Timestamp queries and measurement methodology"), 55, 75,
            b("Ile naprawdę trwa klatka i dlaczego jeden pomiar kłamie.", "How long a frame really takes and why one sample lies."), [
              lead(b(
                "Czas klatki mierzony w JavaScript obejmuje CPU, kolejkowanie i czekanie na vsync. Timestamp queries mierzą pracę GPU — to jedyny sposób, by wiedzieć, czy wąskim gardłem jest shader, czy kod po stronie procesora.",
                "Frame time measured in JavaScript includes CPU, queueing and vsync waiting. Timestamp queries measure GPU work — the only way to know whether the bottleneck is a shader or CPU code."
              )),
              p(b(
                "Funkcja <code>timestamp-query</code> nie jest dostępna wszędzie — sprawdź <code>adapter.features.has(\"timestamp-query\")</code> przed żądaniem urządzenia. Zestaw zapytań tworzysz z <code>type: \"timestamp\"</code> i liczbą miejsc. W passie renderowania wygodniej użyć <code>timestampWrites</code> w deskryptorze: wskażesz indeks początku i końca, a GPU zapisze znaczniki bez dodatkowych komend.",
                "The <code>timestamp-query</code> feature is not universally available — check <code>adapter.features.has(\"timestamp-query\")</code> before requesting the device. Create the query set with <code>type: \"timestamp\"</code> and a slot count. In a render pass, <code>timestampWrites</code> in the descriptor is more convenient: specify start and end indices and the GPU writes the stamps without extra commands."
              )),
              code("JavaScript", b("pomiar passu", "measuring a pass"), `const querySet = device.createQuerySet({ type: "timestamp", count: 2 });
const resolveBuffer = device.createBuffer({
  size: 16,
  usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC
});
const readBuffer = device.createBuffer({
  size: 16,
  usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
});

const pass = encoder.beginRenderPass({
  colorAttachments: [ /* ... */ ],
  timestampWrites: {
    querySet,
    beginningOfPassWriteIndex: 0,
    endOfPassWriteIndex: 1
  }
});
pass.end();

encoder.resolveQuerySet(querySet, 0, 2, resolveBuffer, 0);
encoder.copyBufferToBuffer(resolveBuffer, 0, readBuffer, 0, 16);
device.queue.submit([encoder.finish()]);`),
              h(b("Jak czytać wynik", "How to read the result")),
              p(b(
                "Wynik to dwie liczby <code>u64</code> w nanosekundach. Różnica daje czas GPU passu, ale pojedynczy pomiar bywa zaszumiony przez częstotliwość taktowania i podział czasu. Zbierz kilkadziesiąt klatek, odrzuć skrajne i porównuj medianę. Mierz też pustą klatkę, by poznać narzut samego pomiaru.",
                "The result is two <code>u64</code> values in nanoseconds. Their difference gives the pass GPU time, but a single sample is noisy due to clock frequency and time slicing. Collect dozens of frames, discard extremes and compare the median. Also measure an empty frame to learn the measurement overhead."
              )),
              code("JavaScript", b("odczyt znaczników", "reading timestamps"), `await readBuffer.mapAsync(GPUMapMode.READ);
const stamps = new BigUint64Array(readBuffer.getMappedRange());
const gpuMs = Number(stamps[1] - stamps[0]) / 1e6;
readBuffer.unmap();
console.log("GPU pass:", gpuMs.toFixed(2), "ms");`),
              note(b("Kwantyzacja", "Quantisation"), b(
                "Sterowniki mogą zaokrąglać znaczniki do konkretnego ziarna, np. 100 ns. Nie wnioskuj z różnicy 0.02 ms o czymkolwiek — to poniżej rozdzielczości pomiaru.",
                "Drivers may round timestamps to a granularity such as 100 ns. Do not draw conclusions from a 0.02 ms difference — it is below measurement resolution."
              )),
              tip(b("Mierz jedną rzecz", "Measure one thing"), b(
                "Zmieniaj jeden parametr naraz. Porównanie „przed i po” z pięcioma równoczesnymi zmianami nie mówi, co dało efekt. Zapisuj wersję, ustawienia i medianę.",
                "Change one parameter at a time. A before/after comparison with five simultaneous changes does not tell you what worked. Record version, settings and median."
              )),
              warn(b(
                "Nie zostawiaj zapytań włączonych w produkcji bez potrzeby. Każdy znacznik to koszt i miejsce w buforze; w niektórych przeglądarkach funkcja jest ograniczona polityką prywatności.",
                "Do not leave queries enabled in production without need. Each timestamp costs and takes buffer space; in some browsers the feature is restricted by privacy policy."
              )),
              exercise(b("Profil trzech passów", "Profile three passes"), b(
                "Zmierż cień, scenę i postprocessing osobno. Znajdź najdroższy pass i sprawdź, czy jego koszt skaluje się z rozdzielczością, liczbą instancji czy złożonością shadera.",
                "Measure shadow, scene and postprocessing separately. Find the most expensive pass and check whether its cost scales with resolution, instance count or shader complexity."
              ),
                b("Trzy niezależne pomiary", "Three independent measurements"),
                b("Mediana z co najmniej 30 klatek", "Median from at least 30 frames"),
                b("Wniosek oparty na danych", "A conclusion based on data"))
            ]),

          l("p7-02", b("Budżet draw calli i sortowanie", "Draw call budget and sorting"), 60, 80,
            b("Mniej przełączeń, mniej alokacji, więcej klatek.", "Fewer switches, fewer allocations, more frames."), [
              lead(b(
                "Draw call to nie tylko wywołanie — to przełączenie pipeline'u, bind groupów i buforów. Im mniej zmian stanu, tym lepiej GPU wykorzystuje pracę. Sortowanie to najtańsza optymalizacja, jaką możesz zrobić.",
                "A draw call is not just a call — it is a pipeline, bind group and buffer switch. The fewer state changes, the better the GPU uses its work. Sorting is the cheapest optimisation you can make."
              )),
              p(b(
                "Nieprzezroczyste obiekty sortuj od przodu do tyłu, żeby wczesny test głębi odrzucał jak najwięcej fragmentów. Przezroczyste — od tyłu do przodu, bo blending nie jest przemienny. W obrębie grupy sortuj po pipeline, materiale i buforze. Klucz sortowania można upakować w jednej liczbie całkowitej: pipeline | materiał | odległość.",
                "Sort opaque objects front to back so early depth testing rejects as many fragments as possible. Sort transparent objects back to front because blending is not commutative. Within a group sort by pipeline, material and buffer. The sort key can be packed into one integer: pipeline | material | distance."
              )),
              list(
                b("<strong>Grupuj instancje</strong> tego samego materiału w jeden draw.", "<strong>Group instances</strong> of the same material into one draw."),
                b("<strong>Łącz siatki</strong> o wspólnym materiale w jeden bufor i rysuj zakresami.", "<strong>Merge meshes</strong> sharing a material into one buffer and draw ranges."),
                b("<strong>Używaj tablic tekstur</strong> zamiast osobnych bindingów dla każdego materiału.", "<strong>Use texture arrays</strong> instead of separate bindings per material."),
                b("<strong>Buduj bind groupy raz</strong> i cache'uj je przy zasobach, nie przy klatce.", "<strong>Build bind groups once</strong> and cache them with resources, not per frame."),
                b("<strong>Nie alokuj</strong> tablic i obiektów w pętli renderowania — używaj puli.", "<strong>Do not allocate</strong> arrays and objects in the render loop — use pools.")
              ),
              code("JavaScript", b("klucz sortowania", "a sort key"), `// 16 bits pipeline, 8 bits material, 8 bits order
function sortKey(pipelineId, materialId, depth) {
  const z = Math.min(255, Math.floor(depth * 255));
  return (pipelineId << 16) | (materialId << 8) | z;
}

items.sort((a, b) => a.key - b.key);`),
              note(b("Koszt CPU", "CPU cost"), b(
                "Przy 20 000 obiektów sortowanie co klatkę może kosztować więcej niż rysowanie. Sortuj tylko to, co się zmieniło, albo używaj wstępnie posortowanych list i kompakcji na GPU.",
                "With 20,000 objects, sorting every frame can cost more than drawing. Sort only what changed, or use pre-sorted lists with GPU compaction."
              )),
              tip(b("Mierz liczbę wywołań", "Count the calls"), b(
                "Dodaj licznik draw calli i przełączeń pipeline'u do panelu debugowania. Liczba 2 000 draw calli na klatkę w WebGPU to sygnał, że warto batchować.",
                "Add a draw call and pipeline switch counter to your debug panel. Two thousand draw calls per frame in WebGPU is a signal to batch."
              )),
              exercise(b("Sortowanie w praktyce", "Sorting in practice"), b(
                "Zbuduj scenę z 1 000 obiektów i dwoma materiałami. Zmierz klatkę bez sortowania, z sortowaniem po materiale i z instancjonowaniem. Zapisz wyniki w tabeli.",
                "Build a scene with 1,000 objects and two materials. Measure the frame without sorting, with material sorting and with instancing. Record results in a table."
              ),
                b("Liczba draw calli spada", "The draw call count drops"),
                b("Kolejność przezroczystości jest poprawna", "Transparency order is correct"),
                b("Wyniki są porównane", "Results are compared"))
            ])
        ]
      },
      {
        title: b("Skala", "Scale"),
        lessons: [
          l("p7-03", b("Culling i renderowanie sterowane przez GPU", "Culling and GPU-driven rendering"), 70, 95,
            b("Frustum, kompakcja i indirect draw bez udziału CPU w pętli.", "Frustum, compaction and indirect draws without CPU in the loop."), [
              lead(b(
                "Skalowanie nie polega na szybszym rysowaniu wszystkiego, lecz na rysowaniu mniej. Jeśli GPU sam odrzuci niewidoczne obiekty, CPU nie musi o nich wiedzieć.",
                "Scaling is not about drawing everything faster but drawing less. If the GPU rejects invisible objects itself, the CPU need not know about them."
              )),
              p(b(
                "Plan frustum wyznaczasz z macierzy view-projection: sześć płaszczyzn, każda w postaci <code>vec4f</code>. Dla każdej instancji liczysz odległość środka sfery od płaszczyzn. Jeśli obiekt jest poza choć jedną, odpada. Wynik zapisujesz do listy widocznych przez atomowy licznik, a liczbę instancji — do bufora argumentów indirect.",
                "Frustum planes come from the view-projection matrix: six planes, each as <code>vec4f</code>. For each instance compute the sphere centre distance to the planes. If it is outside any plane, reject it. Append visible indices to a list via an atomic counter and write the instance count into an indirect argument buffer."
              )),
              code("WGSL", b("test sfery", "sphere test"), `fn sphereVisible(center: vec3f, radius: f32) -> bool {
  for (var i = 0u; i < 6u; i++) {
    let plane = frustum[i];
    if (dot(plane.xyz, center) + plane.w < -radius) {
      return false;
    }
  }
  return true;
}

@compute @workgroup_size(64)
fn cull(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= instanceCount) { return; }

  let inst = instances[i];
  if (!sphereVisible(inst.center, inst.radius)) { return; }

  let slot = atomicAdd(&visibleCount, 1u);
  visible[slot] = i;
}

// second dispatch, one group — only now is the count known
@compute @workgroup_size(1)
fn finalize() {
  indirectArgs[1] = atomicLoad(&visibleCount);
}`),
              list(
                b("<strong>Indirect</strong> eliminuje powrót do CPU, ale WebGPU nie ma multi-draw. Rysuj osobny indirect na siatkę albo połącz siatki w jeden bufor.", "<strong>Indirect</strong> avoids a CPU round trip, but WebGPU has no multi-draw. Issue a separate indirect per mesh or merge meshes into one buffer."),
                b("<strong>Kompakcja</strong> listy wymaga atomika na licznik — to jedyne miejsce, gdzie atomik jest potrzebny.", "<strong>Compaction</strong> needs an atomic on the counter — the only place an atomic is required."),
                b("<strong>Dwuetapowość</strong>: najpierw policz widoczne, potem wypełnij argumenty. Nie polegaj na kolejności grup.", "<strong>Two stages</strong>: count visible first, then fill arguments. Do not rely on workgroup order."),
                b("<strong>Bounding volume</strong> dobierz do kształtu; sfera jest tania, AABB dokładniejszy.", "<strong>Bounding volume</strong> should match the shape; a sphere is cheap, an AABB more accurate.")
              ),
              note(b("Bariera między dispatchami", "Barrier between dispatches"), b(
                "Jeśli drugi dispatch czyta wynik pierwszego, muszą to być osobne passy lub dispatchy. Bariera w obrębie grupy nie gwarantuje widoczności dla innych grup.",
                "If a second dispatch reads the first's output, they must be separate passes or dispatches. A workgroup barrier does not guarantee visibility to other groups."
              )),
              tip(b("Zacznij od CPU", "Start with CPU"), b(
                "Culling na CPU wystarcza do kilku tysięcy obiektów. Przenieś go na GPU, gdy pomiar pokaże, że CPU spędza czas na iterowaniu, a nie na wysyłaniu komend.",
                "CPU culling is enough for a few thousand objects. Move it to the GPU when measurement shows the CPU spends time iterating rather than submitting commands."
              )),
              warn(b(
                "Błąd w macierzy frustum objawia się tym, że obiekty znikają przy pewnych kątach kamery. Przetestuj na skrajnych pozycjach i porównaj z cullingiem CPU.",
                "A frustum matrix bug shows as objects vanishing at certain camera angles. Test extreme positions and compare with CPU culling."
              )),
              exercise(b("Frustum na GPU", "GPU frustum"), b(
                "Zaimplementuj culling sfer dla 50 000 instancji, zapisuj listę widocznych i rysuj ją przez indirect. Porównaj liczbę rysowanych instancji z wersją bez cullingu.",
                "Implement sphere culling for 50,000 instances, write a visible list and draw it via indirect. Compare drawn instance count with the unculled version."
              ),
                b("Liczba widocznych zmienia się z kamerą", "The visible count changes with the camera"),
                b("Indirect czyta poprawną liczbę", "Indirect reads the correct count"),
                b("Brak migotania obiektów na krawędzi", "No popping at the screen edge"))
            ]),

          l("p7-04", b("Pamięć, streaming i limity", "Memory, streaming and limits"), 60, 75,
            b("Ile waży tekstura, kiedy wysyłać dane i jak nie przekroczyć limitu urządzenia.", "How much a texture weighs, when to upload and how not to exceed device limits."), [
              lead(b(
                "Pamięć GPU w przeglądarce jest wspólna z innymi kartami i nie masz nad nią pełnej kontroli. Planuj budżet zanim zabraknie miejsca, bo błąd alokacji nie zawsze jest czytelny.",
                "GPU memory in a browser is shared with other tabs and you do not fully control it. Plan a budget before you run out, because allocation failure is not always legible."
              )),
              p(b(
                "Tekstura RGBA8 o wymiarach 2048×2048 to 16 MB na poziom 0, a pełny łańcuch mipmap to około 21 MB. Cztery takie tekstury zjadają 84 MB. Kompresja (BC, ETC2) zmniejsza to czterokrotnie, ale wymaga funkcji urządzenia i osobnych plików. Zanim dodasz kolejną mapę 4K, policz, ile masz.",
                "A 2048×2048 RGBA8 texture is 16 MB for level 0, and a full mip chain about 21 MB. Four such textures eat 84 MB. Compression (BC, ETC2) cuts that fourfold but needs a device feature and separate files. Before adding another 4K map, count what you have."
              )),
              code("JavaScript", b("budżet pamięci", "memory budget"), `function textureBytes(width, height, bytesPerTexel, mips) {
  let total = 0;
  for (let i = 0; i < mips; i++) {
    total += Math.max(1, width >> i) * Math.max(1, height >> i) * bytesPerTexel;
  }
  return total;
}

// 2048×2048 RGBA8 with the full mip chain
const bytes = textureBytes(2048, 2048, 4, 12); // ~22.4 MB`),
              h(b("Streaming", "Streaming")),
              p(b(
                "Dane wysyłaj partiami, nie wszystko na starcie. Tekstury ładuj według widoczności i priorytetu, a buforuj ograniczoną liczbę „gorących” zasobów. Wysyłanie dużych tekstur w jednej klatce powoduje zacięcie — rozłóż je na kilka klatek i pokaż placeholder.",
                "Upload in batches, not everything at startup. Load textures by visibility and priority, and cache a limited number of “hot” resources. Uploading large textures in one frame causes a hitch — spread them over several frames and show a placeholder."
              )),
              list(
                b("<strong>Limity</strong> czytaj z <code>device.limits</code>, nie zakładaj wartości. maxTextureDimension2D bywa 8192, ale nie musi.", "<strong>Read limits</strong> from <code>device.limits</code>; do not assume values. maxTextureDimension2D is often 8192 but not always."),
                b("<strong>Kompatybilność</strong> — tryb compatibility obniża limity i odrzuca część formatów; testuj na najsłabszym sprzęcie.", "<strong>Compatibility</strong> — compatibility mode lowers limits and rejects some formats; test on the weakest hardware."),
                b("<strong>Pule</strong> — buforuj tekstury i bufory o podobnym rozmiarze zamiast tworzyć nowe co scenę.", "<strong>Pools</strong> — cache textures and buffers of similar size instead of creating new ones per scene."),
                b("<strong>Zwalnianie</strong> — <code>destroy()</code> po usunięciu zasobu; GC nie zwolni pamięci GPU sam.", "<strong>Release</strong> — <code>destroy()</code> when a resource is gone; GC will not free GPU memory by itself.")
              ),
              note(b("Błąd alokacji", "Allocation failure"), b(
                "Przekroczenie limitu kończy się <code>GPUOutOfMemoryError</code> albo utratą urządzenia. Obsłuż to komunikatem i degradacją jakości, zamiast pozwolić aplikacji zgasnąć.",
                "Exceeding a limit ends in <code>GPUOutOfMemoryError</code> or device loss. Handle it with a message and quality degradation instead of letting the app die."
              )),
              tip(b("Mniejszy format", "Smaller format"), b(
                "Mapy normalnych i roughness często wystarczą w <code>rgba8unorm</code>, a maski w <code>r8unorm</code>. Zmniejszenie formatu jest darmowe, jeśli wygląda dobrze.",
                "Normal and roughness maps often suffice in <code>rgba8unorm</code>, masks in <code>r8unorm</code>. A smaller format is free if it looks right."
              )),
              exercise(b("Budżet sceny", "Scene budget"), b(
                "Policz pamięć swojej sceny: tekstury, bufory wierzchołków, uniformy, cele pośrednie. Znajdź największego konsumenta i zaproponuj dwa sposoby redukcji.",
                "Compute your scene's memory: textures, vertex buffers, uniforms, intermediate targets. Find the largest consumer and propose two ways to reduce it."
              ),
                b("Budżet obejmuje wszystkie zasoby", "The budget covers all resources"),
                b("Największy konsument jest zidentyfikowany", "The largest consumer is identified"),
                b("Redukcja nie psuje jakości w widoczny sposób", "Reduction does not visibly hurt quality"))
            ])
        ]
      }
    ],
    project: {
      title: b("Projekt kursu: scena 50 000 instancji", "Course project: a 50,000-instance scene"),
      text: b(
        "Zbuduj scenę z 50 000 instancji, cullingiem frustum w compute i indirect draw. Dodaj panel z liczbą widocznych instancji, czasem GPU i liczbą draw calli. Doprowadź do stabilnych 60 fps na przeciętnym laptopie.",
        "Build a scene with 50,000 instances, compute frustum culling and indirect drawing. Add a panel with visible instance count, GPU time and draw call count. Reach a stable 60 fps on an average laptop."
      ),
      checklist: [
        b("Culling działa przy każdej pozycji kamery", "Culling works at every camera position"),
        b("Panel pokazuje realne dane", "The panel shows real data"),
        b("Brak alokacji w pętli klatki", "No allocations in the frame loop"),
        b("Pamięć sceny mieści się w budżecie", "Scene memory fits the budget")
      ]
    }
  });
})();

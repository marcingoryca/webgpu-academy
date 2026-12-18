/* LUMEN — kurs 06: Światło, materiały i HDR / Light, materials and HDR */
(function () {
  const { b, p, h, lead, list, tip, warn, note, code, exercise, l, c } = window.WD;

  c({
    id: "swiatlo",
    title: b("Światło, materiały i HDR", "Light, materials and HDR"),
    subtitle: b("PBR w WGSL, tonemapping, cienie i środowisko — od równania do obrazu.", "PBR in WGSL, tonemapping, shadows and environment — from equation to image."),
    level: "advanced",
    hours: 3,
    palette: ["#f97316", "#eab308"],
    motif: "light",
    icon: "sun",
    description: b(
      "Fizyka światła w shaderze nie musi być czarną magią. Kurs wyprowadza model Cook-Torrona, pokazuje HDR i tonemapping bez wypranych kolorów oraz cienie z comparison samplerem i środowisko z mipmap.",
      "Light physics in a shader need not be black magic. This course derives the Cook-Torrance model, shows HDR and tonemapping without washed-out colours, plus shadows with a comparison sampler and a mipmapped environment."
    ),
    outcomes: [
      b("Implementujesz GGX, Fresnel i Smith w WGSL.", "You implement GGX, Fresnel and Smith in WGSL."),
      b("Budujesz potok HDR z ekspozycją i poprawnym kodowaniem sRGB.", "You build an HDR pipeline with exposure and correct sRGB encoding."),
      b("Renderujesz mapy cienia i próbkujesz środowisko IBL.", "You render shadow maps and sample an IBL environment.")
    ],
    modules: [
      {
        title: b("Materiał i światło", "Material and light"),
        lessons: [
          l("l6-01", b("PBR: GGX, Fresnel i energia", "PBR: GGX, Fresnel and energy"), 65, 90,
            b("Metalness/roughness bez magicznych liczb i bez dzielenia przez zero.", "Metalness/roughness without magic numbers and without dividing by zero."), [
              lead(b(
                "Model PBR opisuje, jaka część światła odbija się od powierzchni, a jaka w nią wchodzi. Nie chodzi o fotorealizm, lecz o spójność: ten sam materiał wygląda dobrze przy każdym oświetleniu.",
                "The PBR model describes how much light reflects off a surface and how much enters it. It is not about photorealism but consistency: the same material looks right under any lighting."
              )),
              p(b(
                "Dla światła bezpośredniego liczymy trzy składniki: rozkład mikropowierzchni <strong>GGX</strong>, funkcję geometryczną <strong>Smith</strong> i Fresnel <strong>Schlicka</strong>. Do tego dochodzi podział na odbicie zwierciadlane i dyfuzyjne. Metal nie ma dyfuzji, dielektryk ma — to cała różnica, którą koduje <code>metalness</code>.",
                "For direct light we compute three components: the <strong>GGX</strong> microfacet distribution, the <strong>Smith</strong> geometry term and <strong>Schlick</strong> Fresnel. Then we split specular and diffuse. Metal has no diffuse, a dielectric does — that is the whole difference encoded by <code>metalness</code>."
              )),
              code("WGSL", b("człony BRDF", "BRDF terms"), `fn distributionGGX(nDotH: f32, roughness: f32) -> f32 {
  let a = roughness * roughness;
  let a2 = a * a;
  let d = nDotH * nDotH * (a2 - 1.0) + 1.0;
  return a2 / max(3.14159265 * d * d, 1e-6);
}

fn geometrySmith(nDotV: f32, nDotL: f32, roughness: f32) -> f32 {
  let r = roughness + 1.0;
  let k = (r * r) / 8.0;
  let gv = nDotV / (nDotV * (1.0 - k) + k);
  let gl = nDotL / (nDotL * (1.0 - k) + k);
  return gv * gl;
}

fn fresnelSchlick(cosTheta: f32, f0: vec3f) -> vec3f {
  return f0 + (vec3f(1.0) - f0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}`),
              code("WGSL", b("oświetlenie punktowe", "point lighting"), `let n = normalize(worldNormal);
let v = normalize(cameraPos - worldPos);
let l = normalize(lightPos - worldPos);
let hv = normalize(v + l);

let nDotL = max(dot(n, l), 0.0);
let nDotV = max(dot(n, v), 1e-4);
let nDotH = max(dot(n, hv), 0.0);

let f0 = mix(vec3f(0.04), albedo, metalness);
let f = fresnelSchlick(max(dot(hv, v), 0.0), f0);
let d = distributionGGX(nDotH, roughness);
let g = geometrySmith(nDotV, nDotL, roughness);

let specular = (d * g * f) / max(4.0 * nDotV * nDotL, 1e-4);
let kd = (vec3f(1.0) - f) * (1.0 - metalness);
let radiance = lightColor * attenuation;
let color = (kd * albedo / 3.14159265 + specular) * radiance * nDotL;`),
              note(b("Roughness nie może być zerowe", "Roughness must not be zero"), b(
                "Przy zerowej chropowatości mianownik GGX dąży do zera i pojawiają się białe plamy. Ogranicz roughness do około 0.045 albo użyj maksimum w mianowniku.",
                "At zero roughness the GGX denominator approaches zero and white spots appear. Clamp roughness to about 0.045 or use a maximum in the denominator."
              )),
              note(b("Normalne w przestrzeni świata", "Normals in world space"), b(
                "Licz PBR w przestrzeni świata, nie w clip space. Normalna z mapy wymaga macierzy TBN zbudowanej z stycznej, bitangenty i normalnej. Bez niej oświetlenie „przyklei się” do płaszczyzny ekranu.",
                "Compute PBR in world space, not clip space. A normal map needs a TBN matrix built from tangent, bitangent and normal. Without it lighting “sticks” to the screen plane."
              )),
              tip(b("Energia", "Energy"), b(
                "Upewnij się, że dyfuzja i spekular są rozdzielone współczynnikiem Fresnela. Podwojenie energii daje materiał wyglądający jak plastikowa zabawka — zbyt jasny i płaski.",
                "Make sure diffuse and specular are split by the Fresnel term. Doubling energy makes a material look like a plastic toy — too bright and flat."
              )),
              exercise(b("Wizualizacja członów", "Visualising terms"), b(
                "Dodaj przełącznik pokazujący osobno D, G, F oraz finalny kolor. Zrób zrzuty dla roughness 0.1, 0.4 i 0.9, metalness 0 i 1. Porównaj z referencyjnym renderem.",
                "Add a toggle showing D, G, F separately and the final colour. Take screenshots at roughness 0.1, 0.4, 0.9 and metalness 0 and 1. Compare with a reference render."
              ),
                b("Każdy człon jest widoczny osobno", "Each term is visible separately"),
                b("Materiał dielektryczny ma dyfuzję", "The dielectric has diffuse"),
                b("Metal nie ma dyfuzji", "Metal has no diffuse"))
            ]),

          l("l6-02", b("HDR, ekspozycja i tonemapping", "HDR, exposure and tonemapping"), 60, 80,
            b("Dlaczego obraz bez tonemappingu wygląda płasko i jak to naprawić.", "Why an image without tonemapping looks flat and how to fix it."), [
              lead(b(
                "Kolor w shaderze może mieć wartości większe niż 1.0 — i powinien, jeśli modelujesz słońce albo lampę. Dopiero na końcu, przy zapisie do 8-bitowego ekranu, trzeba zdecydować, jak zmieścić tę energię w zakresie 0–1.",
                "Colour in a shader can exceed 1.0 — and should, when modelling the sun or a lamp. Only at the end, when writing to an 8-bit screen, must you decide how to fit that energy into 0–1."
              )),
              p(b(
                "Potok HDR renderuje scenę do tekstury <code>rgba16float</code>, gdzie wartości mogą być większe niż 1.0 i mają większą precyzję. Drugi pass próbkuje tę teksturę, mnoży przez ekspozycję, stosuje krzywą tonemappingu i koduje sRGB. Dopiero ten wynik trafia do canvasu.",
                "An HDR pipeline renders the scene into an <code>rgba16float</code> texture where values may exceed 1.0 and have more precision. A second pass samples it, multiplies by exposure, applies a tonemapping curve and encodes sRGB. Only that result reaches the canvas."
              )),
              code("WGSL", b("postprocessing", "postprocessing"), `fn aces(x: vec3f) -> vec3f {
  let a = 2.51; let b = 0.03; let c = 2.43;
  let d = 0.59; let e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), vec3f(0.0), vec3f(1.0));
}

@fragment
fn fs_post(@location(0) uv: vec2f) -> @location(0) vec4f {
  var color = textureSample(hdr, hdrSampler, uv).rgb;
  color *= exposure;
  color = aces(color);
  color = pow(color, vec3f(1.0 / 2.2)); // sRGB encode
  return vec4f(color, 1.0);
}`),
              h(b("Ekspozycja jak w aparacie", "Exposure like a camera")),
              p(b(
                "Ekspozycja to mnożnik, nie „jasność”. Podwojenie ekspozycji odpowiada jednemu stopniowi przysłony. Trzymaj ją jako parametr sceny, a nie stałą w shaderze, i pozwól użytkownikowi ją regulować. Automatyczna ekspozycja wymaga adaptacji w czasie — mierz średnią jasność przez redukcję i wygładzaj ją w kilku klatkach.",
                "Exposure is a multiplier, not “brightness”. Doubling exposure equals one f-stop. Keep it as a scene parameter, not a shader constant, and let the user adjust it. Auto exposure needs temporal adaptation — measure average luminance via reduction and smooth it over several frames."
              )),
              list(
                b("<strong>Nie przycinaj</strong> koloru przed tonemappingiem — tracisz informację o jasnych światłach.", "<strong>Do not clamp</strong> colour before tonemapping — you lose information about bright lights."),
                b("<strong>Nie koduj sRGB dwa razy</strong> — raz na końcu, nigdy w teksturach pośrednich.", "<strong>Do not encode sRGB twice</strong> — once at the end, never in intermediate textures."),
                b("<strong>Dithering</strong> przy 8-bitowym wyjściu redukuje pasy na gradientach.", "<strong>Dithering</strong> on 8-bit output reduces banding on gradients."),
                b("<strong>Background</strong> też przechodzi przez tonemapping — inaczej niebo nie pasuje do sceny.", "<strong>The background</strong> goes through tonemapping too — otherwise the sky does not match the scene.")
              ),
              note(b("Format HDR", "HDR format"), b(
                "<code>rgba16float</code> jest filtrowalny i wystarcza do większości scen. <code>rgba32float</code> bywa nie-filtrowalny i kosztuje dwa razy więcej pamięci; używaj go tylko, gdy precyzja naprawdę jest krytyczna.",
                "<code>rgba16float</code> is filterable and enough for most scenes. <code>rgba32float</code> may be non-filterable and costs twice the memory; use it only when precision is truly critical."
              )),
              warn(b(
                "Canvas w formacie <code>bgra8unorm</code> nie wykonuje automatycznej konwersji liniowo → sRGB. Jeśli zapiszesz liniowy kolor bez kodowania, obraz będzie zbyt ciemny. To nie błąd przeglądarki, tylko część kontraktu.",
                "A canvas in <code>bgra8unorm</code> does not convert linear → sRGB automatically. If you write linear colour without encoding, the image is too dark. That is not a browser bug but part of the contract."
              )),
              exercise(b("Krzywe tonemappingu", "Tonemapping curves"), b(
                "Zaimplementuj Reinharda, ACES i filtr liniowy. Dodaj suwak ekspozycji i porównaj, jak każda krzywa traktuje jasne światła oraz cień.",
                "Implement Reinhard, ACES and a linear clamp. Add an exposure slider and compare how each curve treats highlights and shadow."
              ),
                b("Trzy krzywe są przełączalne", "All three curves are switchable"),
                b("Ekspozycja działa w czasie rzeczywistym", "Exposure works in real time"),
                b("Brak pasów na gradiencie", "No banding on gradients"))
            ])
        ]
      },
      {
        title: b("Cienie i środowisko", "Shadows and environment"),
        lessons: [
          l("l6-03", b("Mapy cienia i comparison sampler", "Shadow maps and comparison samplers"), 65, 85,
            b("Głębia z perspektywy światła, PCF i bias, który nie psuje kontaktu.", "Depth from the light's view, PCF and bias that does not ruin contact."), [
              lead(b(
                "Cień to test widoczności: czy z punktu powierzchni widać światło. Renderujemy scenę z pozycji światła do tekstury głębi, a potem porównujemy głębię powierzchni z głębią zapisaną w mapie.",
                "A shadow is a visibility test: can the surface see the light? We render the scene from the light's position into a depth texture, then compare the surface depth with the depth stored in the map."
              )),
              p(b(
                "Pass cienia nie potrzebuje koloru — wystarczy attachment głębi. Pipeline może nie mieć etapu fragment, co jest najszybszą drogą. Do próbkowania mapy użyj samplera porównania i <code>textureSampleCompare</code>: sprzęt wykona porównanie i zwróci cień z filtrowaniem.",
                "A shadow pass needs no colour — a depth attachment is enough. The pipeline can omit the fragment stage, which is the fastest route. Sample the map with a comparison sampler and <code>textureSampleCompare</code>: hardware performs the comparison and returns filtered shadow."
              )),
              code("WGSL", b("PCF 3×3", "3×3 PCF"), `@group(0) @binding(0) var shadowMap: texture_depth_2d;
@group(0) @binding(1) var shadowSampler: sampler_comparison;

fn shadowFactor(lightPos: vec3f, normal: vec3f, nDotL: f32) -> f32 {
  let uv = lightPos.xy * 0.5 + 0.5;
  uv.y = 1.0 - uv.y;

  var sum = 0.0;
  let texel = 1.0 / f32(textureDimensions(shadowMap).x);
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let offset = vec2f(f32(x), f32(y)) * texel;
      sum += textureSampleCompare(
        shadowMap, shadowSampler, uv + offset, lightPos.z - 0.002
      );
    }
  }
  return sum / 9.0;
}`),
              list(
                b("<strong>Bias</strong> zależy od nachylenia — stała wartość działa na podłodze, ale psuje styk ścian.", "<strong>Bias</strong> depends on slope — a constant works on floors but breaks wall contact."),
                b("<strong>Normal offset</strong> przesuwa punkt wzdłuż normalnej i usuwa aknię bez dużego biasu.", "<strong>Normal offset</strong> pushes the sample along the normal and removes acne with less bias."),
                b("<strong>Rozdzielczość</strong> mapy cienia wpływa na jakość bardziej niż PCF; 1024 to minimum dla sceny z detalami.", "<strong>Resolution</strong> affects quality more than PCF; 1024 is a minimum for detailed scenes."),
                b("<strong>Stabilizacja</strong> — dopasuj rzut światła do sceny, aby texele nie tańczyły przy ruchu kamery.", "<strong>Stabilisation</strong> — fit the light projection to the scene so texels do not crawl when the camera moves.")
              ),
              note(b("Format głębi", "Depth format"), b(
                "Do mapy cienia użyj <code>depth32float</code> lub <code>depth24plus</code>. Widok musi mieć <code>aspect: \"depth-only\"</code>, a usage obejmować RENDER_ATTACHMENT i TEXTURE_BINDING.",
                "Use <code>depth32float</code> or <code>depth24plus</code> for the shadow map. The view needs <code>aspect: \"depth-only\"</code> and usage must include RENDER_ATTACHMENT and TEXTURE_BINDING."
              )),
              tip(b("Cień kontaktowy", "Contact shadow"), b(
                "Największy realizm daje cień w miejscu styku obiektu z podłogą. Zamiast zwiększać rozdzielczość mapy, dodaj tani cień kontaktowy (SSAO albo krótki ray march) i połącz go z mapą.",
                "The biggest realism boost comes from the shadow where an object meets the floor. Instead of raising map resolution, add a cheap contact shadow (SSAO or a short ray march) and combine it with the map."
              )),
              exercise(b("Cień bez akne", "Shadow without acne"), b(
                "Zbuduj pass cienia dla sceny z podłogą i sześcianem. Doprowadź obraz do braku akne i braku oderwanego cienia, używając normal offsetu zamiast dużego biasu.",
                "Build a shadow pass for a scene with a floor and a cube. Eliminate both acne and detached shadows using normal offset instead of large bias."
              ),
                b("Cień jest stabilny w ruchu", "The shadow is stable in motion"),
                b("Brak akne na podłodze", "No acne on the floor"),
                b("Cień dotyka obiektu", "The shadow touches the object"))
            ]),

          l("l6-04", b("Środowisko, mipmapy i odbicia", "Environment, mipmaps and reflections"), 60, 75,
            b("IBL bez ciężkich obliczeń: kierunek, poziom mipmapy i przybliżenie.", "IBL without heavy maths: direction, mip level and approximation."), [
              lead(b(
                "Środowisko to najtańsze źródło realistycznego światła. Zamiast liczyć setki świateł, próbkujesz mapę nieba w kierunku odbicia, a chropowatość kodujesz poziomem mipmapy.",
                "An environment is the cheapest source of realistic light. Instead of hundreds of lights you sample a sky map in the reflection direction, encoding roughness as a mip level."
              )),
              p(b(
                "Mapa środowiska to tekstura cube z łańcuchem mipmap, gdzie kolejne poziomy są coraz bardziej rozmyte. Dla lustra próbkujesz poziom 0, dla matowej powierzchni — wysoki mip. To przybliżenie, ale wizualnie przekonujące i bardzo tanie. Odbicie liczy się z wektora odbicia: <code>reflect(-viewDir, normal)</code>.",
                "An environment map is a cube texture with a mip chain where successive levels are blurrier. Sample level 0 for a mirror and a high mip for a rough surface. It is an approximation but visually convincing and very cheap. Compute reflection from the reflected view vector: <code>reflect(-viewDir, normal)</code>."
              )),
              code("WGSL", b("odblask środowiska", "environment reflection"), `@group(0) @binding(0) var envMap: texture_cube<f32>;
@group(0) @binding(1) var envSampler: sampler;

fn environmentSpecular(normal: vec3f, viewDir: vec3f, roughness: f32) -> vec3f {
  let r = reflect(-viewDir, normal);
  let maxMip = 5.0;
  let lod = roughness * maxMip;
  return textureSampleLevel(envMap, envSampler, r, lod).rgb;
}

fn environmentDiffuse(normal: vec3f) -> vec3f {
  let maxMip = 5.0;
  return textureSampleLevel(envMap, envSampler, normal, maxMip).rgb;
}`),
              list(
                b("<strong>Cube view</strong> wymaga 6 warstw i kwadratowej tekstury; w WGSL to <code>texture_cube&lt;f32&gt;</code>.", "<strong>A cube view</strong> needs 6 layers and a square texture; in WGSL it is <code>texture_cube&lt;f32&gt;</code>."),
                b("<strong>Prefiltrowanie</strong> robisz render passami po kolei dla każdego poziomu i ściany.", "<strong>Prefiltering</strong> is done with render passes for each level and face in turn."),
                b("<strong>Dyfuzja</strong> to zwykle najwyższy, najbardziej rozmyty mip albo współczynniki sferyczne.", "<strong>Diffuse</strong> is usually the highest, blurriest mip or spherical harmonics coefficients."),
                b("<strong>BRDF LUT</strong> osobno — mała tekstura 2D z całką Fresnela i geometrii.", "<strong>BRDF LUT</strong> separately — a small 2D texture with the Fresnel/geometry integral.")
              ),
              note(b("Brak gotowej konwersji", "No built-in conversion"), b(
                "WebGPU nie ma funkcji „wygeneruj IBL”. Prefiltrowanie to Twój kod: shader pełnoekranowy dla każdej ściany i poziomu, z rozmyciem zależnym od roughness. Zrób to raz przy ładowaniu.",
                "WebGPU has no “generate IBL” call. Prefiltering is your code: a fullscreen shader per face and level, with blur depending on roughness. Do it once at load."
              )),
              tip(b("Odbicia na powierzchni", "Surface reflections"), b(
                "Połącz odbicie środowiska z Fresnelem. Przy kącie prostopadłym odbicie jest słabe, przy grazing angle — silne. To dodaje materiałowi realizmu bardziej niż podbicie spekulacji.",
                "Combine the environment reflection with Fresnel. It is weak head-on and strong at grazing angles. That adds more realism than boosting specular."
              )),
              exercise(b("Środowisko z HDR", "An HDR environment"), b(
                "Wgraj mapę equirectangular, przekonwertuj ją na cube w compute lub render passach, wygeneruj mipmapy i użyj jej do odbić oraz oświetlenia dyfuzyjnego.",
                "Load an equirectangular map, convert it to a cube in compute or render passes, generate mipmaps and use it for reflections and diffuse lighting."
              ),
                b("Kostka ma 6 poprawnych ścian", "The cube has 6 correct faces"),
                b("Mipmapy są rozmyte coraz bardziej", "Mip levels blur progressively"),
                b("Chropowatość zmienia ostrość odbicia", "Roughness changes reflection sharpness"))
            ])
        ]
      }
    ],
    project: {
      title: b("Projekt kursu: materiał studyjny", "Course project: a studio material"),
      text: b(
        "Zbuduj scenę z trzema sferami o różnej chropowatości i metalności, oświetloną punktowo i środowiskowo. Renderuj do HDR, dodaj cień i porównaj wynik przed i po tonemappingu.",
        "Build a scene with three spheres of varying roughness and metalness, lit by one point light and an environment. Render to HDR, add a shadow and compare the result before and after tonemapping."
      ),
      checklist: [
        b("Metal odbija środowisko, dielektryk nie", "Metal reflects the environment, dielectric does not"),
        b("Cień nie ma akne", "The shadow has no acne"),
        b("Tonemapping nie prześwietla świateł", "Tonemapping does not blow out highlights"),
        b("Gradienty nie mają pasów", "Gradients show no banding")
      ]
    }
  });
})();

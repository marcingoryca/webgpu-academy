# LUMEN — akademia WebGPU

Dwujęzyczna (PL/EN), w pełni statyczna platforma do nauki WebGPU — od pierwszego `requestAdapter()` po architekturę renderera z compute, pomiarem czasu GPU i cullingiem. Projekt nie wymaga budowania, npm ani zewnętrznych obrazów: działa z pliku `index.html`.

> **To platforma wyłącznie tutorialowa.** Nie zawiera kompilatora, sandboxa ani testów w przeglądarce. Kod z lekcji przenosisz do własnego edytora, uruchamiasz w przeglądarce i debugujesz po swojemu. Platforma daje teorię, fragmenty WGSL/JS, kompendium API, ściągawkę, notatki i postęp.

## Jak uruchomić

1. Otwórz `index.html` w przeglądarce (dwuklik lub `file:///.../webgpu-academy/index.html`).
2. Kliknij **Zacznij za darmo** albo **Wejdź do platformy**.
3. Przełącz język przyciskiem **PL / EN** w nawigacji — wybór zapisuje się w `localStorage` pod kluczem `lumen.lang`.
4. Postęp i notatki zapisują się lokalnie pod kluczem `lumen.v1`.

Nie jest potrzebny serwer lokalny. Wszystkie ścieżki są względne, a grafiki to SVG/CSS. Jedyny zewnętrzny element to fonty z Google Fonts — bez internetu przeglądarka użyje fontów systemowych.

## Co zawiera platforma

- **8 kursów** i **32 lekcje** w dwóch ścieżkach:
  - **WebGPU — fundamenty** — Fundamenty WebGPU, WGSL i bufory, Tekstury i samplery, Render pipeline i głębia.
  - **WebGPU — produkcja** — Compute i praca z danymi, Światło, materiały i HDR, Wydajność i skala, Architektura i debug.
- **Kompendium API** — 50 dokładnych opisów funkcji i obiektów WebGPU: sygnatura, zwracany typ, każdy parametr, uwagi i krótki przykład. Od `navigator.gpu` po `resolveQuerySet` i `uncapturederror`.
- Lekcje z blokami treści: teoria, listy, kroki, fragmenty kodu WGSL/JavaScript, wskazówki, ostrzeżenia i ćwiczenia do wykonania poza platformą.
- **Panel nauki**: postęp, seria dni, XP, poziomy, rekomendacje.
- **Katalog kursów** z filtrami ścieżki, poziomu i wyszukiwaniem.
- **Ściągawka** — kolejność klatki, flagi buforów, formaty tekstur, reguły wyrównania, domyślne limity i checklista debugowania.
- **Odznaki** (12) i poziomy od Nowicjusza do Legendy.
- **Wyszukiwarka** (`Ctrl+K` lub `/`) po kursach, lekcjach i kompendium API.
- **Notatki** do każdej lekcji, zapisywane automatycznie.
- Pełna obsługa klawiatury w wyszukiwarce i nawigacja hash SPA.

> W platformie **nie ma quizów**. Praktyka dzieje się poza nią: w Twoim edytorze, na Twoim GPU i w Twoim projekcie.

## Struktura projektu

```
webgpu-academy/
├── index.html                  # landing (PL/EN)
├── platform.html               # aplikacja SPA (PL/EN)
├── README.md
└── assets/
    ├── css/
    │   └── style.css           # design system, landing, platforma, nadpisania marki
    └── js/
        ├── data.js             # model danych, ścieżki, odznaki, helpery PL/EN
        ├── api.js              # kompendium API (50 wpisów PL/EN)
        ├── courses-01-fundamenty.js
        ├── courses-02-wgsl.js
        ├── courses-03-tekstury.js
        ├── courses-04-pipeline.js
        ├── courses-05-compute.js
        ├── courses-06-swiatlo.js
        ├── courses-07-wydajnosc.js
        ├── courses-08-ninja.js
        ├── icons.js            # zestaw ikon SVG
        ├── platform.js         # routing, widoki, postęp, wyszukiwarka
        └── landing.js          # renderowanie landingu i przełącznik języka
```

## Mapa kursów

| Ścieżka | Kurs | Lekcje | Poziom |
| --- | --- | --- | --- |
| WebGPU — fundamenty | Fundamenty WebGPU | 4 | Podstawy |
| WebGPU — fundamenty | WGSL i bufory | 4 | Podstawy |
| WebGPU — fundamenty | Tekstury i samplery | 4 | Średni |
| WebGPU — fundamenty | Render pipeline i głębia | 4 | Średni |
| WebGPU — produkcja | Compute i praca z danymi | 4 | Zaawansowany |
| WebGPU — produkcja | Światło, materiały i HDR | 4 | Zaawansowany |
| WebGPU — produkcja | Wydajność i skala | 4 | Zaawansowany |
| WebGPU — produkcja | Architektura i debug | 4 | Ninja |

Łącznie: 8 kursów, 32 lekcje, około 25 godzin materiału i 50 wpisów w kompendium API.

## Dwujęzyczność

Każdy tekst treści jest parą `{ pl, en }`. Pary tworzy helper `b(pl, en)` z `window.WD`; reszta helperów przyjmuje albo gotową parę, albo dwa teksty:

```js
const { b, p, h, lead, list, tip, warn, note, code, exercise, l, c } = window.WD;

lead(b("Wprowadzenie po polsku.", "Introduction in English."));
p(b("Akapit.", "A paragraph."));
```

- UI platformy korzysta z `L(pl, en)` i `window.LUMEN_LANG`.
- Landing używa atrybutów `data-pl` / `data-en` oraz klas `.i18n-pl` / `.i18n-en` (ukrywanych przez `html[data-lang]`).
- Nazwy API i kod pozostają w języku angielskim.
- Język zapisuje się w `localStorage` (`lumen.lang`), a `document.documentElement.lang` jest aktualizowany.

## Dodawanie treści

Kursy rejestrują się same przez helpery z `window.WD`:

```js
(function () {
  const { b, p, h, lead, list, steps, tip, warn, note, code, exercise, l, c } = window.WD;

  c({
    id: "nowy-kurs",
    title: b("Nowy kurs", "New course"),
    subtitle: b("Krótki opis.", "A short description."),
    level: "mid",
    hours: 3,
    palette: ["#0891b2", "#7c3aed"],
    motif: "buffer",
    icon: "layers",
    description: b("Opis kursu.", "Course description."),
    outcomes: [
      b("Efekt 1", "Outcome 1"),
      b("Efekt 2", "Outcome 2")
    ],
    modules: [
      {
        title: b("Moduł", "Module"),
        lessons: [
          l("x1-01", b("Tytuł lekcji", "Lesson title"), 40, 60,
            b("Streszczenie.", "Summary."), [
              lead(b("Wprowadzenie.", "Introduction.")),
              h(b("Nagłówek", "Heading")),
              p(b("Akapit.", "Paragraph.")),
              code("WGSL", b("etykieta", "label"), "// fragment kodu"),
              tip(b("Tytuł", "Title"), b("Wskazówka.", "A tip.")),
              exercise(b("Ćwiczenie", "Exercise"), b("Zadanie.", "The task."),
                b("Kryterium 1", "Criterion 1"),
                b("Kryterium 2", "Criterion 2"))
            ])
        ]
      }
    ],
    project: {
      title: b("Projekt kursu", "Course project"),
      text: b("Opis projektu.", "Project description."),
      checklist: [b("Kryterium", "Criterion")]
    }
  });
})();
```

Po dodaniu pliku dopisz `<script>` w `index.html` i `platform.html`. Identyfikator kursu musi znajdować się na liście `courses` wybranej ścieżki w `data.js`.

## Dodawanie wpisu do kompendium API

Wpisy w `api.js` mają stały kształt:

```js
{
  id: "create-buffer",
  cat: "buffers",
  sig: "device.createBuffer(descriptor)",
  ret: "GPUBuffer",
  desc: b("Opis po polsku.", "Description in English."),
  params: [
    { name: "descriptor.size", type: "number", desc: b("Rozmiar w bajtach.", "Size in bytes.") }
  ],
  note: b("Uwaga.", "Note."),
  example: 'const buffer = device.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });'
}
```

Kategoria musi istnieć w `WEBGPU_API_CATEGORIES`. Przykład jest zwykłym stringiem JS — bez pary językowej.

## Zasady treści

- Każde twierdzenie o API musi być zgodne ze specyfikacją WebGPU: nazwy metod, flagi, wyrównania i limity.
- Kod w lekcjach jest kompletny na tyle, by dało się go wkleić i uruchomić po dodaniu brakującego kontekstu.
- Ćwiczenia opisują zadanie i kryteria, ale nie są sprawdzane w platformie.
- Zero quizów i zero „testów” w UI — nauka opiera się na czytaniu, pisaniu kodu i powrocie do kompendium.
- Kod i nazwy API po angielsku; komentarze w kodzie mogą być po polsku lub angielsku, ale opis lekcji zawsze w obu językach.

## Skróty

| Skrót | Działanie |
| --- | --- |
| `Ctrl+K` / `Cmd+K` | otwórz wyszukiwarkę |
| `/` | otwórz wyszukiwarkę (poza polami tekstowymi) |
| `↑` / `↓` | wybór wyniku |
| `Enter` | otwórz wynik |
| `Esc` | zamknij wyszukiwarkę lub menu |

## Ograniczenia

- Postęp jest lokalny dla przeglądarki i urządzenia; brak kont i synchronizacji.
- Platforma nie uruchamia kodu ani nie sprawdza wsparcia WebGPU — to robi Twoja przeglądarka.
- Wersja demonstracyjna: brak certyfikatów PDF.

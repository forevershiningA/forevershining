# Forever Shining — Kierunki rozwoju i plan wdrożenia (Directions)

## Cel główny (Goal)

Bezpiecznie przenieść działający, generujący sprzedaż biznes wielodomenowy (`forevershining.com.au`, `bronze-plaque.com`, `headstonesdesigner.com` i kolejne marki) na jeden wspólny, nowoczesny silnik Next.js + 3D (testowany obecnie na `forevershining.org`) oraz uruchomić ekspansję na rynek USA/globalny pod odzyskaną domeną `forevershining.com` — **bez utraty pozycji SEO i przy utrzymaniu lub wzroście konwersji względem starego stacku**.

---

## 1. Kontekst biznesowy

- **80% biznesu już działa**: istniejące domeny (`forevershining.com.au`, `bronze-plaque.com`, `headstonesdesigner.com` i inne) mają ruch, relacje, fulfilment i generują sprzedaż na starszym stacku technologicznym.
- **Rola `forevershining.org`**: środowisko testowe / poligon przed wdrożeniami produkcyjnymi na żywe domeny.
- **Rola technologii (20%)**: ma wspierać i skalować istniejącą sprzedaż, obniżać koszt utrzymania legacy oraz podnosić konwersję — nie odciągać uwagi od dystrybucji i sprzedaży.

---

## 2. Strategia domenowa i odzyskanie `forevershining.com`

### Zakup `forevershining.com`

- **Negocjacje anonimowe**: nie kontaktować się z obecnym właścicielem z firmowego maila `@forevershining.com.au` ani w imieniu działającej od 16 lat firmy (ryzyko wielokrotnego zawyżenia ceny).
- **Kanał zakupu**: broker domenowy (np. Sedo, Afternic/GoDaddy, prywatny broker) lub neutralny kontakt + bezpieczne rozliczenie przez Escrow.com.
- **Audyt przed zakupem**: sprawdzić historię domeny (Wayback Machine, profil linków / Ahrefs / Majestic) pod kątem ewentualnego spamu, PBN lub kar Google z ostatnich 16 lat.

### Docelowy podział domen i SEO

- **`forevershining.com.au`** — zostaje na rynek Australii (`en-AU`, AUD, lokalne zasady cmentarne, wysyłka, SMTP AU). Nie przekierowywać na `.com` — zachować 16 lat autorytetu SEO w Google AU.
- **`forevershining.com`** — główna domena komercyjna na rynek USA / globalny (`en-US` / `x-default`, USD, standardy US, SMTP US).
- **`hreflang`**: wdrożyć poprawne mapowanie `en-AU` ↔ `en-US` / `x-default` między `.com.au` i `.com`, aby uniknąć kanibalizacji i duplikacji treści.
- **`forevershining.org`** — po starcie `.com` ustawić `301` na `forevershining.com` albo zostawić z `noindex` wyłącznie jako staging.
- **`bronze-plaque.com`, `headstonesdesigner.com` i domeny satelitarne** — utrzymywać jako wyspecjalizowane marki niszowe działające na tym samym silniku.

---

## 3. Architektura Multi-Brand (jeden silnik, wiele domen)

- **Zakaz klonowania repozytorium per domena** — jeden wspólny kod (Next.js + R3F + Drizzle/PostgreSQL) sterowany konfiguracją per domena/region:
  - branding, logo, treści i metadane SEO,
  - waluta i przeliczniki (`exchange-rates`),
  - aktywny katalog produktów (np. fokus na brąz dla `bronze-plaque.com`),
  - konfiguracja SMTP per kraj,
  - reguły cenowe i wysyłkowe.
- Każde ulepszenie 3D, UX, checkoutu lub SEO automatycznie podnosi wyniki na wszystkich domenach jednocześnie.

---

## 4. Plan wdrożenia (Rollout bez „Big Bangu”)

1. **Stabilizacja na `forevershining.org`**
   - Weryfikacja krytycznych ścieżek: mobile UX, stabilność WebGL na słabszych urządzeniach, zapis projektu, spójność cen między walutami, checkout Stripe, generowanie podglądów.
2. **Pierwsze wdrożenie live na węższej domenie**
   - Uruchomić nowy silnik najpierw na `bronze-plaque.com` lub `headstonesdesigner.com` (mniejszy zakres produktowy, mniejsze ryzyko dla głównego cashflow, szybki test na realnym ruchu).
3. **Ochrona SEO przy każdej migracji**
   - Pełna mapa przekierowań `301` ze starych URL-i.
   - Strony SEO (landingi, kategorie, galeria) muszą ładować się lekko (Core Web Vitals / mobile LCP i INP) — ciężki bundle 3D nie może blokować pierwszego renderu.
4. **Równoległy test na `forevershining.com.au`**
   - Przed pełną podmianą porównać **Revenue per Visitor**, współczynnik zapisanych wycen oraz konwersję mobile/desktop między starym stackiem a nowym (3–4 tygodnie).
5. **Pełna migracja flagowej domeny + start `forevershining.com`**
   - Dopiero po potwierdzeniu, że nowy silnik dowozi co najmniej taką samą (lub wyższą) konwersję i nie traci ruchu z Google.

---

## 5. Priorytety technologiczne (co robić teraz, a co odłożyć)

### Priorytet wysoki (bezpośredni wpływ na sprzedaż i koszty)

- **Konwersja i mobile UX**: szybkość, stabilność 3D na telefonach, jasna ścieżka „zapisz projekt → wycena → kontakt/zakup”.
- **Zaufanie w B2C**: prawdziwe zdjęcia zrealizowanych pomników obok renderów 3D, jasna komunikacja zasad cmentarnych (_Cemetery Approval Guarantee_), proste wsparcie konsultanta.
- **Automatyzacja operacyjna**: niezawodne podglądy zapisanych projektów, PDF-y, workflow zamówień i dostawców, spójne maile transakcyjne.
- **Wygaszanie legacy**: stopniowe odcinanie utrzymania starego stacku (PHP/Flash/Haxe) po udanych migracjach.

### Priorytet niski / R&D (odłożyć do czasu wygranych migracji)

- Eksperymenty z AI/MCP i poboczne narzędzia niezwiązane bezpośrednio z konwersją, migracją domen i ruchem.
- Niepotrzebne przepisywanie działających modułów bez wpływu na UX, SEO lub stabilność.

---

## 6. Kierunki dalszego wzrostu po wdrożeniu

- **SEO oparte na danych z GSC**: rozbudowa istniejących kolekcji o wysokiej intencji zakupowej (np. motywy typu butterfly, dove, serpentine, military/first responders) zamiast duplikowania stron.
- **Kanał B2B / B2B2C**: udostępnienie konfiguratora 3D domom pogrzebowym, cmentarzom i lokalnym kamieniarzom jako narzędzia sprzedażowego (white-label / panel partnerski).
- **Produkty „low-friction”**: wykorzystanie tablic z brązu i _pet memorials_ (brak biurokracji cmentarnej, niższy próg wejścia) do szybkiego skalowania płatnego ruchu i zbierania opinii w USA.

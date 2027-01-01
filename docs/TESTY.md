# Testy i wydanie

[Start projektu](../README.md) · [Architektura](ARCHITEKTURA.md) · [Kierunek rozwoju](ROZWOJ.md)

## Co sprawdzić w terminalu

| Kiedy | Polecenie i pokrycie |
| --- | --- |
| Po rozpakowaniu i po zmianach | `npm test` sprawdza składnię JS, lokalne odnośniki, zależności między misjami, zasobami i punktami. Potem sprawdza punktację, kadry idealne i próbki do powtórki. |
| Po zmianie fotografii, profili lub rendererów | `npm run test:full` uruchamia również `scripts/terrain/validate.py` oraz `scripts/test-vistas.cjs`. Wymaga narzędzi z README. |
| Po zmianie generatora | `npm run terrain` zapisuje osobny wynik. Sprawdź listę różnic i obejrzyj zmienione obrazy. Dla tej paczki znana jest różnica w jednym cieniowaniu, opisana w [instrukcji misji](MISJE.md). |

The offline test checks 60 quests × 3 stations × 4 aspect ratios × 900 instants, or 648,000 scores. It also checks perfect poses, missed objectives, daily rotation and medal boundaries. Full verification covers 24 rendered panoramas, nine panoramic photos, twelve reference photographs and twelve illustrated cards.


## Browser regression suite

Start `npm start` in a separate terminal. In a Python environment with `playwright==1.58.0`, run `python -m playwright install chromium` and `python scripts/browser-test.py`. Pass the port as the last argument for another preview port. The suite uses temporary profiles and intercepts external requests. It covers two tabs, legacy data, failed storage, JPEG export, tile outages, catalog validation, camera movement, pause, retry, challenge framing, reference photos, invitations, JPEG cards, daily attempts across tabs, midnight rollover and timeout.

## Szybka ścieżka w przeglądarce

Uruchom `npm start`. W przypadku innego portu popraw adresy. Testy zmian pamięci wykonuj w osobnym profilu przeglądarki, żeby zachować prywatny album.

1. **Ślęża.** On the [globe](http://127.0.0.1:4173/#sleza), wheel over a pin. The world map must open without selecting the pin. Reverse direction during the transition. From a fresh globe hold + to reach the selected mission and its panorama, then zoom back out.
2. **Stanowiska.** Porównaj A, B i C. Switch from the default terrain to streets and back. W panoramie przeciągnij kadr, zmień punkt, sprawdź kompas i reset kierunku. Nie powinno być odliczania do końca rundy.
3. **Zdjęcia.** Otwórz [drogę pod Fudżi](http://127.0.0.1:4173/#360=fuji). Sprawdź kolejno zdjęcia 1–5, obie krawędzie sekwencji, powrót klawiszem S, podpis i licencję. Przełącz na „Teren”, wybierz B. Rozpocznij rundę i potwierdź nazwę Hirano oraz licznik bliski 01:30.
4. **Runda.** Przybliż kadr do 1,6×, włącz i wyłącz podpowiedzi, zapauzuj, wróć, zrób jedno zdjęcie spacją. Wynik powinien być sumą czterech składników. Obejrzyj powtórkę, pobierz JPG, zapisz w albumie, odśwież i sprawdź rekord. Powtórz próbę bez wyzwolenia migawki, oczekuj 0 pkt.
5. **Pojedynek.** W planerze włącz dwie osoby. Wybierz różne stanowiska i zakończ obie tury. Sprawdź przekazanie sterowania oraz wynik. Osobno sprawdź remis, gdy czas minie obu graczom.
6. **Mapa świata.** Otwórz [Paryż](http://127.0.0.1:4173/#map=48.85938,2.35127,17). Przy dostępnych danych kliknij niebieski punkt, obejrzyj zdjęcie i wróć przez Escape. Zmień obszar w trakcie pobierania. Wynik starego zapytania nie powinien zastąpić nowszego. Liczba dostępnych zdjęć jest zmienna.
7. **Brak sieci zewnętrznej.** Zachowaj dostęp do lokalnego serwera. Zablokuj w narzędziach deweloperskich żądania do dostawców map i zdjęć. Otwórz nową misję. Planer powinien skorzystać z rzeźby terenu, a lokalne zdjęcia i wizjer pozostać dostępne. Swobodna mapa świata może zgłosić brak danych.

## Urządzenia i jakość

| Przypadek | Kluczowa obserwacja |
| --- | --- |
| Laptop, np. 1366 × 768 | Cała karta misji, przyciski i źródła mapy mieszczą się na ekranie. Po oddaleniu kafelki wypełniają obszar po wczytaniu. |
| Telefon pionowo, np. 390 × 844 | Rozsuwanie palców nad mapą przybliża grę. Przewijanie panelu pozwala dojść do przycisku startu. Dolna belka nie zasłania podpisów. |
| Telefon poziomo | Widać migawkę, zoom i wyjście. Po zmianie orientacji kadr nie jest rozciągnięty. |
| Klawiatura i ograniczony ruch | Sprawdź Tab, Enter, +, −, strzałki, W/S, spację i Escape. Fokus nie zostaje w ukrytej warstwie. |
| Bez WebGL | Sprawdź glob i panoramę po załadowaniu strony w przeglądarce z wyłączonym WebGL. Zwróć uwagę na jakość po zakończeniu przeciągania. |

W raporcie dopisz system, przeglądarkę, urządzenie, metodę sterowania, kroki, oczekiwany efekt i rzeczywisty wynik. Osobno zaznacz emulację i test na fizycznym telefonie.

## Typowe problemy

| Objaw | Gdzie zacząć |
| --- | --- |
| Pusty glob lub błąd JSON | Otwórz adres HTTP, sprawdź ścieżki w zakładce sieciowej i wykonaj `npm test`. |
| Nie widać poprzedniego albumu | Porównaj protokół, host, port i profil. `localhost` i `127.0.0.1` mają osobną pamięć. |
| `Cannot find module 'sharp'` lub brak Lucide | W katalogu głównym uruchom `npm ci` na docelowym komputerze. Użyj lokalnej instalacji zamiast przenoszenia `node_modules` między systemami. |
| Brak NumPy lub Pillow | Sprawdź interpreter w `.venv` i zainstaluj `requirements.txt` właśnie tym interpreterem. |
| Brak panoramy w mieście | Sprawdź zbliżenie, obszar, żądanie wyszukiwania i serwer obrazu. Porównaj z lokalną serią Fudżi. |
| Zoom zatrzymuje się w połowie | Obejrzyj `travel.tick`, `dest`, `loading`, `inert` i `blur`. Sprawdź także błędy pobierania profilu terenu w zakładce sieciowej. |

## Hosting checks

Publish only dist/ over HTTPS. On hosts that support the _headers format, include that file. On other hosts configure the equivalent HTTP headers and cache rules at the edge. Verify actual responses for both HTML pages, static assets and errors. The local preview mirrors global headers but revalidates assets. Purge any changed files in /assets/ on release and rollback. Close old game tabs before upgrading. Keep the same origin to retain local data.

## Udostępnienie kolejnej wersji

Przygotuj wyłącznie zawartość `dist/`. Na prywatnym podglądzie sprawdź bezpośrednio `/`, `/plan.html`, `/#360=fuji` i pobranie pliku JSON terenu. Utrzymaj poprawne typy MIME oraz nagłówki pamięci podręcznej pozwalające odświeżać zmienione JS i CSS. Zachowaj poprzednią działającą paczkę do cofnięcia wydania. Przed zwiększeniem ruchu sprawdź zasady dostawców, oznaczenia źródeł i limity. Ta paczka nie aktualizuje hostingu automatycznie.

## Earlier 16-quest release measurement

A clean Chromium visit to the globe on a loopback Caddy instance with precompressed gzip assets and the rules from dist/_headers requested 33 files (1,838,624 encoded body bytes) at 1366 × 768 and 29 files (1,525,026 bytes) at 390 × 844. The original eager deck requested 34 files (1,978,869 bytes) in the same setup.

A local replay started 1,000 HTTP clients concurrently. Each fetched the desktop file list sequentially with one keep-alive session. All 33,000 responses had status 200 and matched the expected encoded and decoded sizes. The 95th percentile was 0.957 s per response and 16.66 s per full session. The generator and server shared a machine. The replay excludes rendering, WAN latency, TLS, CDN caching, gameplay and all third-party services. Measure real browser timing and cache hit rates on the intended hosting before opening traffic. Never replay requests against public map or photo services.

## 60-quest local beta measurement

With precompressed gzip assets under Caddy, the 390 × 844 visit used 32 requests and 1,540,398 encoded bytes. The 1366 × 768 visit used 36 requests and 1,853,996 bytes. A loopback replay with 1,000 simultaneous clients each fetching the desktop list in sequence returned 36,000 successful responses with matching lengths. Request p95 was 1.039 s, session p95 17.56 s.

The first run started with 1,000 existing sessions on local PostgreSQL 14.19. All 2,000 start and finish calls succeeded. The 95th percentile for each pair was 2.34 seconds.

The expanded `node scripts/api-test.cjs --load` run created 1,000 accounts concurrently, started a daily round and submitted each shot. All 3,000 calls succeeded with matching recalculated scores. The 95th percentile for all three calls per player was 3.92 seconds. The test simulated distinct client addresses via proxy headers over loopback HTTP. It excludes TLS, a real proxy, public network, browser rendering and actual gameplay. The static and API tests ran separately.

## Zoom regression checks

Run `python3 scripts/browser-test.py 49173` against the local beta. The zoom scenario covers pinch targeting, panel isolation, layer transitions, holding the zoom buttons in both directions and the viewfinder readout.

- At 1366 × 768 and 390 × 844, use the mission button for Ślęża and Ostrów Tumski. Check that the first settled map has three selectable stations. Use each shortcut, change direction mid-flight and rotate the viewport.
- Wheel or pinch on a pin and on empty terrain. Check that the geographic point stays under the cursor or midpoint, even when changing the anchor mid-zoom. Click the Poland camera badge, expand a group and open a frame. Confirm nearby panoramas only open after a click. Keep automated tests isolated from public tile and photo servers.
- At Fudżi, compare the first and repeated descent into the road photo. Record animation frame gaps separately for globe, crossfade, map and panorama. Keep screenshots outside timed runs.
- Start a shot from a zoomed panorama. Compare its displayed magnification to the viewfinder. Check the slider at 1.35×, 1.40× and 1.45× and confirm that the recorded pose matches. Check the shot button and zoom controls in landscape.

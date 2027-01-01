# Sky Hunters

Wybierz szczyt na globie, znajdź stanowisko z odpowiednim azymutem i zrób jedno zdjęcie w ciągu 90 sekund. Możesz też po prostu zejść z orbity na ulicę i rozejrzeć się bez uruchamiania rundy.

Kod gry leży bezpośrednio w [dist/](dist/). Tutaj `dist` to źródła, które edytujesz. Po zapisaniu pliku odśwież kartę przeglądarki. Cały katalog da się wystawić jako statyczną stronę.

[World Atlas roadmap](docs/WORLD-ATLAS.md) · [Play Sky Hunters](https://skyhunters.67projects.app) · [Deployment and local setup](docs/BETA.md) · [Credits](dist/credits.txt)

## Playable MVP

The Atlas includes 200 sightseeing places across 30 countries and 30 practice frames. The main game has 20 locations, 60 quests and 60 virtual viewpoints. Use the Wrocław button for eight city landmarks. The three tracks have separate records. The first daily viewfinder entry consumes the UTC attempt. Albums, XP and 25 badges are local.

- Run `npm start` to play as a guest. Serve only `dist/`.
- Open `/#wroclaw` for the campaign or `/editor.html` to test and export a quest. Load its JSON under the help button in the game.
- Run `npm ci` and `npm run online` with a dedicated PostgreSQL database for accounts, public daily cards, leaderboards and optional aggregate metrics. See [beta operations](docs/BETA.md) for environment settings, tests and release checks.

## Pierwsze uruchomienie

Otwórz folder `Sky-Hunters` w Codexie. Terminal powinien być w tym samym katalogu, w którym są `package.json` i [AGENTS.md](AGENTS.md). Wystarczy Node.js 20.9 lub nowszy z npm. Dołączony plik `.nvmrc` wskazuje Node 24.

```sh
npm test
npm start
```

Otwórz [grę na 127.0.0.1:4173](http://127.0.0.1:4173/). Serwer działa do naciśnięcia `Ctrl+C`. Możesz użyć też `npm run dev`. Zarówno gra, jak i szybkie testy działają bez instalowania pakietów, kluczy API oraz bazy danych.

| Chcę sprawdzić | Gdzie wejść | Co zrobić |
| --- | --- | --- |
| Pierwsza misja | [Ślęża](http://127.0.0.1:4173/#sleza) | Przytrzymaj + na globie. W panoramie wybierz stanowisko, wejdź do wizjera, wyceluj i naciśnij spację. |
| Zdjęcia z drogi | [Fudżi](http://127.0.0.1:4173/#360=fuji) | Rozglądaj się myszką, zmieniaj zdjęcia klawiszami W i S. Wybierz „Teren”, aby porównać stanowiska A, B i C. |
| Otwarte dane | [Paryż](http://127.0.0.1:4173/#map=48.85938,2.35127,17) | Zoom to explore, then click a blue dot to open a panorama. Public imagery requires a connection. |
| Założenia gry | [Plan](http://127.0.0.1:4173/plan.html) | Przeczytaj opis rundy, punktacji i pomysłów na rozwój. |

Linki z `#` są czytane przy starcie strony. Po zmianie samego fragmentu adresu odśwież kartę. W razie zajętego portu uruchom `npm start -- --port 4180` i otwórz [drugi adres](http://127.0.0.1:4180/). Bez Node możesz uruchomić samą grę poleceniem `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist`. Otwarcie `index.html` bezpośrednio z dysku może zablokować wczytanie danych.

## Pierwsza wiadomość do lokalnego Codexa

```text
Przeczytaj AGENTS.md i README.md. Uruchom npm test oraz npm start.
Sprawdź w przeglądarce Ślężę od globu do wyniku i powrót z panoramy
Fudżi do mapy. Sprawdź również mały ekran. Zapisz obserwacje i wskaż
pierwszy mały krok z docs/ROZWOJ.md. Na tym etapie zachowaj kod gry bez zmian.
```

Jeżeli środowisko nie udostępnia przeglądarki, poproś o przeprowadzenie dostępnych testów i wskazanie, co pozostało do sprawdzenia ręcznie. Przed pierwszą zmianą warto zrobić lokalny commit startowy w nowym repozytorium. Eksport nie zawiera historii Git, danych logowania ani połączenia z hostingiem. Praca na tej kopii nie zmienia opublikowanej gry.

## Gdzie szukać odpowiedzi

| Pytanie | Dokument |
| --- | --- |
| Co już działa i jakie są ograniczenia? | [Stan MVP i tabela misji](docs/STAN.md) |
| Który plik zmienić? Jak sterowany jest zoom? | [Architektura i przepływ danych](docs/ARCHITEKTURA.md) |
| Jak pracować z Codexem i ochronić obecną grę? | [Instrukcje projektu](AGENTS.md) |
| Jak dodać górę, prawdziwą panoramę lub zmienić grafikę? | [Misje, grafika i teren](docs/MISJE.md) |
| Co sprawdzić po zmianie? | [Scenariusze testowe i wydanie](docs/TESTY.md) |
| Co rozwijać w pierwszej kolejności? | [Kolejność prac, kryteria odbioru i zadania dla Codexa](docs/ROZWOJ.md) |
| Jak liczymy horyzont i skąd pochodzą dane? | [Model terenu](scripts/terrain/README.md) · [Źródła](dist/credits.txt) · [Fotografie](dist/photos.txt) · [Wysokości](dist/assets/terrain/credits.txt) |

## Narzędzia do pracy z terenem i grafikami

Do zwykłych zmian w grze wystarczy start opisany wyżej. Do pełnych testów i generowania multimediów użyj Node 24 oraz Pythona 3.12. Zależności są zapisane w `package-lock.json` i `requirements.txt`. Pierwsza instalacja wymaga internetu.

**macOS i Linux**

```sh
npm ci
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm run test:full
```

**Windows w PowerShell**

```powershell
npm ci
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
npm run test:full
```

Gdy `python3` wskazuje już 3.12, możesz użyć go zamiast `python3.12`. Skrypty wykrywają interpreter w `.venv`. Zmienna `SKY_PYTHON` pozwala wskazać inny plik wykonywalny Pythona.

| Polecenie | Wynik |
| --- | --- |
| `npm test` | Kontrola spójności plików i danych, punktacja, powtórki. |
| `npm run test:full` | Dodatkowo geometria horyzontów i dekodowanie 33 panoram. |
| `npm run terrain` | Przeliczenie terenu w nowym katalogu `.work/build-…`, porównanie z grą, bez nadpisywania `dist/`. |
| `npm run icons` | Zastąpienie `dist/vendor/icons.svg` ikonami z listy w `scripts/icons.cjs`. Uruchamiaj po zmianie listy. |

## Zasięg kopii

Wszystkie 96 plików gry i 10 pierwotnych plików warsztatu pochodzą z wersji 2. Dodatkowo dostajesz narzędzia lokalne, dokumentację, cztery oryginalne grafiki PNG i dane wysokościowe. Wersja źródłowa ma identyfikator `9a7150c29394e78ed9124e9cd5972073214ebe02`.

Zdjęcia i rekordy graczy są zapisane w pamięci konkretnej przeglądarki. Po uruchomieniu lokalnie album będzie osobny. Używaj tego samego hosta i portu, żeby widzieć poprzednie zapisy. Publiczne kafelki ulic i zdjęcia z mapy świata są pobierane w czasie gry. The release includes 24 terrain panoramas, nine photographic panoramas, twelve reference photographs and 36 on-demand illustrated viewpoints.

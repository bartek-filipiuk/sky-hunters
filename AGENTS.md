# Sky Hunters • instrukcja dla Codexa

Pisz do właściciela po polsku. Zaczynasz w działającej grze fotograficznej. Przeczytaj [README](README.md) oraz tę część [architektury](docs/ARCHITEKTURA.md), której dotyczy zadanie. [Stan MVP](docs/STAN.md) opisuje bieżącą wersję. [Plan rozwoju](docs/ROZWOJ.md) zawiera pomysły do wyboru. Wdrażaj zakres wskazany przez właściciela.

## Zanim zmienisz kod

1. Sprawdź bieżący katalog, a w repozytorium także `git status --short`. Uszanuj zmiany użytkownika.
2. Uruchom `npm test`. Jeśli coś już się psuje, zapisz, co zawodzi przed Twoją zmianą.
3. Uruchom `npm start` w katalogu głównym. Otwórz [grę](http://127.0.0.1:4173/), odtwórz problem i zapisz krótki warunek odbioru. Do prostych zmian wystarczy Node i npm. Gdy problem dotyczy wyglądu, porównuj ten sam kadr, zoom i rozmiar ekranu.

## Najważniejsze zasady tej wersji

- `dist/` to ręcznie utrzymywany kod, grafika i dane gry. Zachowaj katalog w Git. Edytuj bezpośrednio pliki HTML, JS i CSS. Osobny build frontendu jest zbędny.
- Gra ma klasyczne skrypty `defer` ze wspólnymi nazwami globalnymi. Kolejność w `dist/index.html` ma znaczenie. Przy małych poprawkach zachowaj obecny stos i zakres zmian.
- Przejście glob → mapa → panorama i z powrotem musi działać jednym gestem. Steruje nim `travel.js`. Zegar rusza przy wejściu do wizjera. Zmiana zdjęcia z drogi nie może zmieniać wyniku ani stanowiska.
- Teksty i kierunki misji są w `dist/model.js`. Obiekty `missions` są porządkowane według indeksu. Do zmiany ich kolejności potrzebna jest migracja albumu i powiązanych tablic. Łącz dane geograficzne po `id`. Kolejność w `sites.json` jest inna.
- Zachowaj rozróżnienie między zdjęciem z okolicy, symulacją terenu i wizjerem. Na ekranie zdjęcia zostaw autora, źródło i licencję. Utrzymaj działającą ścieżkę gry przy niedostępnych zewnętrznych usługach. Nie pobieraj masowo kafelków OpenStreetMap.
- Interfejs pozostaje po polsku. Zachowaj dominujący widok globu, czytelne sterowanie na zdjęciach, tryb ograniczonego ruchu i obsługę klawiatury. Unikaj nowych ekranów między graczem a pierwszym zdjęciem.
- Wykonuj przebudowę terenu przez `npm run terrain`. Obejrzyj różnice w `.work/build-…`, zanim podmienisz konkretne zasoby. Zmiana stylu przycisku nie wymaga generowania grafiki.
- Do hostowania przeznaczona jest wyłącznie zawartość `dist/`. Sekrety i dane kont trzymaj poza plikami przeglądarki. Ta kopia działa lokalnie i nie ma połączenia do wdrożeń.

## Sprawdzenie i przekazanie pracy

- Powtórz `npm test`. Po zmianie geometrii, zdjęć lub generatorów uruchom także `npm run test:full`. Instalację opcjonalnych narzędzi opisuje README.
- Wybierz adekwatne scenariusze z [listy testów](docs/TESTY.md). Dla zoomu sprawdź oba kierunki, zatrzymanie gestu na granicy widoków, przytrzymanie przycisku, Fudżi i Ślężę. Przy zmianach w grze sprawdź zdjęcie, wynik i ponowną rundę.
- Podaj zwięźle efekt, zmienione pliki, wykonane testy oraz ograniczenia. Rozróżnij test przeglądarki, emulację i rzeczywisty telefon. Gdy zmieniasz mechanikę, polecenia lub format danych, uaktualnij odpowiedni dokument i test.

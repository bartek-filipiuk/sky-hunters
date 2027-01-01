# Jak dodać misję, teren i zdjęcia

[Start projektu](../README.md) · [Format wysokości i warstw](../scripts/terrain/README.md) · [Testy](TESTY.md)

## Photo Atlas

Open `/#atlas` or `/#atlas=ostrow`. One photo has one fixed viewpoint. The finder pans a crop and overlays a simulated event. The skyline clips the event, and the same piecewise linear boundary determines whether its reference point is visible for scoring. The 2,000 station points measure horizontal alignment above the target in this mode. Camera angles inside the finder are relative image coordinates.

Practice has no daily reservation, ranked score, XP, album entry, share card or download button. Keep Atlas rows out of `missions` and `quests`. The 360° viewer can still launch the regular terrain mission. Use its Atlas button to return to the corresponding photographic exercise.

### Adding a view

1. Confirm reuse and adaptation rights, author, licence, source URL and camera location independently of the subject. Treat the catalog as reviewed source code. Never paste an external feed into it. Document the asset, licence URL and transformations in `dist/photos.txt`.
2. Put a local JPEG in `dist/assets/scouting/<id>.jpg` and add a credit to `scouting` in `dist/panorama.js`. This path needs no globe or ranked mission. For an existing 360° route, set `panorama:true` and use the route ID. The crop currently uses the first local image in the route.
3. Copy a row in `dist/atlas.js`. Use a unique lowercase slug. Set the camera's continent, country, region and station separately from the subject name. Add `subjectCountry` for cross-border shots. A still may carry `camera:{lat,lon}` in decimal degrees if the source identifies the camera position. Panoramas reuse their source metadata. Geotagged frames populate country groups on the globe when there is more than one camera in a country. The world map groups by country below rounded zoom 5, then by projected distance. A single camera opens its Atlas preview. Never substitute landmark coordinates or a virtual station for unknown camera coordinates.
4. Set `frame.left` and `top` (default zero) and `width` and `height` in original image pixels. Within this crop, set the landmark anchor `ax,ay` and a left-to-right `ridge` of pixel pairs from x=0 to x=width. The origin is top left. The event appears above that line. Set `span` in pixels to control event size and travel. For example, the moon diameter is 0.216 times the span.
5. Set the phenomenon `type`, `peak` fraction of its cycle, crosshair fractions `x,y`, target `zoom` from 1 to 3.2 and optional half-window `window` in seconds. Use a window for lightning.
6. Run `npm run test:full` and `python3 scripts/browser-test.py 49178` against a preview on port 49178. Inspect the crop and silhouette at maximum zoom, the target timing, attribution, replay and any camera pin in both orientations. A perfect numeric score alone does not validate the photograph or its location.

## Editor workflow

Open /editor.html. Choose a scene, station, event, direction, phase, target zoom and framing tolerance. Click the preview to set the crosshair. The optional local PNG or JPEG becomes a foreground layer. For JPEG, choose where the sky ends. Transparent PNG allows exact occlusion. Mark the subject on the image. Coordinates are project metadata. The underlying site still provides the three camera bearings.

Use Testuj to drag, zoom and take a timed shot. Export version 1 JSON. The file embeds the optional image, which can include metadata. Use only material you are allowed to share. Reload the JSON in the editor or under Jak grać in the game. Imported projects have no public score, album entry, challenge link or effect on the daily rotation.

For permanent locations review the catalog, reference photo credits, card, three stations and tests before release. Mountain rows feed the terrain generator. Illustrated locations use the locations table, the scene renderer and an 800 × 500 preview from the reference pose.

## Najpierw wybierz zakres

| Zmiana | Pliki i działania |
| --- | --- |
| Zmiana tytułu lub opisu | `dist/model.js`. Sprawdź, czy podział na dwie linie mieści się na telefonie. |
| Inna trudność kadru | `ideal`, `baseFov` i `zoomTarget` w `dist/model.js`. Powtórz testy punktacji. |
| Zmiana stanowiska albo nowy szczyt | Model, `scripts/terrain/sites.json`, wygenerowane profile, granice mapy, cieniowanie, trzy panoramy terenu i karta. |
| Dodatkowe prawdziwe zdjęcie | `dist/assets/real/`, `dist/panorama.js`, `dist/photos.txt`, licznik testu multimediów. |
| Inna ikona | Nazwa eksportu Lucide w `scripts/icons.cjs`, następnie `npm run icons`. Ikona jest dostępna przez `icon('Camera')` lub `data-i`. |

## Dodawanie dziewiątej góry

1. **Dobierz miejsce.** Przygotuj stabilny identyfikator w ASCII, nazwę, kraj, strefę czasową, współrzędne szczytu i wysokość. Wybierz trzy punkty obserwacji o zbliżonym, ale rozróżnialnym azymucie. Sprawdź, czy w każdym da się dostrzec właściwy szczyt w symulacji.
2. **Dodaj dane geograficzne.** W `scripts/terrain/sites.json` dopisz rekord. Kolejność to ID, tablica szczytu, trzy stanowiska, poziom szczegółowości, maksymalny dystans w metrach. Generator wymaga, aby ostatni przedział wykraczał poza 1,18 odległości od każdego stanowiska do szczytu. Współrzędne są w stopniach, najpierw szerokość.
3. **Połącz z grą.** Dopisz wiersz na końcu `missions` w `dist/model.js`. Uzupełnij na tym samym indeksie `ideal` (A = 0, B = 1, C = 2), `zoomTarget` i `baseFov`. Typ zjawiska wybierz spośród `moon`, `sun`, `aurora` i `meteor`. Poziomy 0, 1 i 2 odpowiadają łatwej, średniej i trudnej misji. Keep the original legacyIds mapping in storage.js unchanged. Add matching rows to `challenges` and `summitFinals`. Saved photos use stable quest keys. Keep the UTC rotation step coprime to the quest count and check full coverage in scripts/test.cjs.
4. **Dodaj wygląd.** Przygotuj kartę `dist/assets/<id>.webp`. Ustaw ważny motyw w bezpiecznym środku kadru, obejrzyj małą kartę i miniaturę w planerze. Sprawdź listy `woodland` oraz `snowline` w generatorze `scripts/vistas.cjs` i szczególne przypadki w `dist/optics.js`.
5. **Check coverage.** The profile count follows missions.length. The current media suite verifies 24 terrain views, nine panoramic photos and twelve reference photos. Register flat photographs under dist/assets/scouting/ and in the scouting table in panorama.js. Include the source, author and license in photos.txt. Review scripts/test.cjs and scripts/test-vistas.cjs counts after adding a site. Check the copy in dist/plan.html and the documentation.
6. **Przelicz teren.** Po zainstalowaniu narzędzi wykonaj `npm run terrain`. Dla nowego obszaru potrzebne będą internet i `curl`. Jeśli walidacja wykryje przesłonięty cel, dobierz lepsze stanowisko. Zmiana asercji nie poprawi widoczności góry.
7. **Włącz pliki.** Z nowego `.work/build-…/dist/` przenieś tylko zatwierdzone wyniki do odpowiednich katalogów w głównym `dist/`. Dla nowej góry będą to `assets/terrain/<id>.json`, `assets/terrain/<id>.webp`, `assets/vistas/<id>-0.webp`, `-1.webp`, `-2.webp` oraz wspólny `relief.js`. Sprawdź, czy `relief.js` zachowuje pozostałe góry. Kopia `model.js` w katalogu roboczym jest wejściem generatora.
8. **Zweryfikuj zadanie.** Uruchom `npm run test:full`. Otwórz grę z `#<id>` oraz `#360=<id>`. Obejrzyj wszystkie trzy stanowiska, rozegraj rundę i porównaj ją z powtórką. Dopisz źródła i rozwiązanie do tabeli w [stanie gry](STAN.md).

Poniżej istniejąca Ślęża ilustruje oba formaty. Widać, że ten sam tekstowy klucz wiąże definicję ze współrzędnymi.

```json
["sleza", ["Ślęża", 50.86407, 16.70744, 718],
  [["Świątniki", 50.8667, 16.8122], ["Janówek", 50.8528, 16.8343],
   ["Wilczkowice", 50.8905, 16.8531]], 11, 27000]
```

```js
['sleza', 'Ślęża', 'Polska', 'Pełnia nad', 'Ślężą',
 'Uchwyć pełnię Księżyca tuż nad szczytem Ślęży, zanim zniknie za linią lasu.',
 'moon', 0, 50.86407, 16.70744, 'Europe/Warsaw']
```

## Jak powstają pliki terenu

- `sources/terrain/` zawiera 209 plików wejściowych Terrarium w formacie `z-x-y.png` i opis źródeł. Są to dane wysokościowe, oddzielne od ulic OpenStreetMap.
- `scripts/media.cjs` przygotowuje kopię danych w `.work/tmp/sky-terrain/cache/` i przekazuje ten sam katalog tymczasowy do Pythona i Node. Pierwsze uruchomienie dla obecnej ósemki ma komplet wejść. Nowe pobrane kafelki pozostają w katalogu roboczym. Jeśli mają być częścią kolejnej paczki, dołącz potrzebne wejścia i sprawdź oznaczenia źródeł.
- `terrain.py` oblicza po sześć warstw horyzontu z próbkami co 0,2°. `validate.py` sprawdza m.in. widoczność warstwy celu na azymucie szczytu. `relief.cjs` tworzy płaski obraz rzeźby terenu i jego granice.
- `polar.py` wylicza odległości i wysokości w 2048 kierunkach wokół stanowiska. `vistas.cjs` zamienia je na trzy panoramy WebP o wymiarach 4096 × 1440 dla każdej góry. Wizjer korzysta oddzielnie z warstw JSON.
- Katalog `.work/build-…` jest roboczy. Otwórz ścieżkę wypisaną przez narzędzie, porównaj listę różnic i przejrzyj pliki. Każda próba budowy tworzy nowy katalog. Po przeniesieniu zatwierdzonych wyników możesz usunąć własne niepotrzebne kopie robocze. Zostaw pliki źródłowe w `sources/`.

**Próba odtworzenia z tej paczki.** Porównanie 41 wyjść dało 40 identycznych plików. Zgodne są wszystkie profile JSON, wszystkie 24 panoramy, granice mapy i siedem obrazów rzeźby terenu. Regenerowany `assets/terrain/kilimanjaro.webp` różnił się od oryginału również w kolejnych próbach. Dotyczy to wyłącznie warstwy cieniowania. W głównym `dist/` zachowano oryginał. Przy pracy nad innym szczytem pomiń tę różnicę.

## Prawdziwe panoramy

1. Sprawdź licencję, autora, źródło, datę, kąt poziomy i ciągłość szwu. Samo oznaczenie kamery 360° nie gwarantuje pełnego poziomego kadru. Gdy dostępne są dane GPano, porównaj `CroppedAreaImageWidthPixels` z `FullPanoWidthPixels`. Przycięcie w pionie jest obsługiwane. Wybierz obraz o szerokości od 2048 do 4096 px zgodnie z obecnym testem, w projekcji równokątnej.
2. Umieść kopię do gry w `dist/assets/real/`. Dopisz obiekt w `localPhotos[id]` w `dist/panorama.js`. Podaj plik `src`, nazwę `name`, `author`, `year`, licencję `cc` i źródło `ref` dla Wikimedia Commons lub `px` dla Panoramax. Użyj `lat` i `lon`, jeśli znasz współrzędne aparatu. Opis `sub` pomaga wyjaśnić perspektywę z powietrza lub brak dokładnego GPS.
3. Ustaw `u` w zakresie od 0 do 1 jako poziomą pozycję kierunku odniesienia na obrazie. `yaw` to odpowiadający mu azymut w stopniach, `pitch` to pochylenie początkowe. Porównaj charakterystyczny obiekt z mapą i obróć widok przez szew. Dla serii przejrzyj kolejność klawiszami W i S. W obecnym kodzie zachowanie kierunku podczas przechodzenia po lokalnej serii jest włączone dla `fuji`.
4. Uzupełnij [photos.txt](../dist/photos.txt) o źródło, autora, warunki licencji i wprowadzone zmiany. Sprawdź podpis oraz jego odnośnik w grze. Zaktualizuj licznik w teście. Dla nowego dostawcy sprawdź też `photoUrl` i `licenceURL`.
5. Zweryfikuj, że zdjęcie z okolicy nie zastępuje punktu gry. Przykład bliskiego ujęcia to Kala Patthar, około 15 m od stanowiska A. Przykład odległy to droga pod Fudżi. Dla zdjęcia z Gokyo Ri brakuje dokładnego GPS aparatu.

## Oryginały ilustracji

| Arkusz w `sources/artwork/` | Zawartość od lewego górnego rogu, wierszami |
| --- | --- |
| `cards-1.png` | Ślęża, Kirkjufell, Matterhorn, Fudżi, Teide, Mount Rainier. |
| `cards-2.png` | Kilimandżaro, Everest, portret gracza oraz dodatkowy pejzaż nocny. |
| `sky.png` | Tła pełni, słońca, zorzy i meteorów. |
| `space.png` | Szerokie tło dla widoku Ziemi. |

Gra używa gotowych wariantów WebP w `dist/assets/`. Arkusze PNG pozostają materiałem do edycji. Ręczne kadrowanie kart nie jest częścią generatora terenu. Pliki zdjęć w `dist/assets/real/` mają rozdzielczość używaną przez grę. Odnośniki do zewnętrznych oryginałów znajdziesz w wykazie zdjęć.

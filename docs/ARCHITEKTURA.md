# Architektura i przepływ danych

[Start projektu](../README.md) · [Dodawanie treści](MISJE.md) · [Testy](TESTY.md)

## Jedna strona, kilka scen

Punktem wejścia jest [dist/index.html](../dist/index.html). Skrypty są ładowane z `defer` w kolejności z HTML. Mają wspólny globalny zakres leksykalny. Część funkcji odwołuje się do nazw z później ładowanych skryptów dopiero podczas interakcji. Przy przenoszeniu logiki do modułów zacznij od testu, który obejmuje start i przejście między scenami.

| Co widzi gracz | Gdzie szukać | Jak to działa |
| --- | --- | --- |
| Glob, pinezki, oświetlenie | [world.js](../dist/world.js) | `pickPoint` inverts the orthographic projection at a wheel or pinch anchor. Only controls without a pointer default to the selected mission. `glide` keeps the anchor at the same screen position. |
| Karty, nawigacja, komunikaty, profil | [app.js](../dist/app.js) | `boot`, `show`, `updateMission`, `goHome`. Delegacja zdarzeń przez `data-act`. Efekty kliknięć i migawki przez Web Audio. |
| Wybór misji, geometria i wynik | [model.js](../dist/model.js) | `missions`, `ideal`, `zoomTarget`, `baseFov`, `geometry`, `passAt`, `sceneScore` i `replayPoses`. Czysty model można wywołać z Node. |
| Mapa i stanowiska | [map.js](../dist/map.js) | `openPlan` buduje ekran, `mountMap` tworzy Leaflet, `loadTerrain` współdzieli pobrania, `choosePoint` synchronizuje przyciski i markery. `skyNow` liczy dane astronomiczne. |
| Płynne przejścia | [travel.js](../dist/travel.js) | Jeden sterownik dla globu, mapy i panoramy. Odpowiada za wejście, zmianę celu zoomu, przejścia, powrót i zapytania dla bieżącego środka mapy. |
| Panorama | [panorama.js](../dist/panorama.js) | `localPhotos` zawiera metadane. `ground` steruje kamerą, przełączaniem źródeł i wyszukiwaniem zdjęć. WebGL lub Canvas 2D. |
| Wizjer i render JPG | [optics.js](../dist/optics.js) | `buildScene` rysuje profile horyzontu, zjawisko i tło. Przy poruszaniu kamerą zmniejsza się koszt renderowania. |
| Runda, sterowanie, wynik, album | [play.js](../dist/play.js) | `begin` → `run` → `shoot` lub `finishNoShot` → `results`. Tu są także `pauseGame`, `replay`, `albumSave`, `playAction` i obsługa linków startowych. |
| Wygląd | [style.css](../dist/style.css), [play.css](../dist/play.css), [journey.css](../dist/journey.css) | Kolejno wspólne style i glob, mapa i gra, przejścia i panorama. Zwróć uwagę na reguły dla małej szerokości, pionowych proporcji i niskich ekranów. |

## Stany, które łatwo pomylić

- `scene` przełącza `explore`, `planner`, `hunt` i `results`. Półka albumu lub rekordów przykrywa glob. Panorama jest oddzielną warstwą nad planerem. Otwarcie `dialog` blokuje część sterowania.
- `current` jest indeksem misji. `spotIndex` to indeks A/B/C. `worldList` odróżnia mapę świata od planera misji. `ground.opened` mówi, czy widoczna jest panorama. Numer zdjęcia w serii to jeszcze osobny indeks.
- `game` żyje w czasie rundy. `game.pose` zawiera azymut `yaw`, pochylenie `pitch` w stopniach oraz `zoom`. `game.ladder` zapisuje próbki ruchu w postaci `[t, yaw, pitch, zoom]`, gdzie `t` jest w sekundach. `lastShot` zawiera ostatnie ujęcie do powtórki.
- `localDuel`, `turn` i `firstScore` przechowują pojedynek. Obaj gracze mają tę samą misję i mogą wybrać inne stanowiska. `cleanup` i `travel.reset` sprzątają po zmianie widoku.

## Dlaczego zoom przechodzi przez kilka warstw

`travel.step` przyjmuje względny ruch, a `seek` ustawia cel `dest`. W `tick` klatki animacji zbliżają bieżące `z` do celu. Glob i mapa przez chwilę są widoczne równocześnie. Po zwolnieniu gestu kamera kończy rozpoczęte przejście, żeby nie pozostawić dwóch nałożonych ekranów. To wewnętrzna skala kamery. Wartości poza mapą mają inne znaczenie niż zoom Leaflet.

| View | Zoom behavior |
| --- | --- |
| Globe | The camera starts at 1. Wheel and pinch enter the full-screen world map even over a pin. Clicking a country camera count fits its geotagged frames. Holding + from the home globe keeps the guided mission route. |
| Mission map | The five shortcuts select globe (1), region (4), all stations (5), current station (7.5) and panorama (9). The camera slows near 5. Wheel and pinch on the planner stop at station scale. Use the panorama shortcut or + to enter the view. Leaflet zoom is relative to the bounds of the target and all three stations. Close labels separate in screen space without changing the map coordinates. |
| World map | The world map zooms about the cursor or pinch midpoint. Camera groups split by screen distance. The Places button lists frames in view and all missions. Nearby photo search starts at 14.7. Zoom stops at 19 until a player clicks a panorama marker or its preview button. |
| Panorama | The mission crossfade starts above 7.9. Local imagery is prepared during the approach. Zoom out or press Escape to return to the map. Only an explicit start enters the viewfinder. |
| Viewfinder | The first shot inherits the mission panorama magnification, capped at 3.2×. The simulation has its own projection and framing. Direct starts and retries use the original pose. The slider, rendered pose, HUD and recorded shot share 0.01× precision. Buttons and keys step to the next tenth. |

Przy cofaniu gestu sprawdź stan `entry`, `loading`, `dirty`, `inert` i `hidden`. Zwróć uwagę na zdarzenia utraty fokusu. Ukrycie przycisku na globie może wywołać jego `blur` podczas trzymania myszy. Tylko utrata fokusu całego okna powinna w tej sytuacji przerwać trzymanie.

`travel.js` korzysta z wewnętrznych metod Leaflet 1.9.4, m.in. `_moveStart`, `_move` i `_moveEnd`. Po zmianie wersji sprawdź szybkie oddalanie, ponowne przybliżenie, domknięcie ruchu i pojawianie się kafelków. W wizjerze zoom sterowany jest przez `nudgeLens` i `setZoom` w `play.js`.

## Illustrated scenes and custom projects

`scenery.js` renders virtual foregrounds for eight Wrocław locations and four landscapes in normalized lens coordinates. Three synthetic camera positions vary projection and bearing per location. The survey map is a diagram. Coordinates, distances and line of sight have not been verified in the field. The photographic references are separately attributed in photos.txt. `events` maps each phenomenon to the base sky resource. Lightning has a short exposure window, the aircraft intersects the moon and the eclipse uses a moving occulting disc.

`campaign.js` computes badges and levels from local scores. A completed daily shot extends the UTC streak. A reserved zero with no shutter does not. One XP is awarded per 100 points of a personal best. Levels are capped at 50.

## Punktacja

`passAt` wyznacza ruch zjawiska względem azymutu optymalnego stanowiska. Okres to 18 s dla Słońca i Księżyca, 15 s dla zorzy i 6 s dla meteorów. The event aligns at the quest’s peak fraction of its period. `sceneScore` sumuje osobno zaokrąglone składowe.

| Składowa | Maksimum | Co zmniejsza wynik |
| --- | ---: | --- |
| Moment | 4 000 | The lower of timing accuracy and horizontal alignment with the peak. Either subject outside the frame scores zero here. |
| Kompozycja | 3 000 | Distance to the quest crosshair divided by the same angular scale used for projection in both orientations. |
| Stanowisko | 2 000 | Bezwzględna różnica azymutu względem optymalnego punktu. Przy 6° lub więcej ta część wynosi zero. |
| Zoom | 1 000 | Deviation from the quest’s zoom. |

Przy poprawkach używaj tej samej geometrii do wizjera, punktacji, wzorca i eksportu. Migawka bierze ostatnią narysowaną pozycję aparatu. Brak zdjęcia w czasie 90 s oznacza zero punktów. Próg zaliczenia to 7 000. Dla każdej góry test sprawdza możliwość uzyskania 10 000.

Use `id` for terrain and imagery, `key` for scores, album entries and invites. Classic keys equal the original IDs. The two additional built-in tracks use `-pro` and `-final`. The catalog holds a quest list per location. The same normalized crosshair and phase drive the live view, score and ideal replay pose. A failed challenge condition clears the moment component. Medals use the highest local score per key.

The tutorial keeps a forgiving initial pose. Other missions start off center by a fixed fraction of the field of view, alternating left and right. A timed shot from the initial pose cannot pass them. Solo retry reuses the loaded terrain and station. A new duel still starts in the planner.

The planner preloads only the selected sky and, when needed, the lunar texture. Moving previews use simplified terrain silhouettes. The shutter freezes the last visible pose and time before yielding for the flash and encoding the high-resolution JPEG as a Blob. A failed high-resolution export falls back to the viewfinder resolution.

## Local data and services

The UTC day at viewfinder entry selects a quest. A read-write transaction inserts a zero for `daily:YYYY-MM-DD` in the scores store only if absent. Only the winning tab can fill in the result. Subsequent plays train and may improve the regular record. An unavailable store allows training. Leaving the viewfinder forfeits the first attempt. Date and score both depend on the client.

`#vs=<quest-key>,<points>` starts a solo comparison against a declared score. Only known keys and integer scores from 0 to 10,000 are accepted. The fragment does not carry an identity or photo. The result card is a separate JPEG created locally from the simulated shot. Sharing a file requires a user gesture.

| Klucz `localStorage` | Wartość |
| --- | --- |
| `sky3.nick` | Nazwa gracza, domyślnie „Łowca”. |
| `sky3.sound` | Ustawienie dźwięku. |

`dist/storage.js` opens IndexedDB `sky-hunters` version 1. Each shot has an auto-incremented key, timestamp, JPEG Blob, stable missionId, station index and score. Each mission has one score record. The attempt counter and best score are read and written in one read-write transaction. Saving the photo is optional and separate. Scores are local and unverified. Account scores are computed separately by the optional service. See [beta operations](BETA.md).

On first upgrade the original eight `sky3.shots` indices are mapped through the fixed `legacyIds` array. The migration also imports `sky3.scores`. An original localStorage key is removed only after commit, when every entry in it was imported and its contents still match. An unknown mission remains downloadable with a generic label. During rollback, earlier builds cannot read the new database. Close old tabs before upgrading.

Missions use local terrain by default. Street tiles are optional. The world map uses OpenStreetMap directly. On close zoom the Panoramax catalog receives a bounding box. The client examines at most 30 entries within 600 m and filters by origin, licensing, author and geometry. Review [federated instances](https://api.panoramax.xyz/api/instances) before changing both the allowlist in `panorama.js` and the image policy in `_headers`. Local missions work independently of both services.

**Sieć przy generowaniu.** Obecna paczka zawiera potrzebny zestaw wysokości. Przy nowych lokalizacjach Python pobiera brakujące pliki Terrarium przez `curl` z `s3.amazonaws.com/elevation-tiles-prod`. Biblioteki Leaflet, SunCalc, ikony i fonty są w `dist/`. Ich licencje oraz przypisania źródeł są wymienione w [credits.txt](../dist/credits.txt).

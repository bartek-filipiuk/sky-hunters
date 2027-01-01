# Profile horyzontu Sky Hunters

Osiem scen korzysta z gotowych profili pochodzących z [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) w formacie Terrarium. Szczegóły źródeł i wymagane oznaczenia znajdują się w [credits.txt](../../dist/assets/terrain/credits.txt) oraz w [dokumentacji projektu](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Kod gry nie musi łączyć się z serwerem wysokości.

## Powtarzanie obliczeń

Potrzebujesz Pythona 3.10+, NumPy, Pillow (dekodowanie danych wysokości) i curl. W głównym katalogu projektu uruchom

```sh
python3 scripts/terrain/terrain.py
python3 scripts/terrain/validate.py
```

Oba polecenia przyjmują opcjonalny argument z katalogiem wyjściowym. Skrypt pobiera kafelki przy pierwszym uruchomieniu i przechowuje ich kopie w katalogu tymczasowym systemu pod `sky-terrain/cache`. Nowe dane źródłowe mogą nieznacznie zmienić profile przy kolejnym pobraniu.

## Format

W `sites.json` każda misja zawiera po kolei identyfikator, opis szczytu, trzy przybliżone punkty obserwacji, poziom szczegółowości bliższego terenu i maksymalną odległość w metrach. Kolejność współrzędnych to szerokość i długość geograficzna WGS84.

W katalogu `dist/assets/terrain` każda misja ma plik `<id>.json`. Pole `target` zawiera nazwę, współrzędne oraz przybliżoną wysokość szczytu. Każdy punkt w `views` zawiera następujące dane.

- `name`, `lat`, `lon`, `alt` podają okolicę oraz współrzędne i wysokość obserwatora nad poziomem odniesienia modelu w metrach.
- `bearing` to azymut od obserwatora do szczytu. `distance` określa odległość po powierzchni Ziemi w metrach.
- `layers` zawiera sześć profili kątowych od najbliższego do najdalszego, każdy po 1800 próbek. Pierwsza próbka odpowiada północy, następne są rozmieszczone co 0,2° zgodnie z ruchem wskazówek zegara. Wartości podają maksymalną wysokość kątową w stopniach nad lokalnym poziomem w danym przedziale odległości. Możliwe są wartości ujemne. Podczas rysowania zacznij od najdalszego profilu.
- `distances` zawiera siedem granic sześciu przedziałów odległości w metrach.
- `targetLayer` to indeks warstwy zawierającej cel, liczony od zera. `angle` to wysokość kątowa tego profilu na azymucie szczytu, interpolowana liniowo między próbkami.

## Dokładność

Generator oblicza pozycję obserwatora 2,5 m nad modelem, stosuje interpolację biliniową wysokości oraz kulisty model Ziemi ze średnim promieniem 6 371 008,8 m. Pomija najbliższe otoczenie punktu, aby ograniczyć szum numeryczny. Model wysokości wygładza ostre wierzchołki. Krawędź masywu widziana od strony obserwatora może zasłaniać geodezyjny szczyt. Wysokości z różnych regionów mogą odnosić się do innych poziomów odniesienia. Uwzględniono rzeźbę terenu, bez gwarancji rzeczywistej widoczności ani dostępności. To syntetyczne panoramy do gry.

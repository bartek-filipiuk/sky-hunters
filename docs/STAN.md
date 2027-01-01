# Co mamy w Sky Hunters

[Start projektu](../README.md) · [Architektura](ARCHITEKTURA.md) · [Kierunek rozwoju](ROZWOJ.md)

## Jedna runda

Gracz chce uchwycić zjawisko na niebie dokładnie nad szczytem. Na globie znajduje misję. Na mapie porównuje trzy stanowiska z kierunkiem zjawiska. Może obejrzeć okolicę w panoramie. Dopiero po wejściu do wizjera ma 90 sekund i jedną migawkę. Wynik pokazuje cztery składowe, podpowiedź i powtórkę końcówki próby zestawioną ze wzorem.

Dwa największe atuty obecnej wersji to zejście z orbity aż do widoku z ziemi i szybka odpowiedź na pytanie „co poprawić w następnym kadrze?”. W kolejnych wersjach warto mierzyć, czy po tej informacji gracz sam uruchamia kolejną próbę.

## Zakres wdrożony

| Obszar | Co działa |
| --- | --- |
| Glob | Obracanie Ziemi, pinezki, karty misji, widok kinowy, dzienny oraz dzień i noc według zegara urządzenia. WebGL z awaryjnym Canvas 2D. |
| Mapa | Leaflet i OpenStreetMap, swobodne oglądanie świata, wybór A/B/C, linia i wycinek kierunku, lokalna warstwa rzeźby terenu. „Niebo teraz” korzysta z SunCalc. |
| Nawigacja | Kółko, gładzik, gest dwóch palców, klawisze +/− oraz przytrzymanie przycisku na ekranie. Oddalanie wraca przez te same warstwy. |
| Poziom ziemi | 24 panoramy z modelu wysokości. Nine panoramic photos at four locations, twelve reference photos and 36 generated city and landscape views. W swobodnej mapie świata dochodzą wyniki z Panoramax. |
| Wizjer | Obracanie kadru, zoom 0,7–3,2×, siatka, wskazówki, pauza, spacja i przycisk migawki. Pełnia, słońce, zorza oraz meteory. |
| Po rundzie | Do 10 000 pkt, próg 7 000, powtórka do czterech sekund i wzorcowe ujęcie. Zapis JPG o dłuższym boku 1920 px, lokalny album i rekordy. |
| Dwie osoby | Ten sam ekran, jedna misja, oddzielny wybór stanowiska i kolejno dwie próby. Gra porównuje wyniki. |

## MVP progression

Twenty locations each have three tracks. Account scores, online rankings and public simulation cards require the PostgreSQL service. The eight original mountain challenges are listed below. City sites, landscapes and third tracks are defined in dist/model.js. The first daily viewfinder entry reserves one attempt per UTC day. Training remains available.

| Challenge | Station | Zoom | Rule |
| --- | --- | --- | --- |
| Ślęża | B | 1.8× | Left third |
| Kirkjufell | A | 1.0× | Lower third |
| Matterhorn | C | 2.0× | Half-second window |
| Fudżi | A | 2.4× | Telephoto |
| Teide | B | 1.2× | Entire meteor trail |
| Rainier | C | 0.8× | Wide aurora |
| Kilimandżaro | C | 1.9× | Precision composition |
| Everest | B | 1.6× | No guide |

## Classic quests

The photo count below refers to panoramas. Locations without one have a separate reference photograph in the planner.

Poniższa tabela zdradza rozwiązania. Kolejność odpowiada `dist/model.js`. Azymuty i poziom zoomu przydają się przy powtarzaniu testu po zmianie kamery.

| Nr | ID | Cel | Zjawisko | Optymalne stanowisko | Azymut | Zoom | Zdjęcia |
| --- | --- | --- | --- | --- | ---: | ---: | ---: |
| 0 | `sleza` | Ślęża, Polska | Pełnia | A · Świątniki | 267,8° | 1,6× | 0 |
| 1 | `kirkjufell` | Kirkjufell, Islandia | Zorza | C · Dolina Kirkjufellsá | 8,5° | 1,3× | 0 |
| 2 | `matterhorn` | Matterhorn, Szwajcaria | Słońce | B · Gornergrat | 265,5° | 1,8× | 1 |
| 3 | `fuji` | Fudżi, Japonia | Pełnia | B · Hirano | 246,5° | 1,6× | 5 |
| 4 | `teide` | Teide, Hiszpania | Meteor | C · Montaña Rajada | 289,0° | 1,4× | 1 |
| 5 | `rainier` | Mount Rainier, USA | Słońce | A · Sunrise | 232,3° | 1,7× | 0 |
| 6 | `kilimanjaro` | Kilimandżaro, Tanzania | Pełnia | B · Obóz Shira 1 | 117,0° | 1,4× | 0 |
| 7 | `everest` | Mount Everest, Nepal | Meteor | A · Kala Patthar | 94,9° | 1,5× | 2 |

## Co jest rzeczywiste

- **Mapa i profil gór.** Ulice pochodzą z OpenStreetMap. Współrzędne punktów i wysokości terenu pozwalają wyznaczyć kierunek na szczyt. Na symulacjach roślinność, światło, niebo i detale są ilustracyjne.
- **Zdjęcia.** Panoramy z Wikimedia Commons i Panoramax pokazują otoczenie. Przykładowo droga pod Fudżi leży około 5,4 km od punktu A. Widok nad Gornergratem wykonano z powietrza. Każde zdjęcie ma własne źródło. Niektóre mają ograniczony zakres w pionie.
- **Czas.** „Niebo teraz” liczy pozycje dla bieżącego czasu w miejscu misji. Runda odtwarza zaprojektowane, przyspieszone przejścia. Pozycja zjawiska w rundzie nie jest prognozą astronomiczną.
- **Zdjęcie gracza.** Eksport JPG odtwarza scenę z wizjera. Fotografie użyte do eksploracji pozostają w oddzielnej warstwie gry.

## Granice obecnej wersji

Zdjęcia z mapy świata zależą od zasięgu usługi, dostępności serwerów i dozwolonych w kodzie licencji. W i S przechodzą między dostępnymi zdjęciami. Poza przygotowaną serią z Japonii sąsiedztwo jest szacowane po odległości. Możliwy jest przeskok do innej drogi. Gra nie służy do planowania bezpiecznej trasy w górach.

The album, guest records, achievements and XP stay in the browser. Account mode stores a separate set of new solo scores. Daily cards are reconstructible on the server from the saved simulation parameters. The service does not collect image files. See [operations and limits](BETA.md).

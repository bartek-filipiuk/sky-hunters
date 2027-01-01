# Co rozwijać dalej

[World Atlas roadmap](WORLD-ATLAS.md) · [Stan obecny](STAN.md) · [Testy](TESTY.md) · [Plan gry](../dist/plan.html)

Proponowana kolejność zakłada małe wydania. Każdy punkt można ocenić oddzielnie. Poniższe funkcje i mierniki są planem.

## 1. Sprawdź pierwsze zdjęcie i sterowanie

**Pierwsze zadanie dla Codexa.** Największym ryzykiem pierwszego kontaktu jest moment, w którym gracz zatrzymuje się między globem a wizjerem. Zrób test Ślęży na komputerze i telefonie. Daj pięciu osobom polecenie „zrób najlepsze zdjęcie nad Ślężą” i obserwuj bez podpowiedzi.

| Pytanie do obserwatora | Co zapisać |
| --- | --- |
| Gdzie gracz pierwszy raz utknął? | Ekran, urządzenie, ostatni gest, czy potrzebował wskazówki. |
| Czy zrobił zdjęcie? | Czas od otwarcia do migawki, wynik, przyczyna ewentualnego braku zdjęcia. |
| Czy zrozumiał podsumowanie? | Co własnymi słowami chce poprawić. |
| Czy zagrał ponownie? | Samodzielny start kolejnej próby, bez zachęty. |

Robocze kryterium z planu MVP to minimum cztery samodzielnie zrobione zdjęcia i trzy spontaniczne powtórki na pięć osób. To mały test użyteczności. Nie ma jeszcze danych o retencji.

```text
Zacznij od AGENTS.md i docs/TESTY.md. Odtwórz szybkie przybliżanie,
oddalanie oraz zatrzymanie gestu na granicy globu, mapy i panoramy.
Sprawdź też przytrzymanie +, brak zdjęć Panoramax i powrót z wizjera.
Jeśli potwierdzisz błąd, popraw najmniejszy odpowiedzialny fragment,
dodaj test regresji i pokaż sposób powtórzenia. Zachowaj wygląd oraz
reguły punktacji. Zaznacz, gdzie użyłeś prawdziwego dotyku.
```

## 2. Ułatw dodawanie misji

Wydziel konfigurację misji indeksowaną przez `id`. Przenieś `ideal`, `baseFov` i `zoomTarget` obok danej misji. Zapisuj stabilny `missionId` w nowych ujęciach. Stare albumy odczytuj z mapowaniem pierwotnych ośmiu indeksów. Najpierw przygotuj test migracji z przykładowym albumem.

**Odbiór.** Dodanie testowej dziewiątej misji nie wymaga poprawiania liczników w HTML i trzech równoległych tablic. Po przestawieniu kolejności stary kadr z Fudżi nadal ma podpis Fudżi. Wszystkie stare misje osiągają 10 000 pkt. Jeśli dodana misja była tymczasowa, usuń ją po teście.

## 3. Daj powód do powrotu jutro

The UTC daily mode, local reservation, training attempts and result card are implemented. The next test is whether players return the following day without a reminder. Verify comprehension of the single-attempt rule before considering a public competition.

## 4. Rozwijaj eksplorację zdjęć

Pierwsze usprawnienie to dobór następnego zdjęcia na podstawie sekwencji aparatu, odległości i kierunku drogi. Pokaż graczowi dystans do kolejnego kadru. Gdy najbliższa fotografia prowadzi na inną ulicę, zaproponuj powrót na mapę. Zachowaj lokalną serię Fudżi jako stały przykład testowy. Unikaj pobierania zbędnych panoram w tle.

**Odbiór.** Przejście do przodu i z powrotem wraca w to samo miejsce. Gracz wie, kiedy kończy się seria. Niedostępne zdjęcie nie blokuje wyjścia, a przeglądanie pozostaje bez wpływu na punktację.

## 5. Pojedynek przez link i pierwszy eksperyment komercyjny

The beta supports unverified score links, optional account-backed daily play and seven-day standings. The following roadmap is historical. The following proposal concerns a hosted competition.

Jeżeli testerzy sami wysyłają znajomym JPG, sprawdź asynchroniczne wyzwanie. Pierwszy gracz tworzy link do misji z wersją zasad i parametrami rundy. Drugi widzi wynik rywala po swojej próbie. Wspólne wyniki wymagają usługi przechowującej wyzwanie, ograniczenia liczby prób oraz serwerowej oceny na podstawie parametrów ujęcia. Samodzielne przeliczenie punktacji na serwerze pozostawia otwarty problem wiarygodności danych pochodzących z przeglądarki. Ustal czas ważności linku i zasady usuwania zdjęć przed wystawieniem prób publicznych.

Pierwszy test komercyjny może dotyczyć jednego regionu. Po zapisaniu udanego kadru pokaż dobrowolny odnośnik do sprawdzonych warsztatów fotograficznych w okolicy. Podpisz materiał partnerski, oddziel go od punktacji i zachowaj łatwą powtórkę rundy. Sprawdź zainteresowanie ofertą oraz to, czy gracze równie często podejmują drugą próbę. Zanim dodasz mapę ofert na całym świecie, zweryfikuj licencje, miejsca, koszt obsługi map i ruchu zdjęć.

## Pętla pracy przy każdym zadaniu

Wybierz jeden scenariusz, zapisz warunek zaliczenia, porównaj stan przed i po, uruchom odpowiednie testy oraz obejrzyj zmienione pliki. Aktualizuj [stan projektu](STAN.md) dopiero po wdrożeniu danej funkcji. Utrzymuj osobne zmiany kodu oraz dużych zestawów grafik, żeby łatwiej było przejrzeć i wycofać konkretną modyfikację.

# Stan narzędzi

Ewidencja narzędzi CNC: przyjęcia ze zdjęcia etykiety, wydania na maszyny, ostrzenie z protokołem PDF, zużycie i raport kosztów.
Działa w przeglądarce telefonu i komputera, także bez internetu.

**To repozytorium zawiera sam kod.** Dane są w telefonie i na prywatnym Dysku Google właściciela.

## Budowa

| Plik | Rola |
|---|---|
| `index.html`, `app.js` | widoki i obsługa |
| `logic.js` | obliczenia, raporty, układ arkusza |
| `zest.js` | treść i wygląd arkusza „Stan narzędzi - zestawienie” |
| `dysk.js` | pamięć telefonu i synchronizacja ze skryptem Google |
| `skrypt-google.txt` | skrypt Google Apps Script: baza, kopie, arkusz, odczyt etykiet |
| `sw.js`, `manifest.webmanifest` | praca bez internetu i ikona na telefonie |

## Dane

- Baza to jeden plik JSON w folderze „Stan narzędzi”. Telefon wysyła tylko zmienione wpisy, więc pusty telefon niczego nie kasuje.
- Każdego dnia ze zmianami powstaje kopia. Na Dysku zostaje ostatnich 90.
- Dostęp chroni klucz, który tworzy funkcja `start`. Klucz i kod połączenia nigdy nie trafiają do repozytorium.
- Etykiety odczytuje Google Gemini. Klucz API jest zapisany tylko w skrypcie Google. Model można zmienić właściwością skryptu `MODEL`.

## Arkusze

- Arkusz z danymi (zakładki Narzędzia, Operacje, Listy) dostaje tylko zmienione wiersze.
- „Stan narzędzi - zestawienie” skrypt tworzy sam przy pierwszej synchronizacji. Po każdej zmianie aplikacja przelicza zakładki, a skrypt rysuje od nowa tylko te, które się zmieniły. Wygląd poprawia się w `zest.js`, bez aktualizacji skryptu.

## Rozpoznawanie symboli

- `lookup` uznaje symbol za ten sam tylko przy zgodności znaków (bez kropek, myślników i odstępów) albo kodu kreskowego.
- `similar` podpowiada najbliższe symbole, gdy odczyt różni się o kilka znaków. Wybiera zawsze użytkownik, bo symbole różniące się jednym znakiem bywają innymi narzędziami.

- Kod kreskowy znany z kartoteki rozpoznaje sam telefon (`BarcodeDetector`, Chrome na Androidzie), bez wysyłania zdjęcia.
- Modele Gemini i poziom namysłu podaje `dysk.js`, skrypt ma tylko wartości domyślne.

## Zamówienia

- Ustawienia bazy trzymają: `dost` (dostawca dla symbolu), `lista` (dodane ręcznie), `zam` (zamówione pozycje), `zamNr` (numeracja ZAM/rok/miesiąc/nr).
- Przyjęcie dostawy samo zmniejsza zamówione ilości, od najstarszego zamówienia.
- Pola wyboru w zakładce „Do zamówienia” odczytuje otwarta aplikacja (operacja `klik`, co 90 s i przy każdej synchronizacji).

## Instalacja

1. **Settings > Pages**: Branch `main`, folder `/ (root)`, zapisz.
2. Otwórz adres strony i wykonaj **Pierwszą konfigurację** pokazaną w aplikacji.
3. Android (Chrome): menu ⋮ > **Dodaj do ekranu głównego**. iPhone (Safari): **Udostępnij** > **Do ekranu początkowego**.

Po każdej zmianie plików podnieś numer `V` w `sw.js`.

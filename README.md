# obraz od serca

Sklep z obrazami ze zdjęć AI. Po wybraniu stylu i rozmiaru klient porównuje dwie propozycje, dobiera ramę i składa zamówienie bez płatności online. Zamówienia trafiają do bazy SQLite.

## Wykorzystane technologie

- **React i CSS** – interfejs sklepu, kreatora i panelu administratora.
- **Next.js i Node.js** – obsługa stron i API sklepu.
- **TypeScript** – logika aplikacji w przeglądarce i na serwerze.
- **SQLite** – przechowywanie zamówień i ustawień sklepu.
- **Canvas API i Sharp** – nakładanie filtrów, kadrowanie i skalowanie zdjęć.
- **OpenRouter API** – generowanie obrazów za pomocą modeli AI.

## Uruchomienie

1. Pobierz [Node.js](https://nodejs.org/en/download) w wersji LTS (minimum 22.18.0). W systemie Windows wybierz instalator `.msi` i zostaw domyślne ustawienia. Razem z Node.js zainstaluje się npm.

2. Jeśli projekt jest w pliku ZIP, rozpakuj go. Otwórz terminal w folderze z plikiem `package.json`. W systemie Windows możesz wpisać `cmd` w pasku adresu tego folderu i nacisnąć Enter.

3. Sprawdź, czy obie komendy wyświetlają numery wersji.

   ```sh
   node -v
   npm -v
   ```

4. Zainstaluj zależności projektu, w tym Next.js i TypeScript.

   ```sh
   npm ci
   ```

5. Uruchom sklep i zostaw terminal otwarty.

   ```sh
   npm run dev
   ```

6. Gdy serwer się uruchomi, otwórz w przeglądarce adres podany w terminalu, zwykle [http://127.0.0.1:3000/](http://127.0.0.1:3000/).

Aby zatrzymać sklep, naciśnij `Ctrl+C` w terminalu. Przy kolejnym uruchomieniu wystarczy wpisać `npm run dev` w folderze projektu.

## USTAWIENIA PROJEKTU

w pliku `.env`:
- `ADMIN_PASSWORD`: hasło do panelu admin (domyślnie "admin")
- `OPENROUTER_API_KEY`: api key do obsługi płatnych modeli generujących zdjęcia

Po uruchomieniu projektu są dostępne 2 podstrony:
- Sklep http://127.0.0.1:3000/
- panel zamówień http://127.0.0.1:3000/admin

Baza zamówień znajduje się w `.local/orders.sqlite`.

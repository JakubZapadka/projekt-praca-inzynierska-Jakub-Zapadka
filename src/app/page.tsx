"use client";

import { useRef, useState } from "react";
import { Check, ChevronDown, Frame, ImagePlus, Menu, Palette, Upload, X } from "lucide-react";
import Brand from "@/Brand";
import Gallery from "@/Gallery";
import Creator from "@/Creator";
import { acceptedTypes, readPhoto, type Photo } from "@/photos";
import { dimensions, money, sizes } from "@/catalog";
import { styles, type CreatorStyle } from "@/styles";

const links = [
  ["jak-to-dziala", "Jak to działa"],
  ["style", "Style"],
  ["cennik", "Cennik"],
  ["faq", "FAQ"],
];
const steps = [
  {
    icon: ImagePlus,
    title: "Dodaj zdjęcie",
    text: "Wybierz portret, zdjęcie pupila lub widok z wakacji. Najlepiej sprawdzi się ostre, dobrze oświetlone zdjęcie.",
  },
  {
    icon: Palette,
    title: "Wybierz styl i rozmiar",
    text: "Wybierz akwarelę, obraz olejny, szkic lub pop-art. Ustaw rozmiar i orientację obrazu, a następnie porównaj dwie propozycje.",
  },
  {
    icon: Frame,
    title: "Dopasuj ramę",
    text: "Dobierz kolor ramy i sprawdź cenę. Gdy obraz będzie gotowy, zamów go bezpośrednio z podglądu.",
  },
];

const faq = [
  [
    "Jakie zdjęcie mogę dodać?",
    "Wybierz plik JPG, PNG lub WebP do 12 MB, do którego masz prawa. Im lepsza jakość zdjęcia, tym więcej szczegółów zachowasz na obrazie.",
  ],
  [
    "Czy podgląd jest darmowy?",
    "Tak, możesz bezpłatnie porównać obie propozycje. Zamówienie złożysz dopiero po wysłaniu formularza.",
  ],
  [
    "Czy mój obraz będzie wyglądał jak przykład?",
    "Przykłady w galerii powstały z pomocą AI. Efekt zależy od światła, kolorów i szczegółów Twojego zdjęcia. Przed zamówieniem zobaczysz dokładny kadr obrazu.",
  ],
  [
    "Co się dzieje z moim zdjęciem?",
    "Filtry lokalne przetwarzają zdjęcie w przeglądarce. W trybie AI zdjęcie i wpisany opis trafiają przez OpenRouter do dostawcy modelu. Opcja „Tylko tekst” również korzysta ze zdjęcia i wymaga opisu stylu. Po złożeniu zamówienia zapisujemy wybrany obraz i dane z formularza.",
  ],
  [
    "Jak wygląda płatność i dostawa?",
    "Formularz zapisuje zamówienie bez pobierania płatności. Sposób zapłaty, koszt i termin dostawy wymagają osobnego ustalenia ze sprzedawcą przez e-mail.",
  ],
];

function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header>
      <div
        className="container header-content"
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
      >
        <Brand />
        <nav id="menu" className={open ? "open" : ""} aria-label="Nawigacja">
          {links.map(([id, name]) => (
            <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>
              {name}
            </a>
          ))}
        </nav>
        <button
          className="menu-toggle circle"
          aria-controls="menu"
          aria-expanded={open}
          aria-label={open ? "Zamknij menu" : "Otwórz menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}

export default function Home() {
  const input = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [revision, setRevision] = useState(0);
  const [style, setStyle] = useState<CreatorStyle>(styles[0]);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function loadPhoto(file: File | string, chosen: CreatorStyle = styles[0]) {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      let photoFile: Blob;
      if (typeof file === "string") {
        const response = await fetch(file);
        if (!response.ok) throw new Error("Nie udało się pobrać zdjęcia.");
        photoFile = await response.blob();
      } else {
        photoFile = file;
      }
      const decoded = await readPhoto(photoFile);
      setStyle(chosen);
      setRevision((n) => n + 1);
      setPhoto(decoded);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nie udało się dodać zdjęcia.");
      if (!photo) document.querySelector(".hero")?.scrollIntoView();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Header />
      <main>
        <section
          className={`hero ${drag ? "drag" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrag(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            if (e.dataTransfer.files[0]) void loadPhoto(e.dataTransfer.files[0]);
          }}
        >
          <div className="scene">
            <img
              className="room"
              src="/portret.webp"
              width="1536"
              height="1024"
              alt="Akwarelowy portret golden retrievera w drewnianej ramie"
              fetchPriority="high"
            />
            <div className="polaroid">
              <img src="/pies.webp" width="800" height="800" alt="Zdjęcie szczeniaka przed zmianą stylu" />
              <span>Twoje zdjęcie</span>
              <svg viewBox="0 0 106 88" aria-hidden="true">
                <path d="M7 79C-2 42 17 9 61 19 92 26 74 52 56 41 36 29 66 3 98 11M80 1Q94 7 100 11L87 25" />
              </svg>
            </div>
          </div>
          <div className="container">
            <div className="intro">
              <h1>
                Zamień zdjęcie{" "}
                <em>
                  w dzieło sztuki
                  <svg viewBox="0 0 375 21" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M3 16C61 1 257-6 370 12 274 5 102 8 3 20Q-2 20 3 16" />
                  </svg>
                </em>
              </h1>
              <p>
                Wybierz styl i rozmiar obrazu, porównaj dwie propozycje i dopasuj ramę do swojego wnętrza.
              </p>
              <div className="hero-actions">
                <button className="btn primary" disabled={busy} onClick={() => input.current?.click()}>
                  <Upload size={21} />
                  {busy ? "Wczytywanie…" : "Dodaj zdjęcie"}
                </button>
                <div className="perks">
                  <span>
                    <Check /> Bezpłatny podgląd
                  </span>
                  <span>
                    <Check /> Bez rejestracji
                  </span>
                </div>
              </div>
              {!photo && error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              <input
                ref={input}
                hidden
                type="file"
                accept={acceptedTypes.join(",")}
                aria-label="Wybierz zdjęcie"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void loadPhoto(file, photo ? style : styles[0]);
                  e.target.value = "";
                }}
              />
            </div>
          </div>
          {drag && <div className="drop-layer">Upuść zdjęcie tutaj</div>}
        </section>

        <Gallery tryStyle={(s) => loadPhoto(`/style/${s.id}-foto.webp`, s)} />
        <section className="steps" id="jak-to-dziala">
          <div className="container section">
            <h2>Jak to działa?</h2>
            <ol>
              {steps.map(({ icon: Icon, title, text }, idx) => (
                <li key={title}>
                  <Icon aria-hidden="true" size={34} />
                  <h3>
                    {idx + 1}. {title}
                  </h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div className="container section details">
          <section id="cennik">
            <h2>Cennik</h2>
            <p>W cenie otrzymujesz wydruk i ramę w wybranym kolorze. Koszt dostawy ustalamy osobno.</p>
            <table>
              <thead>
                <tr>
                  <th>Rozmiar obrazu</th>
                  <th>Cena z ramą</th>
                </tr>
              </thead>
              <tbody>
                {sizes.map((size) => (
                  <tr key={size.id}>
                    <td>{dimensions(size, false)}</td>
                    <td>{money(size.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section id="faq">
            <h2>Częste pytania</h2>
            {faq.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question} <ChevronDown size={20} />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </section>
        </div>
      </main>
      <footer>
        <div className="container">
          <Brand />
          <a href="#style">Style obrazów</a>
          <a href="#faq">FAQ</a>
        </div>
      </footer>

      {photo && (
        <Creator
          key={revision}
          photo={photo}
          style={style}
          setStyle={setStyle}
          error={error}
          changePhoto={(file) => loadPhoto(file, style)}
          close={() => {
            setPhoto(null);
            setError("");
          }}
        />
      )}
    </>
  );
}

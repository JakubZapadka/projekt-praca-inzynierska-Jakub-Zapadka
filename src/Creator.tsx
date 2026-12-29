import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleCheck,
  ImagePlus,
  LoaderCircle,
  RotateCw,
  Sparkles,
} from "lucide-react";
import { dimensions, frames, money, printRatio, sizes, type Size } from "./catalog";
import { aiStyles, styles, type CreatorStyle } from "./styles";
import { acceptedTypes, type Photo } from "./photos";
import { useVariants } from "./useVariants";
import { useAi } from "./useAi";
import Modal from "./Modal";

interface CreatorProps {
  photo: Photo;
  style: CreatorStyle;
  setStyle: (style: CreatorStyle) => void;
  changePhoto: (file: File) => void;
  error: string;
  close: () => void;
}

export default function Creator({
  photo,
  style: selectedStyle,
  setStyle,
  error,
  close,
  changePhoto,
}: CreatorProps) {
  const [size, setSize] = useState<Size | null>(null);
  const [horizontal, setHorizontal] = useState(photo.width > photo.height);
  const [frame, setFrame] = useState(frames[0]);
  const [selection, setVariant] = useState(0);
  const [form, setForm] = useState(false);
  const [contact, setContact] = useState({ name: "", email: "", note: "" });
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [number, setNumber] = useState("");
  const ratio = size ? printRatio(size, horizontal) : photo.width / photo.height;
  const ai = useAi(photo, selectedStyle.id, size, horizontal);
  const aiMode = Boolean(ai.provider);
  const localStyle = selectedStyle.id === "text" ? styles[0] : selectedStyle;
  const style = aiMode ? selectedStyle : localStyle;
  const preview = useVariants(photo, localStyle.id, size && ai.provider === null ? ratio : null);
  const pair = aiMode ? ai.result?.images : preview?.pair;
  const variant = pair && !pair[selection] ? 1 - selection : selection;
  const chosen = pair?.[variant];
  const original = !size || (aiMode && !chosen);
  const display = original ? photo.source : chosen;
  const styleLabel = style.label + (aiMode ? " (AI)" : "");
  const price = size ? money(size.price) : `od ${money(sizes[0].price)}`;
  const format = size ? dimensions(size, horizontal) : "";

  function chooseSize(next: Size | null, landscape: boolean) {
    setSize(next);
    setHorizontal(landscape);
    if (next && printRatio(next, landscape) !== ratio) {
      setVariant(0);
      ai.clearError();
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !size || !chosen) return;
    setSending(true);
    setMessage("");
    try {
      const result = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...contact,
          style: style.id,
          source: aiMode ? "ai" : "local",
          variant,
          size: size.id,
          horizontal,
          frame: frame.id,
          image: chosen,
        }),
      });
      const response = await result.json();
      if (!result.ok) setMessage(response.error);
      else setNumber(response.number);
    } catch {
      setMessage("Nie udało się potwierdzić zamówienia. Sprawdź połączenie z serwerem.");
    } finally {
      setSending(false);
    }
  }

  if (number) {
    return (
      <Modal title="Zamówienie" close={close}>
        <div className="success">
          <CircleCheck size={52} />
          <h2>Zamówienie zapisane</h2>
          <p>
            Twój numer zamówienia to <strong>{number}</strong>.
          </p>
          <p>
            Kwota za obraz wynosi {price}. Płatność i dostawę ustalisz ze sprzedawcą przez e-mail. Nie
            pobraliśmy żadnej opłaty.
          </p>
          <button className="btn primary" onClick={close}>
            Wróć na stronę
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title={form ? "Zamówienie" : "Kreator obrazu"}
      close={() => {
        if (!sending) close();
      }}
    >
      <div className={aiMode && !form ? "creator ai-mode" : "creator"}>
        <div className="preview">
          {display ? (
            <figure>
              <div
                className={`framed ${frame.id}`}
                style={{ aspectRatio: ratio, width: `${Math.min(1, ratio) * 100}%` }}
              >
                <img
                  src={display}
                  alt={
                    original
                      ? "Zdjęcie wyjściowe"
                      : `${styleLabel}, ${style.variants[variant]}, rama ${frame.name.toLowerCase()}`
                  }
                />
              </div>
              <figcaption>
                {original && (
                  <strong>
                    Zdjęcie wyjściowe
                    <br />
                  </strong>
                )}
                {size && `${format} · ${frame.name.toLowerCase()} rama`}
              </figcaption>
            </figure>
          ) : preview?.error ? (
            <p className="error">{preview.error}</p>
          ) : (
            <p className="loading" role="status">
              <LoaderCircle size={28} />{" "}
              {ai.provider === undefined ? "Wczytywanie…" : "Przygotowuję dwie propozycje…"}
            </p>
          )}
        </div>
        {form ? (
          <form className="panel" onSubmit={send}>
            <button
              type="button"
              className="link back"
              disabled={sending}
              onClick={() => {
                setForm(false);
                setMessage("");
              }}
            >
              <ArrowLeft size={17} /> Wróć do podglądu
            </button>
            <h2>Twoje zamówienie</h2>
            <p>
              {styleLabel} · {style.variants[variant]} · {format} · Rama {frame.name.toLowerCase()}
            </p>
            <label>
              Imię i nazwisko
              <input
                autoComplete="name"
                name="name"
                value={contact.name}
                onChange={(e) => setContact({ ...contact, name: e.target.value })}
                minLength={2}
                maxLength={100}
                required
              />
            </label>
            <label>
              Adres e-mail
              <input
                autoComplete="email"
                name="email"
                value={contact.email}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
                type="email"
                maxLength={200}
                required
              />
            </label>
            <label>
              Uwagi (opcjonalnie)
              <textarea
                name="note"
                value={contact.note}
                onChange={(e) => setContact({ ...contact, note: e.target.value })}
                maxLength={500}
                rows={2}
              />
            </label>
            <p className="fine">
              Wybrany obraz i dane trafią do sprzedawcy. Płatność i dostawę ustalicie e-mailem. Wysłanie
              formularza nie pobiera pieniędzy.
            </p>
            {message && (
              <p role="alert" className="error">
                {message}
              </p>
            )}
            <div className="order-bar">
              <strong>{price}</strong>
              <button className="btn primary" disabled={sending}>
                {sending ? "Zapisywanie…" : "Złóż zamówienie"}
              </button>
            </div>
          </form>
        ) : (
          <div className="panel">
            <h2>Twój obraz</h2>
            <label className="change">
              <ImagePlus size={17} /> Zmień zdjęcie
              <input
                type="file"
                disabled={ai.loading}
                accept={acceptedTypes.join(",")}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) changePhoto(file);
                  event.target.value = "";
                }}
              />
            </label>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <fieldset disabled={ai.loading}>
              <legend>Styl</legend>
              <div className="choices styles">
                {(aiMode ? aiStyles : styles).map((s) => (
                  <button
                    key={s.id}
                    aria-pressed={s === style}
                    onClick={() => {
                      setStyle(s);
                      ai.clearError();
                      setVariant(0);
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset disabled={ai.loading}>
              <legend>Wybierz rozmiar</legend>
              <div className="choices sizes">
                {sizes.map((s) => (
                  <button key={s.id} aria-pressed={s === size} onClick={() => chooseSize(s, horizontal)}>
                    {dimensions(s, horizontal)}
                  </button>
                ))}
                <button
                  title="Obróć format obrazu"
                  aria-label="Obróć format obrazu"
                  onClick={() => chooseSize(size, !horizontal)}
                >
                  <RotateCw size={17} />
                </button>
              </div>
            </fieldset>
            {aiMode && (
              <div className="ai-input">
                <label>
                  Opis obrazu <span>{ai.promptRequired ? "(wymagany)" : "(opcjonalnie)"}</span>
                  <textarea
                    required={ai.promptRequired}
                    maxLength={500}
                    rows={2}
                    placeholder={
                      ai.promptRequired
                        ? "Np. Zamień zdjęcie w plakat w stylu retro, w odcieniach zieleni."
                        : "Np. W tle dodaj łąkę i ciepłe światło zachodu słońca."
                    }
                    value={ai.prompt}
                    disabled={ai.loading}
                    onChange={(e) => ai.setPrompt(e.target.value)}
                  />
                </label>
                <button
                  className="btn generate"
                  disabled={!size || ai.missingPrompt || ai.loading}
                  onClick={() => {
                    setVariant(0);
                    void ai.generate();
                  }}
                >
                  {ai.loading ? (
                    <>
                      <LoaderCircle size={18} /> Tworzę obrazy…
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} />
                      {chosen ? "Generuj 2 nowe obrazy" : "Generuj 2 obrazy"}
                    </>
                  )}
                </button>
                {ai.loading && (
                  <p className="fine" role="status">
                    Zostaw okno otwarte do zakończenia generowania.
                  </p>
                )}
                {!ai.loading && ai.error && (
                  <p className="error" role="alert">
                    {ai.error}
                  </p>
                )}
                {!ai.loading && !ai.error && ai.result?.warning && (
                  <p className="fine" role="status">
                    Dostępna jest jedna propozycja. {ai.result.warning}
                  </p>
                )}
                {!ai.loading && chosen && ai.result?.prompt !== ai.prompt.trim() && (
                  <p className="fine">
                    Nowy opis zostanie użyty dopiero przy kolejnym generowaniu. Zamawiasz widoczny obraz.
                  </p>
                )}
              </div>
            )}
            {size && (ai.provider === null || pair) && (
              <fieldset disabled={ai.loading}>
                <legend>Wybierz propozycję</legend>
                <div className="choices variants">
                  {style.variants.map((name, i) =>
                    aiMode && !pair?.[i] ? null : (
                      <button key={name} onClick={() => setVariant(i)} aria-pressed={i === variant}>
                        {pair?.[i] ? <img src={pair[i]} alt="" /> : <span />}
                        {name} {i === variant && <Check size={16} />}
                      </button>
                    ),
                  )}
                </div>
              </fieldset>
            )}
            <fieldset>
              <legend>Kolor ramy</legend>
              <div className="choices frames">
                {frames.map((f) => (
                  <button key={f.id} onClick={() => setFrame(f)} aria-pressed={f === frame}>
                    <span style={{ background: f.color }} />
                    {f.name}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="order-bar">
              <strong>{price}</strong>
              <button
                className="btn primary"
                disabled={!size || !chosen || ai.loading}
                onClick={() => setForm(true)}
              >
                Zamów ten obraz <ArrowRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

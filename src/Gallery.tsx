import { ArrowUpRight, ChevronsLeftRight, MoveHorizontal } from "lucide-react";
import { useState } from "react";
import { styles, type ArtStyle } from "./styles";

function Comparison({ style, tryStyle }: { style: ArtStyle; tryStyle: (style: ArtStyle) => void }) {
  const [split, setSplit] = useState(38);
  return (
    <article>
      <div className="compare">
        <img src={`/style/${style.id}-obraz.webp`} alt={`${style.subject} – ${style.label}`} />
        <img
          src={`/style/${style.id}-foto.webp`}
          alt={`${style.subject} – zdjęcie`}
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        />
        <div className="divider" style={{ left: `${split}%` }}>
          <span>
            <ChevronsLeftRight size={20} />
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={split}
          aria-label={`Porównaj zdjęcie i obraz – ${style.label}`}
          aria-valuetext={`Zdjęcie ${split}%, obraz ${100 - split}%`}
          onChange={(e) => setSplit(e.target.valueAsNumber)}
        />
      </div>
      <button
        className="gallery-link"
        onClick={() => tryStyle(style)}
        aria-label={`Wypróbuj styl na przykładowym zdjęciu – ${style.label}`}
      >
        {style.label} <ArrowUpRight size={20} />
      </button>
    </article>
  );
}

export default function Gallery({ tryStyle }: { tryStyle: (style: ArtStyle) => void }) {
  return (
    <section className="container section gallery" id="style">
      <div className="section-title">
        <h2>Wybierz swój styl</h2>
        <p>
          <MoveHorizontal size={20} /> Przesuń suwak, żeby porównać
        </p>
      </div>
      <div className="gallery-grid">
        {styles.map((s) => (
          <Comparison key={s.id} style={s} tryStyle={tryStyle} />
        ))}
      </div>
      <p className="fine">
        Inspiracje z oryginalnej galerii AI. Kliknij nazwę stylu, żeby otworzyć to zdjęcie w kreatorze.
      </p>
    </section>
  );
}

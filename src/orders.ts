import { dimensions, frames, printRatio, sizes } from "./catalog.ts";
import { aiStyles, styles } from "./styles.ts";

export const statuses = ["Nowe", "W realizacji", "Zrealizowane", "Anulowane"] as const;
export type Status = (typeof statuses)[number];

export interface OrderDetails {
  name: string;
  email: string;
  note: string;
  style: string;
  variant: string;
  size: string;
  frame: string;
  price: number;
}

export interface Order extends OrderDetails {
  number: string;
  created: string;
  status: Status;
  thumbnail: string;
}

export function parseOrder(input: Record<string, unknown>) {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const note = typeof input.note === "string" ? input.note.trim() : "";
  const frame = frames.find((f) => f.id === input.frame);
  const size = sizes.find((s) => s.id === input.size);
  const style = (input.source === "ai" ? aiStyles : styles).find((s) => s.id === input.style);
  const { variant, horizontal, image } = input;
  if (
    name.length < 2 ||
    name.length > 100 ||
    email.length > 200 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    note.length > 500
  )
    throw new Error("Sprawdź imię i nazwisko, e-mail oraz długość uwag.");
  if (!frame || !size || !style || typeof horizontal !== "boolean" || (variant !== 0 && variant !== 1))
    throw new Error("Wybierz rozmiar, ramę, styl i jedną z dwóch propozycji.");
  const prefix = "data:image/jpeg;base64,";
  if (typeof image !== "string" || !image.startsWith(prefix) || image.length > 6_000_000)
    throw new Error("Brak poprawnego obrazu lub za duży plik.");
  const record = {
    name,
    email,
    note,
    frame: frame.name,
    size: dimensions(size, horizontal),
    style: input.source === "ai" ? style.label + " (AI)" : style.label,
    variant: style.variants[variant],
    price: size.price,
  };
  return {
    record,
    jpeg: image.slice(prefix.length),
    ratio: printRatio(size, horizontal),
  };
}

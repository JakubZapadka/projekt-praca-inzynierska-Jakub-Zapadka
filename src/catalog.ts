export const sizes = [
  { id: "30x30", width: 30, height: 30, price: 11399 },
  { id: "30x42", width: 30, height: 42, price: 15299 },
  { id: "50x70", width: 50, height: 70, price: 23299 },
];

export const frames = [
  { id: "oak", name: "Drewniana", color: "#bf905e" },
  { id: "black", name: "Czarna", color: "#2b2926" },
  { id: "white", name: "Biała", color: "#fafaf7" },
];

export type Size = (typeof sizes)[number];

const currency = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });
export function money(grosze: number) {
  return currency.format(grosze / 100);
}

export function dimensions(size: Size, horizontal: boolean) {
  const { width, height } = size;
  return horizontal ? `${height} × ${width} cm` : `${width} × ${height} cm`;
}

export function printRatio(size: Size, horizontal: boolean) {
  return horizontal ? size.height / size.width : size.width / size.height;
}

export function centerCrop(width: number, height: number, ratio: number) {
  const w = Math.max(1, Math.min(width, Math.round(height * ratio)));
  const h = Math.max(1, Math.min(height, Math.round(width / ratio)));
  return { left: Math.floor((width - w) / 2), top: Math.floor((height - h) / 2), width: w, height: h };
}

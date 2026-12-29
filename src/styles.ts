export const styles = [
  { id: "akwarela", label: "Akwarela", subject: "Para młoda w parku", variants: ["Pastelowa", "Nasycona"] },
  {
    id: "olej",
    label: "Obraz olejny",
    subject: "Rynek w Krakowie zimą",
    variants: ["Złocisty", "Kontrastowy"],
  },
  { id: "szkic", label: "Szkic", subject: "Nauczycielka z uczennicą", variants: ["Ołówek", "Węgiel"] },
  { id: "popart", label: "Pop-art", subject: "Ziewający kot", variants: ["Słoneczny", "Neonowy"] },
] as const;

export const aiStyles = [
  ...styles,
  { id: "text", label: "Tylko tekst", variants: ["Wersja 1", "Wersja 2"] },
] as const;

export type ArtStyle = (typeof styles)[number];
export type CreatorStyle = (typeof aiStyles)[number];
export type StyleId = ArtStyle["id"];

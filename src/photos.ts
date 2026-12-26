export type Photo = {
  source: string;
  width: number;
  height: number;
};

export const acceptedTypes = ["image/jpeg", "image/png", "image/webp"];
const maxBytes = 12 * 1024 * 1024;

export async function readPhoto(file: Blob): Promise<Photo> {
  if (!acceptedTypes.includes(file.type)) throw new Error("Wybierz zdjęcie w formacie JPG, PNG lub WebP.");
  if (file.size > maxBytes) throw new Error("Zdjęcie jest za duże. Maksymalny rozmiar to 12 MB.");
  const src = URL.createObjectURL(file);
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
    const scale = Math.min(1, 1500 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);
    return { source: canvas.toDataURL("image/jpeg", 0.96), width, height };
  } catch {
    throw new Error("Nie udało się odczytać zdjęcia. Spróbuj wybrać inny plik.");
  } finally {
    URL.revokeObjectURL(src);
  }
}

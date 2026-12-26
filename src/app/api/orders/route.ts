import { parseOrder, statuses } from "../../../orders.ts";
import {
  authorized,
  changeStatus,
  listOrders,
  pictureFor,
  preparePicture,
  saveOrder,
} from "../../../server.ts";

export const runtime = "nodejs";

const privateHeaders = { "Cache-Control": "no-store" };
const fail = (error: string, status = 400) => Response.json({ error }, { status, headers: privateHeaders });

async function requestData(request: Request, limit: number) {
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    Number(request.headers.get("content-length")) > limit
  )
    return null;
  const text = await request.text();
  if (text.length > limit) return null;
  try {
    const input = JSON.parse(text);
    return input && typeof input === "object" && !Array.isArray(input) ? input : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const input = await requestData(request, 6_010_000);
  if (!input) return fail("Nieprawidłowy formularz lub za duży plik.");
  let order, image;
  try {
    order = parseOrder(input);
    image = await preparePicture(order.jpeg, order.ratio);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Sprawdź dane zamówienia.");
  }
  try {
    const number = saveOrder(order.record, image);
    return Response.json({ number }, { status: 201 });
  } catch {
    return fail("Nie udało się zapisać zamówienia. Spróbuj ponownie.", 500);
  }
}

export function GET(request: Request) {
  if (!authorized(request)) return fail("Podaj poprawne hasło do panelu.", 401);
  const number = new URL(request.url).searchParams.get("image");
  if (!number) return Response.json(listOrders(), { headers: privateHeaders });
  const image = pictureFor(number);
  if (!image) return fail("Brak obrazu.", 404);
  return new Response(image, { headers: { ...privateHeaders, "Content-Type": "image/jpeg" } });
}

export async function PATCH(request: Request) {
  if (!authorized(request)) return fail("Podaj poprawne hasło do panelu.", 401);
  const input = await requestData(request, 512);
  if (typeof input?.number !== "string" || !statuses.includes(input.status))
    return fail("Sprawdź numer i status.");
  if (!changeStatus(input.number, input.status)) return fail("Brak zamówienia.", 404);
  return Response.json({ status: input.status });
}

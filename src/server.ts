import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, timingSafeEqual } from "node:crypto";
import sharp from "sharp";
import { centerCrop } from "./catalog.ts";
import type { OrderDetails, Status } from "./orders.ts";
import { findModel, models } from "./models.ts";

const directory = process.env.SHOP_DATA_DIR || join(process.cwd(), ".local");
let connection: DatabaseSync | undefined;

function db() {
  if (connection) return connection;
  mkdirSync(directory, { recursive: true });
  const sqlite = new DatabaseSync(
    process.env.NODE_ENV === "test" ? ":memory:" : join(directory, "orders.sqlite"),
  );
  sqlite.exec(`CREATE TABLE IF NOT EXISTS orders (
    number TEXT PRIMARY KEY, created TEXT NOT NULL, status TEXT NOT NULL,
    name TEXT NOT NULL, email TEXT NOT NULL, note TEXT NOT NULL,
    style TEXT NOT NULL, variant TEXT NOT NULL, size TEXT NOT NULL,
    frame TEXT NOT NULL, price INTEGER NOT NULL, thumbnail TEXT NOT NULL, picture BLOB NOT NULL
  )`);
  sqlite.exec("CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL)");
  connection = sqlite;
  return sqlite;
}

export function getModel() {
  const row = db().prepare("SELECT value FROM settings WHERE name = 'model'").get();
  return findModel(row?.value) ?? models[0];
}

export function saveModel(model: string) {
  db().prepare("INSERT OR REPLACE INTO settings (name, value) VALUES ('model', ?)").run(model);
}

export function authorized(request: Request) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  const actual = Buffer.from(request.headers.get("authorization") || "");
  const expected = Buffer.from("Bearer " + encodeURIComponent(password));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function preparePicture(jpeg: string, ratio: number) {
  try {
    const source = sharp(Buffer.from(jpeg, "base64"), { limitInputPixels: 2560 * 2560 });
    const { width, height, format } = await source.metadata();
    if (format !== "jpeg" || width > 2560 || height > 2560) throw new Error();
    const picture = await source
      .extract(centerCrop(width, height, ratio))
      .jpeg({ quality: 96 })
      .toBuffer();
    const small = await sharp(picture)
      .resize({ width: 200, height: 200, fit: "inside", withoutEnlargement: true })
      .jpeg()
      .toBuffer();
    return { picture, thumbnail: "data:image/jpeg;base64," + small.toString("base64") };
  } catch {
    throw new Error("Nie udało się odczytać obrazu. Wybierz inne zdjęcie.");
  }
}

export function saveOrder(order: OrderDetails, image: { thumbnail: string; picture: Buffer }) {
  const number = "OOS-" + randomBytes(5).toString("hex").toUpperCase();
  const created = new Date().toISOString();
  const insert = db().prepare(`
    INSERT INTO orders (number, created, status, name, email, note, style, variant, size, frame, price, thumbnail, picture)
    VALUES (@number, @created, 'Nowe', @name, @email, @note, @style, @variant, @size, @frame, @price, @thumbnail, @picture)
  `);
  insert.run({ number, created, ...order, ...image });
  return number;
}

export function listOrders() {
  return db()
    .prepare(
      `SELECT number,created,status,name,email,note,style,variant,size,frame,price,thumbnail
    FROM orders ORDER BY created DESC`,
    )
    .all();
}

export function pictureFor(number: string) {
  const row = db().prepare("SELECT picture FROM orders WHERE number = ?").get(number);
  return row?.picture as Uint8Array<ArrayBuffer> | undefined;
}

export function changeStatus(number: string, status: Status) {
  return db().prepare("UPDATE orders SET status = ? WHERE number = ?").run(status, number).changes;
}

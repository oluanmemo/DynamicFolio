import { readFile } from "node:fs/promises";
import published from "../../catalog/commercial.json";
import { selectWorks, type Work } from "../lib/commercial";
import CommercialGallery from "./CommercialGallery";

export default async function CommercialSection() {
  const preview = process.env.NODE_ENV === "development" && process.env.COMMERCIAL_PREVIEW === "1";
  const works = preview
    ? selectWorks(JSON.parse(await readFile(".commercial/catalog.json", "utf8")), true)
    : (published as Work[]);
  return works.length ? <CommercialGallery works={works} preview={preview} /> : null;
}

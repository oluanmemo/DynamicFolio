import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { original, selectWorks, validate } from "../app/lib/commercial.ts";

const privatePath = ".commercial/catalog.json";
const publicPath = "catalog/commercial.json";

export function merge(entries, text) {
  validate(entries);
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const added = [],
    rejected = [];
  const urls = text.match(/https?:\/\/[^\s"'<>,\\]+/gi) ?? [];
  for (const url of urls) {
    const source = original(url.replace(/[).;\]]+$/, ""));
    if (!source) {
      rejected.push(url);
      continue;
    }
    if (byId.has(source.id)) continue;
    const entry = {
      provider: "tiktok",
      ...source,
      importedAt: new Date().toISOString(),
      title: "",
      thumbnail: "",
      checkedAt: "",
      cover: "",
      brand: "",
      role: "",
      curation: "pending",
      permission: "pending",
      featured: false,
      order: null,
    };
    byId.set(source.id, entry);
    added.push(entry);
  }
  if (!urls.length || rejected.length === urls.length)
    throw Error("Nenhum link original de vídeo reconhecido.");
  return {
    all: [...byId.values()],
    added,
    rejected,
    duplicates: urls.length - added.length - rejected.length,
  };
}

export async function enrich(entry, request = fetch) {
  const response = await request("https://www.tiktok.com/oembed?url=" + encodeURIComponent(entry.url), {
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  });
  if (!response.ok) throw Error("HTTP " + response.status);
  const data = await response.json();
  if (data.type !== "video" || (data.embed_product_id && String(data.embed_product_id) !== entry.id))
    throw Error("Resposta inesperada");
  if (!entry.title && typeof data.title === "string") entry.title = data.title;
  if (typeof data.thumbnail_url === "string" && data.thumbnail_url.startsWith("https://"))
    entry.thumbnail = data.thumbnail_url;
  entry.checkedAt = new Date().toISOString();
}

async function save(path, data) {
  const tmp = path + "." + process.pid + ".tmp";
  await writeFile(tmp, JSON.stringify(data, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  await rename(tmp, path);
}

async function main([action, input, ...flags]) {
  await mkdir(".commercial", { recursive: true, mode: 0o700 });
  const entries = await readFile(privatePath, "utf8")
    .then(JSON.parse)
    .catch((error) => {
      if (error.code === "ENOENT" && action === "import") return [];
      throw error;
    });
  validate(entries);
  if (action === "select") {
    const works = selectWorks(entries);
    const covers = new Set(await readdir("public/commercial").catch((error) => {
      if (error.code === "ENOENT") return [];
      throw error;
    }));
    for (const work of works) {
      const file = work.id + ".webp";
      if (!work.cover && covers.has(file)) work.cover = "/commercial/" + file;
    }
    const previous = JSON.parse(await readFile(publicPath, "utf8"));
    if (previous.some((w) => !entries.some((e) => e.id === w.id)))
      throw Error("O catálogo local está incompleto. Restaure seu backup antes de selecionar.");
    await save(publicPath, works);
    console.log(works.length, "selecionados em", publicPath);
    return;
  }
  let all = entries,
    queue;
  if (action === "import" && input) {
    const result = merge(entries, await readFile(input, "utf8"));
    all = result.all;
    queue = flags.includes("--offline") ? [] : result.added;
    console.log(
      result.added.length,
      "novos,",
      result.duplicates,
      "repetidos,",
      result.rejected.length,
      "inválidos ou encurtados.",
    );
    if (result.rejected.length)
      await save(
        ".commercial/rejected.json",
        result.rejected.map((url) => url.split(/[?#]/)[0]),
      );
  } else if (action === "retry") {
    queue = entries.filter((e) => !e.checkedAt);
  } else throw Error("Use import arquivo [--offline], retry ou select");
  for (const entry of queue) {
    try {
      await enrich(entry);
    } catch (error) {
      console.warn(entry.id, error.message);
      if (!/^HTTP (400|404|410)$/.test(error.message)) break;
    }
    await delay(1000);
  }
  validate(all);
  await save(privatePath, all);
  console.log(
    privatePath,
    all.length,
    "registros,",
    all.filter((e) => !e.checkedAt).length,
    "sem consulta concluída.",
  );
}

if (import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });

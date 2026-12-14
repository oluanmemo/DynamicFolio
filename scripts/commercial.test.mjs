import test from "node:test";
import assert from "node:assert/strict";
import { merge, enrich } from "./commercial.mjs";
import { selectWorks } from "../app/lib/commercial.ts";

// Example URLs from TikTok's Embed Videos and Display API documentation.
const example = "https://www.tiktok.com/@scout2015/video/6718335390845095173";
const second = "https://www.tiktok.com/@user_id/video/7080213458555737986";

test("normalize URLs, keep string IDs and ignore other domains", () => {
  const result = merge(
    [],
    JSON.stringify([
      example + "?lang=pt",
      example + "/",
      example.replace("www.", "m."),
      example.replace("tiktok.com", "example.org"),
    ]),
  );
  assert.equal(result.added[0].url, example);
  assert.equal(result.added[0].id, "6718335390845095173");
  assert.equal(result.duplicates, 2);
  assert.equal(result.rejected.length, 1);
  assert.throws(() => merge([], "[]"));
});

test("duplicate imports preserve edits, only consented approved items reach public data", () => {
  const [entry] = merge([], example).all;
  assert.deepEqual(selectWorks([entry]), []);
  Object.assign(entry, { brand: "QA", curation: "approved", role: "editing", title: "QA", order: 2 });
  const before = structuredClone(entry);
  const list = merge([entry], example + "\n" + second).all;
  assert.deepEqual(list[0], before);
  assert.equal(selectWorks(list, true).length, 2);
  assert.deepEqual(selectWorks(list), []);
  entry.permission = "granted";
  assert.equal(selectWorks(list)[0].brand, "QA");
  assert.ok(!("thumbnail" in selectWorks(list)[0]));
  Object.assign(list[1], { permission: "granted", curation: "approved", featured: true });
  assert.equal(selectWorks(list)[0].url, second);
  entry.curation = "hidden";
  list[1].permission = "denied";
  assert.deepEqual(selectWorks(list, true), []);
  assert.throws(() => selectWorks([entry, entry]));
});

test("unavailable posts keep previous metadata, oEmbed cannot replace curated fields", async () => {
  const [entry] = merge([], example).all;
  entry.title = "QA";
  const before = structuredClone(entry);
  await assert.rejects(enrich(entry, async () => new Response(null, { status: 404 })));
  assert.deepEqual(entry, before);
  await enrich(entry, async () =>
    Response.json({ type: "video", title: "changed", thumbnail_url: "https://example.org/image" }),
  );
  assert.equal(entry.title, "QA");
  assert.equal(entry.cover, "");
  assert.ok(entry.checkedAt);
});

test("selection preserves localized titles, highlights and editorial order on repeat imports", () => {
  const entries = merge([], [example, second].join("\n")).all;
  entries.forEach((e, i) => Object.assign(e, {
    title: "Peça " + i, titleEn: "Work " + i, featured: i === 1,
    order: i + 1, role: "capture_editing", permission: "granted", curation: "approved",
  }));
  const {all} = merge(entries, second);
  const selected = selectWorks(all);
  assert.equal(selected[0].titleEn, "Work 1");
  assert.equal(selected[0].role, "capture_editing");
  assert.equal(selected[1].title, "Peça 0");
  assert.equal(selected.length, 2);
});

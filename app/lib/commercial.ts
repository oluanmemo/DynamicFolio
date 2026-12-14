export type Work = {
  provider: "tiktok";
  id: string;
  url: string;
  author: string;
  title: string;
  titleEn?: string;
  cover: string;
  brand: string;
  role: "capture" | "capture_editing" | "editing" | "full" | "";
  featured: boolean;
  order: number | null;
};

export type Entry = Work & {
  importedAt: string;
  thumbnail: string;
  checkedAt: string;
  curation: "pending" | "approved" | "hidden";
  permission: "pending" | "granted" | "denied";
};

export function original(input: string) {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  if (
    url.protocol !== "https:" ||
    !["www.tiktok.com", "tiktok.com", "m.tiktok.com"].includes(url.host) ||
    url.username ||
    url.password
  )
    return null;
  const match = url.pathname.match(/^\/(@[\w.]{1,24})\/video\/(\d{15,20})\/?$/);
  if (!match) return null;
  const [, author, id] = match;
  return { author, id, url: `https://www.tiktok.com/${author}/video/${id}` };
}

export function validate(entries: Entry[]) {
  const ids = new Set<string>();
  for (const e of entries) {
    const source = original(e.url);
    if (
      !source ||
      source.id !== e.id ||
      source.author !== e.author ||
      source.url !== e.url ||
      e.provider !== "tiktok" ||
      ids.has(e.id) ||
      !["pending", "approved", "hidden"].includes(e.curation) ||
      !["pending", "granted", "denied"].includes(e.permission) ||
      !["", "capture", "capture_editing", "editing", "full"].includes(e.role) ||
      typeof e.featured !== "boolean" ||
      !(e.order === null || Number.isFinite(e.order)) ||
      ![e.title, e.titleEn ?? "", e.brand, e.cover, e.thumbnail, e.checkedAt, e.importedAt].every(
        (v) => typeof v === "string",
      ) ||
      (e.cover && !/^\/commercial\/[\w-]+\.(webp|png|jpe?g|avif)$/i.test(e.cover))
    ) {
      throw new Error(`Registro inválido ou repetido: ${e.id}`);
    }
    ids.add(e.id);
  }
}

export function selectWorks(entries: Entry[], preview = false): Work[] {
  validate(entries);
  return entries
    .filter((e) =>
      preview
        ? e.curation !== "hidden" && e.permission !== "denied"
        : e.curation === "approved" && e.permission === "granted",
    )
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        (a.order ?? Infinity) - (b.order ?? Infinity) ||
        b.importedAt.localeCompare(a.importedAt),
    )
    .map(({ provider, id, url, author, title, titleEn, cover, brand, role, featured, order }) => ({
      provider,
      id,
      url,
      author,
      title,
      ...(titleEn ? { titleEn } : {}),
      cover,
      brand,
      role,
      featured,
      order,
    }));
}

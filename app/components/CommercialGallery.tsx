"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, Star, X } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import type { Work } from "../lib/commercial";
import { trackEvent } from "../lib/analytics";
import base from "./SelectedEdits.module.css";
import styles from "./CommercialGallery.module.css";

const brandLogos = new Map([
  ["Vinko", "vinko.jpg"],
  ["MollyCook", "mollycook.webp"],
  ["DDPAI", "ddpai.svg"],
  ["AKASO", "akaso.png"],
  ["70mai", "70mai.svg"],
]);

function BrandMark({ brand }: { brand: string }) {
  const [failed, setFailed] = useState(false);
  const file = brandLogos.get(brand);
  if (!file || failed) return <span>{brand}</span>;
  return (
    <span className={styles.brandMark} data-brand={brand}>
      <Image
        src={`/brands/${file}`}
        alt=""
        width={140}
        height={48}
        unoptimized
        onError={() => setFailed(true)}
      />
    </span>
  );
}

function workTitle(work: Work, pt: boolean) {
  return (!pt && work.titleEn) || work.title || work.brand || work.author;
}
const roles = {
  capture_editing: ["Captação e edição", "Filming and editing"],
  capture: ["Captação", "Camera"],
  editing: ["Edição", "Editing"],
  full: ["Produção completa", "Full production"],
};

function Card({
  work,
  copy,
  open,
  number,
}: {
  work: Work;
  number: number;
  copy: boolean;
  open: () => void;
}) {
  const { lang } = useLanguage();
  const [failed, setFailed] = useState(false);
  const title = workTitle(work, lang === "pt");
  const role = work.role && roles[work.role][lang === "pt" ? 0 : 1];
  return (
    <button
      className={styles.card}
      tabIndex={copy ? -1 : 0}
      onClick={open}
      aria-label={`${lang === "pt" ? "Assistir" : "Watch"} · ${title} · ${work.author} · ${number}`}
    >
      <span className={styles.art} aria-hidden="true">
        {String(number).padStart(2, "0")}
      </span>
      {work.cover && !failed && (
        <Image
          width={480}
          height={640}
          loading="lazy"
          unoptimized
          src={work.cover}
          alt=""
          draggable={false}
          onError={() => setFailed(true)}
        />
      )}
      <span className={styles.overlay}>
        <span className={styles.mark}>
          <Play size={15} fill="currentColor" />
        </span>
        {work.featured && <Star className={styles.star} size={16} fill="currentColor" />}
        <strong title={title}>{title}</strong>
        <small>
          {work.brand || work.author}
          {role && <span className={styles.role}> · {role}</span>}
        </small>
      </span>
    </button>
  );
}

function Row({
  items,
  index,
  rows,
  paused,
  open,
}: {
  items: Work[];
  index: number;
  rows: number;
  paused: boolean;
  open: (work: Work) => void;
}) {
  const { lang } = useLanguage();
  const rail = useRef<HTMLDivElement>(null);
  const copies = 2; // One original set and a short extension for the seamless loop.
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const el = rail.current!;
    const media = matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (min-width: 901px)",
    );
    let visible = false,
      frame = 0,
      last = 0,
      fraction = 0;
    function tick(now: number) {
      const distance = Math.min(50, now - last) * 0.022;
      last = now;
      const cycle = el.firstElementChild!.getBoundingClientRect().width;
      if (cycle) {
        const x = (el.scrollLeft + fraction + (index % 2 ? -distance : distance) + cycle) % cycle;
        el.scrollLeft = x;
        fraction = x - el.scrollLeft;
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (
        !paused &&
        visible &&
        el.scrollWidth > el.clientWidth &&
        media.matches &&
        !el.matches(":hover, :focus-within")
      ) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(el);
    const resize = new ResizeObserver(() => setOverflow(el.scrollWidth > el.clientWidth));
    resize.observe(el);
    resize.observe(el.lastElementChild!);
    const events = ["mouseenter", "mouseleave", "focusin", "focusout"];
    events.forEach((name) => el.addEventListener(name, sync));
    media.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      events.forEach((name) => el.removeEventListener(name, sync));
      media.removeEventListener("change", sync);
    };
  }, [index, paused]);

  function move(step: number) {
    const el = rail.current!;
    const cycle = el.firstElementChild!.getBoundingClientRect().width;
    const next = el.scrollLeft + (step * cycle) / items.length;
    el.scrollLeft = el.children[1].getBoundingClientRect().width ? (next + cycle) % cycle : next;
  }
  return (
    <div
      className={styles.row}
      role="group"
      aria-label={`${lang === "pt" ? "Fileira" : "Row"} ${index + 1}`}
    >
      <div className={styles.rail} ref={rail}>
        {Array.from({ length: copies }, (_, n) => (
          <div className={styles.group} key={n} aria-hidden={n > 0 || undefined}>
            {(n ? items.slice(0, 7) : items).map((work, i) => (
              <Card
                work={work}
                number={i * rows + index + 1}
                key={work.id}
                copy={n > 0}
                open={() => open(work)}
              />
            ))}
          </div>
        ))}
      </div>
      {overflow &&
        [-1, 1].map((step) => (
          <button
            key={step}
            className={styles.arrow}
            onClick={() => move(step)}
            aria-label={
              step < 0 ? (lang === "pt" ? "Anterior" : "Previous") : lang === "pt" ? "Próximo" : "Next"
            }
          >
            {step < 0 ? <ChevronLeft /> : <ChevronRight />}
          </button>
        ))}
    </div>
  );
}

function Viewer({
  work,
  close,
  change,
  position,
  total,
}: {
  work: Work;
  close: () => void;
  change: (direction: number) => void;
  position: number;
  total: number;
}) {
  const { lang } = useLanguage();
  const pt = lang === "pt";
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const modal = dialog.current!;
    const trigger = document.activeElement;
    document.querySelectorAll<HTMLVideoElement>("main video").forEach((video) => {
      if (!video.paused) video.pause();
    });
    window.dispatchEvent(new Event("commercial-open"));
    modal.showModal();
    return () => {
      modal.close();
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, []);
  const title = workTitle(work, pt);
  return (
    <dialog
      ref={dialog}
      className={styles.viewer}
      aria-label={title}
      onCancel={close}
      onKeyDown={(event) => {
        if (total > 1 && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
          event.preventDefault();
          change(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <header>
        <div aria-live="polite">
          <strong>{title}</strong>
          <small>
            {work.author} · {position}/{total}
          </small>
        </div>
        <button onClick={close} aria-label={pt ? "Fechar" : "Close"}>
          <X />
        </button>
      </header>
      <Player key={work.id} work={work} pt={pt} title={title} />
      <footer>
        {total > 1 && (
          <button aria-label={pt ? "Vídeo anterior" : "Previous video"} onClick={() => change(-1)}>
            <ChevronLeft />
          </button>
        )}
        <a href={work.url} target="_blank" rel="noopener noreferrer">
          {pt ? "Abrir no TikTok" : "Open on TikTok"} <ArrowUpRight size={18} />
        </a>
        {total > 1 && (
          <button aria-label={pt ? "Próximo vídeo" : "Next video"} onClick={() => change(1)}>
            <ChevronRight />
          </button>
        )}
      </footer>
    </dialog>
  );
}

function Player({ work, pt, title }: { work: Work; pt: boolean; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let played = false;
    let ready = false;
    trackEvent("commercial_open", { project: work.id, brand: work.brand });
    const timeout = window.setTimeout(() => setStatus("error"), 20000);
    function receive(event: MessageEvent) {
      if (
        event.source !== frame.current?.contentWindow ||
        event.origin !== "https://www.tiktok.com" ||
        !event.data?.["x-tiktok-player"]
      )
        return;
      if (
        event.data.type === "onPlayerReady" ||
        (event.data.type === "onStateChange" && event.data.value === 1)
      ) {
        clearTimeout(timeout);
        setStatus("ready");
        if (!ready) trackEvent("commercial_player_ready", { project: work.id });
        ready = true;
      }
      if (event.data.type === "onStateChange" && event.data.value === 1 && !played) {
        played = true;
        trackEvent("commercial_play", { project: work.id });
      }
      if (["onPlayerError", "onError"].includes(event.data.type)) setStatus("error");
    }
    window.addEventListener("message", receive);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("message", receive);
    };
  }, [work.id, work.brand]);
  return (
    <div className={styles.screen}>
      {status === "error" ? (
        <p role="status">
          {pt
            ? "Vídeo indisponível aqui. Abra a publicação no TikTok."
            : "Video unavailable here. Open the original on TikTok."}
        </p>
      ) : (
        <iframe
          ref={frame}
          title={title}
          allow="autoplay; fullscreen"
          allowFullScreen
          src={`https://www.tiktok.com/player/v1/${work.id}?autoplay=1&description=1`}
        />
      )}
      {status === "loading" && (
        <div className={styles.loading} role="status">
          {work.cover && <Image fill unoptimized alt="" src={work.cover} />}
          <span>{pt ? "Carregando vídeo…" : "Loading video…"}</span>
        </div>
      )}
    </div>
  );
}

export default function CommercialGallery({ works, preview }: { works: Work[]; preview: boolean }) {
  const pt = useLanguage().lang === "pt";
  const [active, setActive] = useState<Work | null>(null);
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState("");
  function choose(value: string) {
    const next = value === filter ? "" : value;
    setFilter(next);
    trackEvent("commercial_filter", { filter: next || "all" });
  }
  const brands = [...new Set(works.map((w) => w.brand).filter(Boolean))];
  const visible = works.filter((w) => !filter || (filter === "*" ? w.featured : w.brand === filter));
  const count = visible.length < 10 ? 1 : 2;
  const grid = visible.length <= 4;
  const position = active ? visible.indexOf(active) : -1;
  const gallery = useRef<HTMLElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        trackEvent("commercial_view", { section: "comercial" });
        observer.disconnect();
      }
    });
    observer.observe(gallery.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="comercial" ref={gallery} className={base.section} aria-labelledby="commercial-title">
      <div className={base.container}>
        <header className={`${base.header} ${styles.intro}`} data-editing-reveal>
          {preview && <p className={base.pendingLabel}>Prévia local · inclui trabalhos sem confirmação</p>}
          <div className={styles.kicker}>SHD Tecnologia e Representações</div>
          <h2 id="commercial-title">
            {pt ? "Produção Comercial & Short-form" : "Commercial Production & Short-form"}
          </h2>
          <p>
            {pt
              ? "Captação e edição de vídeos de produto para as redes sociais das marcas representadas pela SHD."
              : "I filmed and edited these social videos for brands represented by SHD."}
          </p>
        </header>
        {brands.length > 0 && (
          <div
            role="group"
            aria-label={pt ? "Filtrar por marca" : "Filter by brand"}
            className={styles.brands}
          >
            <button aria-pressed={!filter} onClick={() => choose("")}>
              {pt ? "Todos" : "All"}
            </button>
            {brands.map((brand) => (
              <button
                key={brand}
                aria-label={brand}
                aria-pressed={filter === brand}
                onClick={() => choose(brand)}
              >
                <BrandMark brand={brand} />
              </button>
            ))}
          </div>
        )}
        <div className={styles.tools}>
          <span role="status" className={styles.stats}>
            {visible.length}{" "}
            {pt ? (visible.length === 1 ? "vídeo" : "vídeos") : visible.length === 1 ? "video" : "videos"}
            {filter && filter !== "*" && ` · ${filter}`}
            {!filter && brands.length > 0 && ` · ${brands.length} ${pt ? "marcas" : "brands"}`}
          </span>
          {works.some((w) => w.featured) && (
            <button className={styles.highlight} aria-pressed={filter === "*"} onClick={() => choose("*")}>
              <Star size={15} />
              {pt ? "Destaques" : "Highlights"}
            </button>
          )}
          {!grid && (
            <button className={styles.pause} onClick={() => setPaused(!paused)}>
              {paused ? <Play size={15} /> : <Pause size={15} />}
              {paused ? (pt ? "Retomar" : "Resume") : pt ? "Pausar" : "Pause"}
            </button>
          )}
        </div>
        {grid ? (
          <div className={styles.grid}>
            {visible.map((work, i) => (
              <Card key={work.id} work={work} number={i + 1} copy={false} open={() => setActive(work)} />
            ))}
          </div>
        ) : (
          Array.from({ length: count }, (_, i) => (
            <Row
              key={filter + ":" + i}
              index={i}
              rows={count}
              items={visible.filter((_, j) => j % count === i)}
              paused={paused || !!active}
              open={setActive}
            />
          ))
        )}
        <div className={styles.pitch}>
          <strong>{pt ? "Quer um vídeo para o seu produto?" : "Need a video for your product?"}</strong>
          <a
            href="#contato"
            onClick={() => {
              window.dispatchEvent(new Event("commercial-quote"));
              trackEvent("contact_cta_click", { source: "commercial" });
            }}
          >
            {pt ? "Pedir orçamento" : "Request a quote"} <ArrowUpRight size={18} />
          </a>
        </div>
        {active && (
          <Viewer
            work={active}
            close={() => setActive(null)}
            total={visible.length}
            position={position + 1}
            change={(step) => setActive(visible[(position + step + visible.length) % visible.length])}
          />
        )}
      </div>
    </section>
  );
}

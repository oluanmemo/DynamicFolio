"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, Star, X } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import type { Work } from "../lib/commercial";
import base from "./SelectedEdits.module.css";
import styles from "./CommercialGallery.module.css";

const rows = 2;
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
  const title = work.brand || work.title || work.author;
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
        <strong>{title}</strong>
        <small>{role || (title !== work.author ? work.author : "TikTok")}</small>
      </span>
    </button>
  );
}

function Row({
  items,
  index,
  paused,
  open,
}: {
  items: Work[];
  index: number;
  paused: boolean;
  open: (work: Work) => void;
}) {
  const { lang } = useLanguage();
  const rail = useRef<HTMLDivElement>(null);
  const copies = 1 + Math.ceil(7 / items.length);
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

function Viewer({ work, close }: { work: Work; close: () => void }) {
  const { lang } = useLanguage();
  const pt = lang === "pt";
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const modal = dialog.current!;
    const trigger = document.activeElement;
    const timeout = window.setTimeout(() => setError(true), 20000);
    function receive(event: MessageEvent) {
      if (
        event.source !== frame.current?.contentWindow ||
        event.origin !== "https://www.tiktok.com" ||
        !event.data?.["x-tiktok-player"]
      )
        return;
      if (event.data.type === "onPlayerReady") clearTimeout(timeout);
      if (["onPlayerError", "onError"].includes(event.data.type)) setError(true);
    }
    window.addEventListener("message", receive);
    document.querySelectorAll<HTMLVideoElement>("main video").forEach((video) => {
      if (!video.paused) video.pause();
    });
    window.dispatchEvent(new Event("commercial-open"));
    modal.showModal();
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("message", receive);
      modal.close();
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, []);
  const title = work.title || work.brand || work.author;
  return (
    <dialog
      ref={dialog}
      className={styles.viewer}
      aria-label={title}
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <header>
        <strong>{work.author}</strong>
        <button onClick={close} aria-label={pt ? "Fechar" : "Close"}>
          <X />
        </button>
      </header>
      <div className={styles.screen}>
        {error ? (
          <p role="status">
            {pt
              ? "Não foi possível carregar o vídeo. Tente abrir a publicação original."
              : "Video unavailable. Try opening the original post."}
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
      </div>
      <a href={work.url} target="_blank" rel="noopener noreferrer">
        {pt ? "Abrir no TikTok" : "Open on TikTok"} <ArrowUpRight size={18} />
      </a>
    </dialog>
  );
}

export default function CommercialGallery({ works, preview }: { works: Work[]; preview: boolean }) {
  const pt = useLanguage().lang === "pt";
  const [active, setActive] = useState<Work | null>(null);
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState("");
  const brands = [...new Set(works.map((w) => w.brand).filter(Boolean))];
  const visible = works.filter((w) => !filter || (filter === "*" ? w.featured : w.brand === filter));
  const count = Math.min(rows, visible.length);
  return (
    <section
      id="comercial"
      data-single={visible.length === 1 || undefined}
      className={base.section}
      aria-labelledby="commercial-title"
    >
      <div className={base.container}>
        <header className={base.header} data-editing-reveal>
          {preview && <p className={base.pendingLabel}>Prévia local · inclui trabalhos sem confirmação</p>}
          <h2 id="commercial-title">
            {pt ? "Produção Comercial & Short-form" : "Commercial Production & Short-form"}
          </h2>
          <p>
            {pt
              ? "Da captação à pós-produção. Uma coleção de produções audiovisuais para marcas, produtos e redes sociais."
              : "From filming to post-production. A collection of videos for brands, products and social media."}
          </p>
        </header>
        <div className={styles.tools}>
          {(brands.length > 0 || works.some((w) => w.featured)) && (
            <select
              aria-label={pt ? "Filtrar trabalhos" : "Filter work"}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">{pt ? "Todos os trabalhos" : "All work"}</option>
              {works.some((w) => w.featured) && (
                <option value="*">{pt ? "Melhores trabalhos" : "Best work"}</option>
              )}
              {brands.map((brand) => (
                <option key={brand}>{brand}</option>
              ))}
            </select>
          )}
          <button onClick={() => setPaused(!paused)}>
            {paused ? <Play size={15} /> : <Pause size={15} />}
            {paused ? (pt ? "Retomar" : "Resume") : pt ? "Pausar" : "Pause"}
          </button>
        </div>
        {Array.from({ length: count }, (_, i) => (
          <Row
            key={filter + ":" + i}
            index={i}
            items={visible.filter((_, j) => j % count === i)}
            paused={paused || !!active}
            open={setActive}
          />
        ))}
        {active && <Viewer work={active} close={() => setActive(null)} />}
      </div>
    </section>
  );
}

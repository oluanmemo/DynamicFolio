"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import type { Work } from "../lib/commercial";
import { trackEvent } from "../lib/analytics";
import base from "./SelectedEdits.module.css";
import styles from "./CommercialGallery.module.css";

const commercialBrands = [
    { name: "Vinko", logo: "/brands/vinko.jpg", href: "https://www.tiktok.com/@vinko.brasil", social: true },
    { name: "MollyCook", logo: "/brands/mollycook.webp", href: "https://mollycook.com.br/" },
    { name: "DDPAI", logo: "/brands/ddpai.svg", href: "https://www.ddpai.com/" },
    { name: "AKASO", logo: "/brands/akaso.png", href: "https://www.akasotech.com/" },
    { name: "70mai", logo: "/brands/70mai.svg", href: "https://www.70mai.com/" },
];

function workTitle(work: Work, pt: boolean) {
  return (!pt && work.titleEn) || work.title || work.brand || work.author;
}

function Card({ work, open }: { work: Work; open: () => void }) {
  const pt = useLanguage().lang === "pt";
  const [failed, setFailed] = useState(false);
  const title = workTitle(work, pt);
  const brand = work.brand || work.author;

  return (
    <button
      type="button"
      className={styles.card}
      aria-label={`${pt ? "Assistir" : "Watch"} · ${title} · ${brand}`}
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        open();
      }}
    >
      <span className={styles.cover}>
        {work.cover && !failed && (
          <Image fill sizes="(max-width: 800px) 50vw, 25vw" unoptimized src={work.cover} alt="" onError={() => setFailed(true)} />
        )}
        <span className={styles.mark} aria-hidden="true"><Play size={15} fill="currentColor" /></span>
      </span>
      <span className={styles.caption}>
        <strong>{title}</strong>
        <small>{brand}</small>
      </span>
    </button>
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
          allow="fullscreen"
          allowFullScreen
          src={`https://www.tiktok.com/player/v1/${work.id}?autoplay=0&description=1`}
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
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState("");
  const gallery = useRef<HTMLElement>(null);

  const brands = [...new Set(works.map((work) => work.brand).filter(Boolean))];
  const curated = [...works.filter((work) => work.featured), ...works.filter((work) => !work.featured)];
  const visible = expanded
    ? works.filter((work) => !filter || work.brand === filter)
    : curated.slice(0, 4);
  const position = active ? visible.indexOf(active) : -1;

  function choose(brand: string) {
    setFilter(brand);
    trackEvent("commercial_filter", { filter: brand || "all" });
  }

  useEffect(() => {
    const section = gallery.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        trackEvent("commercial_view", { section: "comercial" });
        observer.disconnect();
      }
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const catalogueLabel = pt ? `Ver todos os ${works.length} vídeos` : `View all ${works.length} videos`;

  return (
    <section id="comercial" ref={gallery} className={base.section} aria-labelledby="commercial-title">
      <div className={base.container}>
        <header className={`${base.header} ${styles.intro}`} data-editing-reveal>
          {preview && <p className={base.pendingLabel}>{pt ? "Prévia local · inclui trabalhos sem confirmação" : "Local preview · includes unconfirmed work"}</p>}
          <div className={styles.kicker}>SHD Tecnologia e Representações</div>
          <h2 id="commercial-title">
            {pt ? "Produção Comercial & Short-form" : "Commercial Production & Short-form"}
          </h2>
          <p>
            {pt
              ? "Captação e edição de vídeos de produto para as redes sociais das marcas representadas pela SHD."
              : "I filmed and edited these social videos for brands represented by SHD."}
          </p>
          <div className={styles.brandLinks} role="group" aria-label={pt ? "Marcas representadas pela SHD" : "Brands represented by SHD"}>
            <ul>
              {commercialBrands.map(({ name, logo, href, social }) => {
                const destination = social ? "TikTok" : pt ? "site oficial" : "official website";
                const label = pt
                  ? `${name} · ${destination} (abre em nova aba)`
                  : `${name} · ${destination} (opens in a new tab)`;
                return (
                  <li key={name}>
                    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
                      <span data-brand={name}>
                        <Image src={logo} alt="" width={120} height={44} unoptimized />
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </header>
        <div id="commercial-catalog">
          {expanded && (
            <div className={styles.tools}>
              {brands.length > 0 && (
                <div role="group" aria-label={pt ? "Filtrar por marca" : "Filter by brand"} className={styles.brands}>
                  <button type="button" aria-pressed={!filter} onClick={() => choose("")}>{pt ? "Todas" : "All"}</button>
                  {brands.map((brand) => (
                    <button type="button" key={brand} aria-pressed={filter === brand} onClick={() => choose(brand)}>
                      {brand}
                    </button>
                  ))}
                </div>
              )}
              <p role="status" className={styles.stats}>
                {visible.length} {pt ? (visible.length === 1 ? "vídeo" : "vídeos") : (visible.length === 1 ? "video" : "videos")}
              </p>
            </div>
          )}
          <div className={styles.grid}>
            {visible.map((work) => <Card key={work.id} work={work} open={() => setActive(work)} />)}
          </div>
        </div>
        {works.length > 4 && (
          <div className={styles.catalogueAction}>
            <button
              type="button"
              className={styles.catalogueButton}
              aria-expanded={expanded}
              aria-controls="commercial-catalog"
              onClick={() => {
                setExpanded(!expanded);
                if (expanded) setFilter("");
                requestAnimationFrame(() => {
                  gallery.current?.querySelector<HTMLButtonElement>(
                    expanded ? `.${styles.card}` : `.${styles.brands} button, .${styles.card}`,
                  )?.focus();
                });
              }}
            >
              {expanded ? (pt ? "Voltar aos selecionados" : "Back to selected work") : catalogueLabel}
            </button>
          </div>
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
            {pt ? "Pedir orçamento" : "Request a quote"} <ArrowUpRight size={18} aria-hidden="true" />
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

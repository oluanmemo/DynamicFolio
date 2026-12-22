"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDown, AudioLines, Clapperboard, Film, Scissors, Youtube } from "lucide-react";
import styles from "./Hero.module.css";
import { useLanguage } from "../context/LanguageContext";
import { useMode } from "../context/ModeContext";
import { trackEvent } from "../lib/analytics";
import ProofBand from "./ProofBand";
import PopTypeCard from "./pop-type/card";

const commercialBrands = [
    { name: "Vinko", logo: "/brands/vinko.jpg", href: "https://www.tiktok.com/@vinko.brasil", social: true },
    { name: "MollyCook", logo: "/brands/mollycook.webp", href: "https://mollycook.com.br/" },
    { name: "DDPAI", logo: "/brands/ddpai.svg", href: "https://www.ddpai.com/" },
    { name: "AKASO", logo: "/brands/akaso.png", href: "https://www.akasotech.com/" },
    { name: "70mai", logo: "/brands/70mai.svg", href: "https://www.70mai.com/" },
];

const content = {
    pt: {
        eyebrow: "Oi! Eu sou",
        scroll: "scroll",
        dev: {
            role: "Desenvolvedor Front-End",
            cta: "Tirar meu projeto do papel",
            desc: <>Crio sites e interfaces focadas em <strong>performance</strong>, clareza e conversão.</>,
        },
        editor: {
            role: "Editor de Vídeo & Produtor Audiovisual",
            cta: "",
            desc: <>Conteúdo com ritmo, narrativa e acabamento para YouTube, marcas e plataformas digitais.</>,
        },
    },
    en: {
        eyebrow: "Hey! I'm",
        scroll: "scroll",
        dev: {
            role: "Front-End Developer",
            cta: "Bring my project to life",
            desc: <>I build websites and interfaces focused on <strong>performance</strong>, clarity and conversion.</>,
        },
        editor: {
            role: "Video Editor & Audiovisual Producer",
            cta: "",
            desc: <>Content with pacing, narrative and polish for YouTube, brands and digital platforms.</>,
        },
    },
};

const devCodeSnippets = [
    "const ui = accessible && fast",
    "render(<Experience />)",
    "await deploy({ zeroFriction: true })",
    "type Motion = 'clean' | 'useful'",
    "if (detail) polish()",
    "state -> interface -> conversion",
];

function HeroWorkPreview({ mode, lang }: { mode: "dev" | "editor"; lang: "pt" | "en" }) {
    if (mode === "editor") {
        return (
            <div className="hero-work-preview hero-work-preview-editor" aria-hidden="true">
                <div className="hero-preview-card hero-preview-card-large">
                    <Image src="/VanLifeInsider.jpg" alt="Van Life Insider" fill sizes="260px" className="hero-preview-image" priority />
                    <div className="hero-card-caption">
                        <strong>Van Life Insider</strong>
                        <span>{lang === "en" ? "Full production" : "Produção completa"}</span>
                    </div>
                </div>
                <div className="hero-preview-card hero-preview-card-small">
                    <Image src="/Switch Game List.jpg" alt="Switch Game List" fill sizes="150px" className="hero-preview-image" />
                    <div className="hero-card-caption">
                        <strong>Switch Game List</strong>
                        <span>Editor · EN/ES/FR</span>
                    </div>
                </div>
                <div className="hero-preview-card hero-preview-card-tall">
                    <Image src="/True Sailing Life.jpg" alt="True Sailing Life" fill sizes="170px" className="hero-preview-image" />
                    <div className="hero-card-caption">
                        <strong>True Sailing Life</strong>
                        <span>{lang === "en" ? "Recurring editor" : "Editor recorrente"}</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="hero-work-preview hero-work-preview-dev" aria-hidden="true">
            <div className="hero-code-cloud">
                {devCodeSnippets.map((snippet, index) => (
                    <span className={`hero-code-chip hero-code-chip-${index + 1}`} key={snippet}>{snippet}</span>
                ))}
            </div>
        </div>
    );
}

interface HeroOverrides {
    ptDesc?: ReactNode;
    enDesc?: ReactNode;
    scrollLabel?: string;
}

interface HeroProps {
    overrides?: HeroOverrides;
    hasCommercial?: boolean;
}

export default function Hero({ overrides, hasCommercial }: HeroProps) {
    const { mode } = useMode();
    const { lang } = useLanguage();
    const c = content[lang][mode];
    const desc = lang === "pt" ? overrides?.ptDesc ?? c.desc : overrides?.enDesc ?? c.desc;
    const scrollLabel = overrides?.scrollLabel ?? content[lang].scroll;

    return (
        <section className={`hero ${mode === "editor" ? styles.editingHero : styles.devHero}`} id="hero">
            <div className="hero-grid"></div>
            <div className="hero-glow"></div>
            {mode === "editor" ? (
                <div className={styles.audiovisualBackdrop} aria-hidden="true">
                    <span className={styles.clapperboard}><Clapperboard strokeWidth={1.25} /></span>
                    <span className={styles.film}><Film strokeWidth={1.25} /></span>
                    <span className={styles.audio}><AudioLines strokeWidth={1.25} /></span>
                    <span className={styles.scissors}><Scissors strokeWidth={1.25} /></span>
                </div>
            ) : (
                <>
                    <div className="hero-ring"></div>
                    <div className="hero-ring hero-ring-2"></div>
                </>
            )}
            <HeroWorkPreview mode={mode} lang={lang} />

            <div className="hero-copy">
            <p className="hero-eyebrow">{content[lang].eyebrow}</p>

            {mode === "editor" ? (
                <h1 className={styles.popName} aria-label="Luan Medrado">
                    <span className={styles.popFallback}>Luan Medrado</span>
                    <PopTypeCard />
                </h1>
            ) : <h1 className="hero-name" aria-label="Luan Medrado">
                <span className="glitch" data-text="LUAN" aria-hidden="true">LUAN</span>&nbsp;<span className="glitch" data-text="MEDRADO" aria-hidden="true">MEDRADO</span>
            </h1>}

            <div className="hero-role">
                <span className="line"></span>
                <span key={`role-${mode}`} id="heroRole" className="mode-fade">{c.role}</span>
                <span className="line right"></span>
            </div>

            <p className="hero-desc">
                <span key={`desc-${mode}`} className="mode-fade hero-desc-text" id="heroDesc">{desc}</span>
            </p>

            {mode === "editor" && <ProofBand />}

            <div className="hero-actions">
                {mode === "editor" && (
                    <div className={styles.shortcuts}>
                        <a href={hasCommercial ? "#comercial" : "#trabalhos"} onClick={() => trackEvent("commercial_cta_click", { source: "hero", lang })}>
                            {lang === "pt" ? "Ver trabalhos" : "View work"} <ArrowDown size={16} aria-hidden />
                        </a>
                        <a href="#contato" onClick={() => trackEvent("contact_cta_click", { source: "hero", lang, mode })}>
                            {lang === "pt" ? "Pedir orçamento" : "Get a quote"}
                        </a>
                    </div>
                )}
                {mode !== "editor" && (
                    <Link
                        href="#contato"
                        className="btn-primary"
                        onClick={() => trackEvent("contact_cta_click", { source: "hero", lang, mode })}
                    >
                        <span
                            className="btn-primary-dot"
                            aria-hidden="true"
                            style={{
                                position: "relative",
                                width: 8,
                                height: 8,
                                flexShrink: 0,
                                borderRadius: "50%",
                                background: "#4ade80",
                                boxShadow: "0 0 10px rgba(74,222,128,0.68)",
                            }}
                        >
                            <span
                                style={{
                                    position: "absolute",
                                    inset: -4,
                                    borderRadius: "inherit",
                                    background: "rgba(74,222,128,0.28)",
                                    animation: "freelancePing 2s ease-out infinite",
                                }}
                            />
                        </span>
                        {c.cta}
                    </Link>
                )}
                <div className="social-icons">
                    {mode === "editor" ? (
                        <Link
                            href="https://www.youtube.com/@madebyluan"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="social-icon"
                            title={lang === "pt" ? "MadeByLuan · Projetos e bastidores" : "MadeByLuan · Projects and behind the scenes"}
                            aria-label={lang === "pt" ? "YouTube · MadeByLuan · Projetos e bastidores" : "YouTube · MadeByLuan · Projects and behind the scenes"}
                            onClick={() => trackEvent("social_click", { destination: "youtube", source: "hero", lang, mode })}
                        >
                            <Youtube size={18} aria-hidden="true" />
                        </Link>
                    ) : (
                        <>
                        <Link
                            href="https://github.com/oluanmemo"
                            target="_blank"
                            className="social-icon"
                            title="GitHub"
                            aria-label={lang === "en" ? "GitHub profile" : "Perfil no GitHub"}
                            onClick={() =>
                                trackEvent("github_click", {
                                    eventCategory: "social",
                                    destination: "github",
                                    source: "hero",
                                    lang,
                                    mode,
                                })
                            }
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 1.5C6.201 1.5 1.5 6.201 1.5 12c0 4.64 3.01 8.577 7.188 9.965.526.098.72-.228.72-.507 0-.25-.01-1.08-.014-1.958-2.923.636-3.54-1.24-3.54-1.24-.478-1.214-1.168-1.537-1.168-1.537-.955-.654.072-.64.072-.64 1.056.075 1.611 1.085 1.611 1.085.938 1.607 2.46 1.143 3.06.874.094-.68.367-1.143.667-1.406-2.334-.266-4.786-1.167-4.786-5.194 0-1.147.41-2.086 1.082-2.822-.109-.266-.469-1.337.102-2.787 0 0 .883-.282 2.893 1.078a10.06 10.06 0 0 1 5.268 0c2.01-1.36 2.892-1.078 2.892-1.078.571 1.45.211 2.521.103 2.787.673.736 1.081 1.675 1.081 2.822 0 4.037-2.456 4.925-4.797 5.186.377.325.713.964.713 1.944 0 1.404-.012 2.536-.012 2.882 0 .281.19.61.726.506A10.504 10.504 0 0 0 22.5 12c0-5.799-4.701-10.5-10.5-10.5Z" />
                            </svg>
                        </Link>
                    <Link
                        href="https://www.linkedin.com/in/oluanmedrado/"
                        target="_blank"
                        className="social-icon"
                        title="LinkedIn"
                        aria-label={lang === "en" ? "LinkedIn profile" : "Perfil no LinkedIn"}
                        onClick={() =>
                            trackEvent("social_click", {
                                eventCategory: "social",
                                destination: "linkedin",
                                source: "hero",
                                lang,
                                mode,
                            })
                        }
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                        </svg>
                    </Link>
                    <a
                        href="mailto:luanmedradooliveira@gmail.com"
                        className="social-icon"
                        title="Email: luanmedradooliveira@gmail.com"
                        aria-label="Email: luanmedradooliveira@gmail.com"
                        onClick={() =>
                            trackEvent("email_click", {
                                eventCategory: "contact",
                                source: "hero",
                                lang,
                                mode,
                            })
                        }
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <rect x="2" y="4" width="20" height="16" rx="2" />
                            <path d="m22 7-8.97 5.7a1.94 1.94 0 01-2.06 0L2 7" />
                        </svg>
                    </a>
                        </>
                    )}
                </div>
            </div>

            {mode === "editor" && hasCommercial && (
                <div className={styles.heroBrands} role="group" aria-label={lang === "pt" ? "Marcas representadas pela SHD" : "Brands represented by SHD"}>
                    <ul>
                        {commercialBrands.map(({ name, logo, href, social }) => {
                            const destination = social ? "TikTok" : lang === "pt" ? "site oficial" : "official website";
                            const label = lang === "pt"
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
            )}
            </div>

            <div className="scroll-indicator">
                <span>{scrollLabel}</span>
                {mode === "editor" ? (
                    <span className={styles.scrollArrow} aria-hidden="true"><ArrowDown size={28} strokeWidth={1.8} /></span>
                ) : <div className="scroll-line"></div>}
            </div>
        </section>
    );
}

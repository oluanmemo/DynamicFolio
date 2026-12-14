"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState, useCallback, useRef } from "react";
import { useLanguage } from "../context/LanguageContext";
import { localizePath, stripLocalePrefix } from "../lib/locale";
import LanguageSwitch from "./LanguageSwitch";
import styles from "./Navbar.module.css";

export default function Navbar({ hasCommercial }: { hasCommercial?: boolean }) {
    const [scrolled, setScrolled] = useState(false);
    const panel = useRef<HTMLDialogElement>(null);
    const [menuOpen, setMenuOpen] = useState(false);
    const { lang } = useLanguage();
    const pathname = usePathname();

    const normalizedPath = stripLocalePrefix(pathname).replace(/\/+$/, "") || "/";
    const isHomeRoute = normalizedPath === "/";
    const isDevRoute = normalizedPath === "/dev";
    const isEditingRoute = normalizedPath === "/editing" || normalizedPath === "/edit";
    const showHomeButton = normalizedPath === "/dev" || normalizedPath === "/editing" || normalizedPath === "/edit";
    const logoSuffix = isDevRoute ? "/dev" : isEditingRoute ? "/editing" : ".com";
    const editingReturnStyle = isEditingRoute
        ? {
            top: 22,
            left: "clamp(18px, 3vw, 48px)",
            right: "clamp(18px, 3vw, 48px)",
            width: "auto",
            minHeight: 56,
            padding: "0 clamp(10px, 1.5vw, 18px)",
            border: "1px solid rgba(255, 255, 255, 0.075)",
            borderRadius: 999,
            background: "rgba(8, 5, 14, 0.64)",
            boxShadow: "0 18px 60px rgba(0, 0, 0, 0.22)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
        }
        : undefined;
    const labels =
        lang === "en"
            ? { home: "Home", about: "About", projects: "Projects", riffmaker: "RiffMaker", backHome: isEditingRoute ? "Home" : "Back" }
            : { home: "Início", about: "Sobre", projects: "Projetos", riffmaker: "RiffMaker", backHome: isEditingRoute ? "Início" : "Voltar" };

    const primarySectionId = isHomeRoute ? "hero" : "sobre";
    const primaryLabel = isHomeRoute ? labels.home : labels.about;

    const handleSectionClick = (sectionId: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
        setMenuOpen(false);

        const target = document.getElementById(sectionId);
        if (!target) return;

        target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });

        const nextHash = `#${sectionId}`;
        if (window.location.hash !== nextHash) {
            window.history.pushState(null, "", nextHash);
        }
    };

    const closeMenu = useCallback(() => setMenuOpen(false), []);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 60);
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        if (menuOpen) {
            panel.current?.showModal();
            document.body.style.overflow = "hidden";
        } else {
            panel.current?.close();
            document.body.style.overflow = "";
        }
        return () => { document.body.style.overflow = ""; };
    }, [menuOpen]);

    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeMenu(); };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [closeMenu]);

    return (
        <>
            <nav id="topnav" className={`${scrolled ? "scrolled" : ""}${showHomeButton ? " nav-return-route" : ""}${isEditingRoute ? ` ${styles.editingNav}` : ""}`} style={editingReturnStyle}>
                {!showHomeButton && <div className="nav-left">
                    <ul className="nav-links">
                        <li><Link href={`#${primarySectionId}`} onClick={handleSectionClick(primarySectionId)}>{primaryLabel}</Link></li>
                        <li><Link href="#projetos" onClick={handleSectionClick("projetos")}>{labels.projects}</Link></li>
                    </ul>
                    <Link href="/riffmaker" className="nav-cta">
                        <Image src="/riff-maker/icon.png" alt="" width={24} height={24} className="nav-cta-icon" />
                        {labels.riffmaker}
                    </Link>
                </div>}

                {showHomeButton ? (
                    <Link href={localizePath("/", lang)} className={`nav-home-btn-mobile ${styles.backButton}`} aria-label={lang === "en" ? "Back to home" : "Voltar para o início"} title={lang === "en" ? "Back to home" : "Voltar para o início"}>
                        <ArrowLeft size={16} strokeWidth={1.8} aria-hidden="true" />
                    </Link>
                ) : (
                    <button
                        className="nav-hamburger"
                        aria-label={menuOpen ? (lang === "en" ? "Close menu" : "Fechar menu") : (lang === "en" ? "Open menu" : "Abrir menu")}
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen((o) => !o)}
                    >
                        <span className={menuOpen ? "open" : ""} />
                        <span className={menuOpen ? "open" : ""} />
                        <span className={menuOpen ? "open" : ""} />
                    </button>
                )}

                <Link href="#hero" className="nav-logo" aria-label={`oluanmedrado${logoSuffix}`} onClick={handleSectionClick("hero")}>
                    oluanmedrado
                    <span>{logoSuffix}</span>
                </Link>

                <div className="nav-right">
                    {isEditingRoute && <Link href="/riffmaker" className={`nav-cta ${styles.editingRiff}`}>
                        <Image src="/riff-maker/icon.png" alt="" width={24} height={24} className="nav-cta-icon" />
                        {labels.riffmaker}
                    </Link>}
                    <LanguageSwitch />
                    {isEditingRoute && (
                        <button className={styles.menuButton} aria-label={lang === "en" ? "Open menu" : "Abrir menu"}
                            aria-expanded={menuOpen} aria-haspopup="dialog" onClick={() => setMenuOpen(true)}>
                            <Menu size={19} aria-hidden />
                        </button>
                    )}
                </div>
            </nav>

            <dialog ref={panel} onCancel={closeMenu}
                aria-label={lang === "en" ? "Menu" : "Menu de navegação"}
                className={`${styles.panel} mobile-nav-overlay${menuOpen ? " open" : ""}`}
                aria-hidden={!menuOpen}
                onClick={closeMenu}
            >
                <div className="mobile-nav-inner" onClick={(e) => e.stopPropagation()}>
                    <button
                        className="mobile-nav-close"
                        aria-label={lang === "en" ? "Close menu" : "Fechar menu"}
                        onClick={closeMenu}
                    >
                        &#215;
                    </button>

                    <nav className="mobile-nav-links" aria-label={lang === "en" ? "Main navigation" : "Navegação principal"}>
                        {isEditingRoute ? (
                            <>
                                <Link href="#hero" onClick={handleSectionClick("hero")} tabIndex={menuOpen ? 0 : -1}>{lang === "en" ? "HOME" : "INÍCIO"}</Link>
                                {hasCommercial && <Link href="#comercial" onClick={handleSectionClick("comercial")}>{lang === "en" ? "COMMERCIAL" : "COMERCIAL"}</Link>}
                                <Link href="#cases" onClick={handleSectionClick("cases")}>YOUTUBE & CASES</Link>
                                <Link href="#trabalhos" onClick={handleSectionClick("trabalhos")} tabIndex={menuOpen ? 0 : -1}>{lang === "en" ? "OTHER FORMATS" : "OUTROS FORMATOS"}</Link>
                                <Link href="#contato" onClick={handleSectionClick("contato")} tabIndex={menuOpen ? 0 : -1}>{lang === "en" ? "CONTACT" : "CONTATO"}</Link>
                            </>
                        ) : (
                            <>
                                <Link href={`#${primarySectionId}`} onClick={handleSectionClick(primarySectionId)} tabIndex={menuOpen ? 0 : -1}>
                                    {primaryLabel}
                                </Link>
                                <Link href="#projetos" onClick={handleSectionClick("projetos")} tabIndex={menuOpen ? 0 : -1}>
                                    {labels.projects}
                                </Link>
                            </>
                        )}
                        {isEditingRoute && <Link href={localizePath("/dev", lang)} onClick={closeMenu}>{lang === "en" ? "Developer portfolio" : "Portfólio Dev"}</Link>}
                        <Link href="/riffmaker" onClick={closeMenu} tabIndex={menuOpen ? 0 : -1} className="mobile-nav-riff">
                            {labels.riffmaker}
                        </Link>
                    </nav>

                    <div className="mobile-nav-footer">
                        <LanguageSwitch />
                    </div>
                </div>
            </dialog>
        </>
    );
}

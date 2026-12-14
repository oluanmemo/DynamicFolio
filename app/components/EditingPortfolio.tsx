import ScrollObserver from "./ScrollObserver";
import Navbar from "./Navbar";
import Hero from "./Hero";
import Cases from "./Cases";
import SelectedEdits from "./SelectedEdits";
import CommercialSection from "./CommercialSection";
import Sobre from "./Sobre";
import BehanceGrid from "./BehanceGrid";
import Contato from "./Contato";
import Footer from "./Footer";
import published from "../../catalog/commercial.json";
import styles from "./PortfolioPage.module.css";

export default function EditingPortfolio() {
    const hasCommercial = published.length > 0 || (process.env.NODE_ENV === "development" && process.env.COMMERCIAL_PREVIEW === "1");
    return (
        <main className={styles.main}>
            <ScrollObserver revealEditing />
            <Navbar hasCommercial={hasCommercial} />
            <div className={styles.content}>
                <Hero hasCommercial={hasCommercial} />
                <CommercialSection />
                <Cases />
                <SelectedEdits />
                <Sobre />
                <div id="outros-trabalhos" style={{ padding: "0 0 6rem 0" }}>
                    <BehanceGrid />
                </div>
                <Contato />
                <Footer />
            </div>
        </main>
    );
}

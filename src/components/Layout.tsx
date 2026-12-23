import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { LANGS, setLang, useT } from "../i18n";
import { BrandMark, IconClose, IconInfo, IconMenu, IconWifiOff } from "./Icons";
import { REGION } from "../data/region";
import { ModeSwitch } from "./ModeSwitch";
import { useMode } from "../lib/data";
import { refreshShared } from "../lib/share";

function useOnline() {
  const [on, setOn] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => {
    const up = () => setOn(true);
    const down = () => setOn(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);
  return on;
}

export function Layout() {
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const online = useOnline();
  const mode = useMode();

  // The common map is only downloaded for the real data set.
  useEffect(() => {
    if (mode === "real" && online) void refreshShared();
  }, [mode, online]);

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0 });
  }, [loc.pathname]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <>
      <a className="skip" href="#main">
        {lang === "kk" ? "Мазмұнға өту" : lang === "en" ? "Skip to content" : "К содержанию"}
      </a>
      <header className="topbar">
        <div className="topbar-in">
          <Link viewTransition to="/" className="brand" aria-label="Tamshy">
            <BrandMark className="brand-mark" />
            <span className="brand-name">Tamshy</span>
            <span className="brand-sheet">
              {t("brand.meaning")}
              <br />
              <span className="num">
                {mode === "demo" ? `${REGION.sheet} · ${REGION.title[lang]}` : t("mode.real")}
              </span>
            </span>
          </Link>
          <button className="btn btn-sm btn-ghost menu-btn" aria-expanded={open} aria-controls="nav" onClick={() => setOpen((o) => !o)}>
            {open ? <IconClose /> : <IconMenu />}
            <span className="visually-hidden">{t("nav.menu")}</span>
          </button>
          <nav id="nav" className={`nav ${open ? "open" : ""}`} aria-label="Tamshy">
            <NavLink viewTransition to="/check">{t("nav.check")}</NavLink>
            <NavLink viewTransition to="/map">{t("nav.map")}</NavLink>
            <NavLink viewTransition to="/wells">{t("nav.wells")}</NavLink>
            <NavLink viewTransition to="/appeal">{t("nav.appeal")}</NavLink>
          </nav>
          <div className="lang" role="group" aria-label={t("shell.lang")}>
            {LANGS.map((l) => (
              <button key={l} aria-pressed={l === lang} onClick={() => setLang(l)}>
                {l === "kk" ? "Қаз" : l === "ru" ? "Рус" : "Eng"}
              </button>
            ))}
          </div>
        </div>
      </header>
      <div className={`ribbon ${online ? mode : "offline"}`} role="note">
        <div className="ribbon-in">
          {online ? <IconInfo size={16} /> : <IconWifiOff size={16} />}
          <span>{online ? t(mode === "demo" ? "shell.synthetic" : "shell.real") : t("shell.offline")}</span>
          <ModeSwitch />
        </div>
      </div>
      <main id="main">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="footer-in">
          <span>{t("shell.footer")}</span>
          <Link viewTransition to="/review">{t("review.title")}</Link>
          <span className="num">Tamshy · EcoTech · 2026</span>
        </div>
      </footer>
    </>
  );
}

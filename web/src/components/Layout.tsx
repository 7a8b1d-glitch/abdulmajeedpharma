import { useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { BookOpen, Bot, Heart, House, Settings, Sparkles } from "lucide-react";
import { useApp } from "../lib/app-context";
import { ToastLayer } from "./Toast";

const NAV = [
  { to: "/", label: "الرئيسية", icon: House },
  { to: "/categories", label: "التصنيفات", icon: BookOpen },
  { to: "/assistant", label: "المساعد", icon: Bot },
  { to: "/favorites", label: "المفضلة", icon: Heart },
  { to: "/settings", label: "الإعدادات", icon: Settings },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { favorites } = useApp();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <Link to="/" className="brand" aria-label="APH — الرئيسية">
            <span className="brand-mark">
              <LogoGlyph />
            </span>
            <span className="brand-text">
              <b>APH</b>
              <span>عبدالمجيد للصيدلة</span>
            </span>
          </Link>
          <div className="row">
            <Link to="/assistant" className="icon-btn" aria-label="المساعد الذكي" title="المساعد الذكي">
              <Sparkles size={18} />
            </Link>
          </div>
        </div>
      </header>

      <main className="page">{children}</main>

      <nav className="bottom-nav" aria-label="التنقل الرئيسي">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          >
            <Icon size={21} strokeWidth={2.1} />
            <span>{label}</span>
            {to === "/favorites" && favorites.length > 0 && <i className="dot">{favorites.length}</i>}
          </NavLink>
        ))}
      </nav>

      <ToastLayer />
    </div>
  );
}

export function LogoGlyph({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="7" y="5" width="18" height="22" rx="4" stroke="currentColor" strokeWidth="2" />
      <path d="M16 12v8M12 16h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="25" cy="8" r="3" fill="#20B8B0" />
    </svg>
  );
}

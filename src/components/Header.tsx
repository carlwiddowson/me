import { useEffect, useRef, useState } from "react";
import { Route, routeToHref } from "../router";

interface HeaderProps {
  readonly route: Route;
  readonly theme: "light" | "dark";
  readonly onNavigate: (route: Route) => void;
  readonly onToggleTheme: () => void;
}

const NAV_ITEMS: readonly { readonly label: string; readonly route: Route }[] = [
  { label: "Home", route: { kind: "home" } },
  { label: "About", route: { kind: "about" } },
  { label: "Playground", route: { kind: "playground" } },
  { label: "Articles", route: { kind: "articles" } },
  { label: "Contact", route: { kind: "contact" } },
];

const EXTERNAL_LINKS: readonly { readonly label: string; readonly href: string }[] = [
  { label: "GitHub", href: "https://github.com/carlwiddowson" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/carlwiddowson" },
  { label: "X", href: "https://x.com/carl_widdowson" },
];

const MOBILE_QUERY = "(max-width: 768px)";

function isCurrent(current: Route, item: Route): boolean {
  if (current.kind === "article" && item.kind === "articles") return true;
  if (current.kind === "experiment" && item.kind === "playground") return true;
  return current.kind === item.kind;
}

export function Header({ route, theme, onNavigate, onToggleTheme }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, target: Route) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setMenuOpen(false);
    onNavigate(target);
  };

  // Close when the route changes for any reason (e.g. browser back/forward).
  useEffect(() => {
    setMenuOpen(false);
  }, [route]);

  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const header = headerRef.current;
      if (header && e.target instanceof Node && !header.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const mq = window.matchMedia(MOBILE_QUERY);
    const onMediaChange = () => {
      if (!mq.matches) setMenuOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    mq.addEventListener("change", onMediaChange);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      mq.removeEventListener("change", onMediaChange);
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  return (
    <header ref={headerRef} className={menuOpen ? "site-header menu-open" : "site-header"}>
      <div className="container header-inner">
        <a
          href={routeToHref({ kind: "home" })}
          className="wordmark"
          onClick={(e) => handleLinkClick(e, { kind: "home" })}
        >
          Carl Widdowson
        </a>

        <nav className="nav-group" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.label}
              href={routeToHref(item.route)}
              className="nav-link"
              aria-current={isCurrent(route, item.route) ? "page" : undefined}
              onClick={(e) => handleLinkClick(e, item.route)}
            >
              {item.label}
            </a>
          ))}
          <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            {theme === "light" ? "Dark" : "Light"}
          </button>
          <button
            ref={toggleRef}
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="menu-toggle-lines" aria-hidden="true">
              <span />
              <span />
            </span>
          </button>
        </nav>
      </div>

      <div
        id="mobile-menu"
        className="mobile-menu"
        hidden={!menuOpen}
        aria-hidden={!menuOpen}
      >
        <nav className="container mobile-menu-inner" aria-label="Mobile">
          <ol className="mobile-menu-list">
            {NAV_ITEMS.map((item, i) => (
              <li key={item.label}>
                <a
                  href={routeToHref(item.route)}
                  className="mobile-menu-link"
                  aria-current={isCurrent(route, item.route) ? "page" : undefined}
                  onClick={(e) => handleLinkClick(e, item.route)}
                >
                  <span className="mobile-menu-index font-mono">{String(i + 1).padStart(2, "0")}</span>
                  <span className="mobile-menu-label">{item.label}</span>
                  <span className="mobile-menu-arrow font-mono" aria-hidden="true">
                    →
                  </span>
                </a>
              </li>
            ))}
          </ol>
          <div className="mobile-menu-external font-mono">
            {EXTERNAL_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                onClick={() => setMenuOpen(false)}
              >
                {link.label} ↗
              </a>
            ))}
          </div>
        </nav>
      </div>

      {menuOpen ? (
        <div className="mobile-menu-backdrop" aria-hidden="true" onClick={() => setMenuOpen(false)} />
      ) : null}
    </header>
  );
}

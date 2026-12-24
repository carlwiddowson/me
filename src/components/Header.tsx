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
  { label: "Articles", route: { kind: "articles" } },
  { label: "Contact", route: { kind: "contact" } },
];

function isCurrent(current: Route, item: Route): boolean {
  if (current.kind === "article" && item.kind === "articles") return true;
  return current.kind === item.kind;
}

export function Header({ route, theme, onNavigate, onToggleTheme }: HeaderProps) {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, target: Route) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <header className="site-header">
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
        </nav>
      </div>
    </header>
  );
}

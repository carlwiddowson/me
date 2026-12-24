import { useEffect, useState } from "react";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { AboutPage } from "./pages/AboutPage";
import { ArticleDetailPage } from "./pages/ArticleDetailPage";
import { ArticlesPage } from "./pages/ArticlesPage";
import { ContactPage } from "./pages/ContactPage";
import { findPlaygroundEntry } from "./data/playground";
import { HomePage } from "./pages/HomePage";
import { PlaygroundDetailPage } from "./pages/PlaygroundDetailPage";
import { PlaygroundPage } from "./pages/PlaygroundPage";
import { parseRoute, Route, routeToHref } from "./router";

type Theme = "light" | "dark";

function readInitialTheme(): Theme {
  if (typeof document !== "undefined") {
    const attr = document.documentElement.dataset.theme;
    if (attr === "dark" || attr === "light") return attr;
  }
  return "light";
}

function titleForRoute(route: Route): string {
  switch (route.kind) {
    case "home":
      return "Carl Widdowson";
    case "about":
      return "About — Carl Widdowson";
    case "articles":
      return "Articles — Carl Widdowson";
    case "article":
      return "Studio Note — Carl Widdowson";
    case "playground":
      return "Playground — Carl Widdowson";
    case "experiment":
      return (findPlaygroundEntry(route.slug)?.title ?? "Experiment") + " — Playground — Carl Widdowson";
    case "contact":
      return "Contact — Carl Widdowson";
    default: {
      const _exhaustive: never = route;
      return _exhaustive;
    }
  }
}

export function App() {
  const [route, setRoute] = useState<Route>(() =>
    parseRoute(window.location.pathname),
  );
  const [theme, setTheme] = useState<Theme>(readInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("cw-theme", theme);
    } catch {
      // Storage may be unavailable in restricted contexts
    }
  }, [theme]);

  useEffect(() => {
    document.title = titleForRoute(route);
  }, [route]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = (next: Route) => {
    const href = routeToHref(next);
    if (window.location.pathname !== href) {
      window.history.pushState(null, "", href);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const renderPage = () => {
    switch (route.kind) {
      case "home":
        return <HomePage theme={theme} onNavigate={navigate} />;
      case "about":
        return <AboutPage />;
      case "articles":
        return <ArticlesPage onNavigate={navigate} />;
      case "article":
        return <ArticleDetailPage slug={route.slug} onNavigate={navigate} />;
      case "playground":
        return <PlaygroundPage onNavigate={navigate} />;
      case "experiment":
        return <PlaygroundDetailPage slug={route.slug} onNavigate={navigate} />;
      case "contact":
        return <ContactPage />;
      default: {
        const _exhaustive: never = route;
        return _exhaustive;
      }
    }
  };

  return (
    <div className="site-shell">
      <Header
        route={route}
        theme={theme}
        onNavigate={navigate}
        onToggleTheme={toggleTheme}
      />
      <main className={route.kind === "home" ? "site-main site-main-home" : "site-main"}>{renderPage()}</main>
      <Footer />
    </div>
  );
}

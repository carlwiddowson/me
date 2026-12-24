import { PROFILE } from "../data/profile";
import { routeToHref } from "../router";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <span>{PROFILE.name} — {PROFILE.location}</span>
        <div className="footer-links">
          <a href={routeToHref({ kind: "playground" })}>Playground</a>
          <a href="https://github.com/carlwiddowson" target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a href="https://www.linkedin.com/in/carlwiddowson" target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a href="https://x.com/carl_widdowson" target="_blank" rel="noreferrer">
            X
          </a>
          <a href="https://wayspan.io" target="_blank" rel="noreferrer">
            Wayspan
          </a>
          <a href="https://receiveclear.com" target="_blank" rel="noreferrer">
            Receive Clear
          </a>
        </div>
        <span className="font-mono">© 2026</span>
      </div>
    </footer>
  );
}

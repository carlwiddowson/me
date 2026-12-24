import { AbstractBand } from "../components/AbstractBand";
import { HydrogenAtomCanvas } from "../components/HydrogenAtomCanvas";
import { PLAYGROUND } from "../data/playground";
import { Route, routeToHref } from "../router";

interface PlaygroundPageProps {
  readonly onNavigate: (route: Route) => void;
}

export function PlaygroundPage({ onNavigate }: PlaygroundPageProps) {
  const open = (e: React.MouseEvent<HTMLAnchorElement>, slug: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate({ kind: "experiment", slug });
  };

  return (
    <>
      <div className="container">
        <header className="page-header">
          <p className="eyebrow">Playground</p>
          <h1 className="page-title">Small experiments in graphics, motion, and curiosity.</h1>
          <p className="page-lead">
            Interactive sketches and visual studies — generative fields, simulations,
            and playful pieces built to be explored.
          </p>
        </header>
      </div>

      <AbstractBand />

      <div className="container">
        <div className="section-header">
          <h2 className="eyebrow">Experiments</h2>
          <span className="eyebrow">{String(PLAYGROUND.length).padStart(2, "0")} Total</span>
        </div>

        <ol className="playground-grid">
          {PLAYGROUND.map((entry) => {
            const href = routeToHref({ kind: "experiment", slug: entry.slug });
            return (
              <li key={entry.slug} className="playground-card">
                <a
                  href={href}
                  className="playground-preview"
                  onClick={(e) => open(e, entry.slug)}
                  aria-label={`Open ${entry.title}`}
                  tabIndex={-1}
                >
                  {entry.slug === "hydrogen-atom" ? <HydrogenAtomCanvas preview /> : null}
                </a>
                <div className="playground-card-body">
                  <div className="playground-card-meta font-mono">
                    <span>{entry.index}</span>
                    <span>{entry.year}</span>
                  </div>
                  <h3 className="playground-card-title">
                    <a href={href} onClick={(e) => open(e, entry.slug)}>
                      {entry.title}
                    </a>
                  </h3>
                  <p className="playground-card-summary">{entry.summary}</p>
                  <div className="tag-row">
                    {entry.tags.map((tag) => (
                      <span key={tag} className="tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <a href={href} className="inline-link playground-open" onClick={(e) => open(e, entry.slug)}>
                    Open experiment →
                  </a>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}

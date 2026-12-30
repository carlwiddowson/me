import { useMemo, useState } from "react";
import { AbstractBand } from "../components/AbstractBand";
import { FilterBar, matchesQuery } from "../components/FilterBar";
import { useStableFilterResults } from "../components/useStableFilterResults";
import { PlaygroundCanvas } from "../components/PlaygroundCanvas";
import { PLAYGROUND } from "../data/playground";
import { Route, routeToHref } from "../router";

interface PlaygroundPageProps {
  readonly onNavigate: (route: Route) => void;
}

export function PlaygroundPage({ onNavigate }: PlaygroundPageProps) {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);

  const open = (e: React.MouseEvent<HTMLAnchorElement>, slug: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate({ kind: "experiment", slug });
  };

  // Newest first: entries are stored oldest first.
  const newestFirst = useMemo(() => [...PLAYGROUND].reverse(), []);
  const tags = useMemo(() => {
    const seen: string[] = [];
    for (const entry of newestFirst) {
      for (const t of entry.tags) if (!seen.includes(t)) seen.push(t);
    }
    return seen;
  }, [newestFirst]);
  const results = newestFirst.filter(
    (entry) =>
      (tag === null || entry.tags.includes(tag)) &&
      matchesQuery(query, [entry.title, entry.summary, entry.tags, entry.index]),
  );
  const { ref: resultsRef, rememberScroll } = useStableFilterResults(
    JSON.stringify([query, tag]),
  );
  const reset = () => {
    rememberScroll();
    setQuery("");
    setTag(null);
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
          <span className="eyebrow">Newest first</span>
        </div>

        <FilterBar
          id="playground"
          query={query}
          onQuery={(value) => {
            rememberScroll();
            setQuery(value);
          }}
          placeholder="Search experiments…"
          searchLabel="Search playground experiments"
          options={tags}
          selected={tag}
          onSelect={(value) => {
            rememberScroll();
            setTag(value);
          }}
          filterLabel="Filter experiments by tag"
          resultCount={results.length}
          totalCount={PLAYGROUND.length}
          noun="experiment"
          onClear={reset}
        />

        <div className="filter-results" ref={resultsRef}>
          {results.length === 0 ? (
            <div className="filter-empty" role="status">
              <p className="eyebrow">No matches</p>
              <p>No experiments match that search. Try another word or clear the filters.</p>
              <button type="button" className="inline-link filter-empty-reset" onClick={reset}>
                Clear filters
              </button>
            </div>
          ) : (
            <ol className="playground-grid">
              {results.map((entry) => {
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
                      <PlaygroundCanvas slug={entry.slug} preview />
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
                        {entry.tags.map((t) => (
                          <span key={t} className="tag">
                            {t}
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
          )}
        </div>
      </div>
    </>
  );
}

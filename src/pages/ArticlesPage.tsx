import { useMemo, useState } from "react";
import { AbstractBand } from "../components/AbstractBand";
import { FilterBar, matchesQuery } from "../components/FilterBar";
import { useStableFilterResults } from "../components/useStableFilterResults";
import { ARTICLES } from "../data/articles";
import { Route } from "../router";

interface ArticlesPageProps {
  readonly onNavigate: (route: Route) => void;
}

export function ArticlesPage({ onNavigate }: ArticlesPageProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  const categories = useMemo(() => {
    const seen: string[] = [];
    for (const a of ARTICLES) if (!seen.includes(a.category)) seen.push(a.category);
    return seen;
  }, []);

  const results = ARTICLES.filter(
    (a) =>
      (category === null || a.category === category) &&
      matchesQuery(query, [a.title, a.excerpt, a.category]),
  );

  const { ref: resultsRef, rememberScroll } = useStableFilterResults(
    JSON.stringify([query, category]),
  );
  const reset = () => {
    rememberScroll();
    setQuery("");
    setCategory(null);
  };

  return (
    <>
    <div className="container">
      <header className="page-header">
        <p className="eyebrow">Articles &amp; Studio Notes</p>
        <h1 className="page-title">Writing on systems, graphics, and craft.</h1>
        <p className="page-lead">
          Working notes from building settlement platforms on the XRP Ledger,
          custom WebGL renderers, and minimalist software interfaces.
        </p>
      </header>

    </div>

    <AbstractBand />

    <div className="container">
      <FilterBar
        id="articles"
        query={query}
        onQuery={(value) => {
          rememberScroll();
          setQuery(value);
        }}
        placeholder="Search articles…"
        searchLabel="Search articles"
        options={categories}
        selected={category}
        onSelect={(value) => {
          rememberScroll();
          setCategory(value);
        }}
        filterLabel="Filter articles by category"
        resultCount={results.length}
        totalCount={ARTICLES.length}
        noun="article"
        onClear={reset}
      />

      <div className="filter-results" ref={resultsRef}>
        {results.length === 0 ? (
          <div className="filter-empty" role="status">
            <p className="eyebrow">No matches</p>
            <p>No articles match that search. Try another word or clear the filters.</p>
            <button type="button" className="inline-link filter-empty-reset" onClick={reset}>
              Clear filters
            </button>
          </div>
        ) : (
          <ol className="article-list">
            {results.map((article) => (
              <li key={article.slug}>
                <button
                  type="button"
                  className="article-row-btn"
                  onClick={() => onNavigate({ kind: "article", slug: article.slug })}
                >
                  <span className="work-index">{article.index}</span>
                  <div>
                    <h2 className="article-row-title">{article.title}</h2>
                    <p className="article-row-excerpt">{article.excerpt}</p>
                  </div>
                  <span className="article-row-meta">
                    {article.category}
                    <br />
                    {article.date} · {article.readTime}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
    </>
  );
}

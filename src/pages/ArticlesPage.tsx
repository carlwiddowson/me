import { AbstractBand } from "../components/AbstractBand";
import { ARTICLES } from "../data/articles";
import { Route } from "../router";

interface ArticlesPageProps {
  readonly onNavigate: (route: Route) => void;
}

export function ArticlesPage({ onNavigate }: ArticlesPageProps) {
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
      <ol className="article-list">
        {ARTICLES.map((article) => (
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

      <div className="colophon-note">
        Studio notes are stored as typed entries in{" "}
        <code>src/data/articles.ts</code> — add or edit essays there and push
        to <code>main</code> to publish automatically.
      </div>
    </div>
    </>
  );
}

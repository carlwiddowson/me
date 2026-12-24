import { AbstractBand } from "../components/AbstractBand";
import { ARTICLES, findArticleBySlug } from "../data/articles";
import { Route } from "../router";

interface ArticleDetailPageProps {
  readonly slug: string;
  readonly onNavigate: (route: Route) => void;
}

export function ArticleDetailPage({ slug, onNavigate }: ArticleDetailPageProps) {
  const article = findArticleBySlug(slug);

  if (!article) {
    return (
      <div className="container article-reader">
        <button
          type="button"
          className="back-link"
          onClick={() => onNavigate({ kind: "articles" })}
        >
          ← All Articles
        </button>
        <h1 className="page-title">Note not found.</h1>
        <p className="page-lead">
          The article you requested isn’t in the archive yet.
        </p>
      </div>
    );
  }

  const currentIdx = ARTICLES.findIndex((item) => item.slug === article.slug);
  const nextArticle =
    currentIdx >= 0 ? ARTICLES[(currentIdx + 1) % ARTICLES.length] : undefined;

  return (
    <>
    <article className="container article-reader">
      <button
        type="button"
        className="back-link"
        onClick={() => onNavigate({ kind: "articles" })}
      >
        ← All Articles
      </button>

      <header className="page-header">
        <p className="eyebrow">
          {article.category} · {article.date} · {article.readTime}
        </p>
        <h1 className="page-title">{article.title}</h1>
        <p className="page-lead">{article.excerpt}</p>
      </header>

    </article>

    <AbstractBand />

    <div className="container article-reader">
      <div className="prose">
        {article.sections.map((section, idx) => (
          <section key={section.heading ?? `section-${idx}`}>
            {section.heading ? <h2>{section.heading}</h2> : null}
            {section.paragraphs.map((paragraph, pIdx) => (
              <p key={`p-${idx}-${pIdx}`}>{paragraph}</p>
            ))}
            {section.pullQuote ? (
              <blockquote className="pull-quote">
                “{section.pullQuote}”
              </blockquote>
            ) : null}
          </section>
        ))}
      </div>

      {nextArticle && nextArticle.slug !== article.slug ? (
        <div
          style={{
            marginTop: "3.5rem",
            paddingTop: "1.75rem",
            borderTop: "1px solid var(--border)",
          }}
        >
          <p className="eyebrow" style={{ marginBottom: "0.5rem" }}>
            Next Studio Note
          </p>
          <button
            type="button"
            className="inline-link"
            onClick={() =>
              onNavigate({ kind: "article", slug: nextArticle.slug })
            }
          >
            {nextArticle.title} →
          </button>
        </div>
      ) : null}
    </div>
    </>
  );
}

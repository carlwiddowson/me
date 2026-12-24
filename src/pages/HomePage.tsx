import { AbstractBand } from "../components/AbstractBand";
import { HydrogenAtomCanvas } from "../components/HydrogenAtomCanvas";
import { TopographicField } from "../components/TopographicField";
import { ARTICLES } from "../data/articles";
import { latestPlaygroundEntry } from "../data/playground";
import { PROFILE } from "../data/profile";
import { PROJECTS } from "../data/projects";
import { Route, routeToHref } from "../router";

interface HomePageProps {
  readonly theme: "light" | "dark";
  readonly onNavigate: (route: Route) => void;
}

export function HomePage({ theme, onNavigate }: HomePageProps) {
  const handleInternalLink = (
    e: React.MouseEvent<HTMLAnchorElement>,
    target: Route,
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  const latest = latestPlaygroundEntry();
  const latestHref = latest
    ? routeToHref({ kind: "experiment", slug: latest.slug })
    : routeToHref({ kind: "playground" });

  return (
    <>
    <section className="hero-stage" aria-label="Introduction">
      <TopographicField theme={theme} />
      <div className="hero-scrim" aria-hidden="true" />
      <div className="container hero-content">
          <div>
            <p className="eyebrow">Engineer · Builder · Greater Atlanta</p>
            <h1 className="hero-headline">
              Building settlement systems with the <em>restraint</em> of a studio.
            </h1>
            <p className="hero-intro">{PROFILE.heroIntro}</p>
            <div className="hero-links">
              <a
                href="https://github.com/carlwiddowson"
                target="_blank"
                rel="noreferrer"
                className="inline-link"
              >
                GitHub ↗
              </a>
              <a
                href="https://www.linkedin.com/in/carlwiddowson"
                target="_blank"
                rel="noreferrer"
                className="inline-link"
              >
                LinkedIn ↗
              </a>
              <a
                href="https://wayspan.io"
                target="_blank"
                rel="noreferrer"
                className="inline-link"
              >
                Wayspan ↗
              </a>
              <a
                href="https://receiveclear.com"
                target="_blank"
                rel="noreferrer"
                className="inline-link"
              >
                Receive Clear ↗
              </a>
              <a
                href={routeToHref({ kind: "about" })}
                onClick={(e) => handleInternalLink(e, { kind: "about" })}
                className="inline-link"
              >
                About →
              </a>
            </div>
          </div>
      </div>
    </section>

    <div className="container">
      <section className="home-section" aria-labelledby="selected-work-heading">
        <div className="section-header">
          <h2 id="selected-work-heading" className="eyebrow">
            Selected Work
          </h2>
          <span className="eyebrow">{PROJECTS.length} Projects</span>
        </div>

        <ol className="work-list">
          {PROJECTS.map((project) => (
            <li key={project.slug} className="work-row">
              <span className="work-index">{project.index}</span>
              <div>
                <h3 className="work-title">{project.title}</h3>
                <div className="work-role">
                  {project.role} · {project.year}
                </div>
              </div>
              <div>
                <p className="work-summary">{project.summary}</p>
                <p className="work-detail">{project.detail}</p>
                <div className="tag-row">
                  {project.stack.map((item) => (
                    <span key={item} className="tag">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <div className="work-actions">
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-link"
                >
                  Visit ↗
                </a>
                {project.repoUrl ? (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-link"
                  >
                    Source ↗
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </section>

    </div>

    <AbstractBand />

    {latest ? (
      <div className="container">
        <section className="home-section" aria-labelledby="latest-playground-heading">
          <div className="section-header">
            <h2 id="latest-playground-heading" className="eyebrow">
              Latest from Playground
            </h2>
            <a
              href={routeToHref({ kind: "playground" })}
              onClick={(e) => handleInternalLink(e, { kind: "playground" })}
              className="eyebrow"
            >
              All Playground →
            </a>
          </div>

          <article className="home-playground">
            <a
              href={latestHref}
              className="home-playground-preview playground-preview"
              onClick={(e) =>
                handleInternalLink(e, { kind: "experiment", slug: latest.slug })
              }
              aria-label={`Open ${latest.title}`}
              tabIndex={-1}
            >
              {latest.slug === "hydrogen-atom" ? <HydrogenAtomCanvas preview /> : null}
            </a>
            <div className="home-playground-body">
              <div className="playground-card-meta font-mono">
                <span>{latest.index}</span>
                <span>{latest.year}</span>
              </div>
              <h3 className="playground-card-title">
                <a
                  href={latestHref}
                  onClick={(e) =>
                    handleInternalLink(e, { kind: "experiment", slug: latest.slug })
                  }
                >
                  {latest.title}
                </a>
              </h3>
              <p className="playground-card-summary">{latest.summary}</p>
              <div className="tag-row">
                {latest.tags.map((tag) => (
                  <span key={tag} className="tag">
                    {tag}
                  </span>
                ))}
              </div>
              <a
                href={latestHref}
                className="inline-link playground-open"
                onClick={(e) =>
                  handleInternalLink(e, { kind: "experiment", slug: latest.slug })
                }
              >
                Open experiment →
              </a>
            </div>
          </article>
        </section>
      </div>
    ) : null}

    <AbstractBand />

    <div className="container">
      <section className="home-section" aria-labelledby="studio-notes-heading">
        <div className="section-header">
          <h2 id="studio-notes-heading" className="eyebrow">
            Studio Notes
          </h2>
          <a
            href={routeToHref({ kind: "articles" })}
            onClick={(e) => handleInternalLink(e, { kind: "articles" })}
            className="eyebrow"
          >
            All Articles →
          </a>
        </div>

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
                  <h3 className="article-row-title">{article.title}</h3>
                  <p className="article-row-excerpt">{article.excerpt}</p>
                </div>
                <span className="article-row-meta">
                  {article.date} · {article.readTime}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
    </>
  );
}

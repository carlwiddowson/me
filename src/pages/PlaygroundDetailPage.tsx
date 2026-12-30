import { PlaygroundCanvas } from "../components/PlaygroundCanvas";
import { findPlaygroundEntry } from "../data/playground";
import { Route, routeToHref } from "../router";

interface PlaygroundDetailPageProps {
  readonly slug: string;
  readonly onNavigate: (route: Route) => void;
}

export function PlaygroundDetailPage({ slug, onNavigate }: PlaygroundDetailPageProps) {
  const entry = findPlaygroundEntry(slug);
  const back = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate({ kind: "playground" });
  };

  if (!entry) {
    return (
      <div className="container article-reader">
        <a href={routeToHref({ kind: "playground" })} className="back-link" onClick={back}>
          ← All Playground
        </a>
        <h1 className="page-title">Experiment not found.</h1>
        <p className="page-lead">This experiment isn’t in the playground yet.</p>
      </div>
    );
  }

  return (
    <>
      <div className="container">
        <a href={routeToHref({ kind: "playground" })} className="back-link" onClick={back}>
          ← All Playground
        </a>
        <header className="page-header playground-detail-header">
          <p className="eyebrow">
            Playground · {entry.index} · {entry.year}
          </p>
          <h1 className="page-title">{entry.title}</h1>
          <p className="page-lead">{entry.summary}</p>
        </header>
      </div>

      <div className="container">
        <PlaygroundCanvas slug={entry.slug} />
      </div>

      <div className="container">
        <hr className="playground-detail-divider" />
      </div>

      {entry.quote ? (
        <div className="container">
          <figure className="daily-quote playground-quote">
            <figcaption className="eyebrow daily-quote-kicker">
              <span>Quote · {entry.quote.author}</span>
            </figcaption>
            <blockquote className="daily-quote-text">
              <p>“{entry.quote.text}”</p>
            </blockquote>
            <p className="daily-quote-source font-mono">
              <cite>{entry.quote.source}</cite>
            </p>
          </figure>
        </div>
      ) : null}

      {entry.writeup ? (
        <article className="container article-reader playground-writeup">
          <div className="prose">
            {entry.writeup.map((section) => (
              <section key={section.kicker}>
                <p className="eyebrow">{section.kicker}</p>
                <h2>{section.heading}</h2>
                {section.paragraphs.map((para) => (
                  <p key={para}>{para}</p>
                ))}
                {section.quote ? (
                  <blockquote className="pull-quote">{section.quote}</blockquote>
                ) : null}
              </section>
            ))}
          </div>

          <div className="playground-writeup-footer">
            <a href={routeToHref({ kind: "playground" })} className="back-link" onClick={back}>
              ← All Playground
            </a>
          </div>
        </article>
      ) : entry.slug === "hydrogen-atom" ? (
        <article className="container article-reader playground-writeup">
          <div className="prose">
            <section>
              <p className="eyebrow">01 · The Idea</p>
              <h2>The simplest atom, drawn as a field.</h2>
              <p>
                Hydrogen-1 is the simplest atom there is: one proton and one
                electron. Textbook drawings usually show it as a tiny billiard
                ball with another ball circling it, which is easy to picture and
                mostly wrong. The electron isn’t a bead on a track. It is
                described by a wavefunction, and the square of that wavefunction
                gives the probability of finding it somewhere around the nucleus.
              </p>
              <p>
                This piece draws that probability as a topographic field — the
                same kind of contour lines used in the hero and the section
                bands across this site — so the atom reads like a landscape of
                likelihood rather than a diagram of orbits.
              </p>
              <blockquote className="pull-quote">
                “Where the lines crowd together, the electron is most likely to be found.”
              </blockquote>
            </section>

            <section>
              <p className="eyebrow">02 · Under the Hood</p>
              <h2>A shader for the cloud, a projection for the particles.</h2>
              <p>
                A custom WebGL fragment shader evaluates the hydrogen probability
                density |ψ|² for the 1s, 2p, and 3d states in real time. It takes
                a slice through the rotated atom, maps the density onto
                logarithmic contour levels, and draws crisp iso-lines using
                manual finite differences so it renders consistently across GPUs.
                Switching states cross-fades the weights of each orbital, so the
                cloud morphs smoothly from a sphere into dumbbell lobes and then
                into the lobes-and-ring shape of dz².
              </p>
              <p>
                On top of the shader, a synchronized canvas layer projects 3D
                coordinates into the same rotated view. It draws the proton with
                three orbiting quark glints, the electron on a tilted orbital
                path with a fading trail, and the Bohr-radius ring with
                measurement ticks. The same projection drives hit-testing, which
                is how hovering or tapping a particle opens its data card.
              </p>
              <p>
                Exciting the atom steps it up through n=1 → 2 → 3. From n=3 it
                relaxes and emits a photon: either Lyman-β (102.6 nm) back to
                n=1, or Balmer-α (656.3 nm) to n=2, shown as an expanding wave
                with its wavelength labelled.
              </p>
            </section>

            <section>
              <p className="eyebrow">03 · Real Scale vs. Visual Scale</p>
              <h2>A true-to-scale proton would be invisible.</h2>
              <p>
                The Bohr radius — roughly the most probable distance of the
                electron from the proton in the ground state — is about 52.9 pm.
                The proton’s charge radius is about 0.84 fm, roughly 63,000 times
                smaller. Drawn to scale on this screen, the proton would be far
                smaller than a single pixel.
              </p>
              <p>
                So the nucleus is drawn larger than life, the orbital paths are a
                visual guide rather than literal trajectories, and the contour
                field carries the part that is physically meaningful: where the
                electron is likely to be. The data cards keep the real numbers in
                view.
              </p>
            </section>
          </div>

          <div className="playground-writeup-footer">
            <a href={routeToHref({ kind: "playground" })} className="back-link" onClick={back}>
              ← All Playground
            </a>
          </div>
        </article>
      ) : null}

      {entry.links ? (
        <div className="container">
          <section className="home-section playground-links" aria-labelledby="related-work-heading">
            <div className="section-header">
              <h2 id="related-work-heading" className="eyebrow">
                Feynman’s Work
              </h2>
              <span className="eyebrow">{String(entry.links.length).padStart(2, "0")} Links</span>
            </div>
            <ol className="book-list">
              {entry.links.map((link, i) => (
                <li key={link.href} className="book-row">
                  <span className="work-index">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="book-title">
                      <a href={link.href} target="_blank" rel="noreferrer">
                        {link.label}
                      </a>
                    </h3>
                  </div>
                  <p className="book-note">{link.note}</p>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-link book-link"
                    aria-label={link.label + " (opens in a new tab)"}
                  >
                    Visit ↗
                  </a>
                </li>
              ))}
            </ol>
          </section>
        </div>
      ) : null}
    </>
  );
}

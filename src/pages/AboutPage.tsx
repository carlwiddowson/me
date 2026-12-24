import { AbstractBand } from "../components/AbstractBand";
import { DailyFeynmanQuote } from "../components/DailyFeynmanQuote";
import { BOOKS } from "../data/books";
import { PROFILE } from "../data/profile";

const PRINCIPLES = [
  {
    index: "01",
    title: "Structure before ornament",
    body: "Clear data models, strict types, and honest protocols do the heavy lifting. When the architecture is sound, the interface can stay quiet.",
  },
  {
    index: "02",
    title: "Own the craft end to end",
    body: "From custom WebGL fragment shaders to on-ledger escrow flows and developer SDKs, working close to the metal produces coherent products.",
  },
  {
    index: "03",
    title: "Real-world settlement",
    body: "Software matters most when it moves real value cleanly — whether physical commodities across borders or approved invoices settling in seconds.",
  },
] as const;

export function AboutPage() {
  return (
    <>
    <div className="container">
      <header className="page-header">
        <p className="eyebrow">About</p>
        <h1 className="page-title">
          Between financial infrastructure and visual craft.
        </h1>
        <p className="page-lead">
          I build products where programmable settlement meets deliberate,
          minimalist design.
        </p>
      </header>

      <DailyFeynmanQuote />

      <div className="two-col">
        <aside className="meta-stack" aria-label="Profile details">
          <div className="meta-block">
            <div className="eyebrow">Location</div>
            <p className="meta-value">{PROFILE.location}</p>
            <p className="eyebrow" style={{ marginTop: "0.3rem" }}>
              {PROFILE.coordinates}
            </p>
          </div>
          <div className="meta-block">
            <div className="eyebrow">Current Focus</div>
            <p className="meta-value">
              Wayspan · Receive Clear · XRPL &amp; RLUSD Infrastructure
            </p>
          </div>
          <div className="meta-block">
            <div className="eyebrow">Background</div>
            <p className="meta-value">
              Design &amp; engineering at The Creative Momentum now CloudMellow,
              building user-first web platforms and digital products.
            </p>
          </div>
          <div className="meta-block">
            <div className="eyebrow">Practice</div>
            <p className="meta-value">
              TypeScript, Python, React, Next.js, WebGL / GLSL, XRP Ledger,
              RLUSD, Embedded Banking APIs.
            </p>
          </div>
        </aside>

        <div className="prose">
          <p>
            My work sits at the overlap of two habits that are usually kept
            apart: the precision of systems engineering and the editorial eye of
            a design studio.
          </p>
          <p>
            Alongside my design and engineering work at{" "}
            <strong>The Creative Momentum now CloudMellow</strong>, I build
            around real-world financial settlement — platforms that use the XRP
            Ledger and RLUSD to remove days of friction from physical trade and
            institutional receivables.
          </p>
          <p>
            At{" "}
            <a
              href="https://wayspan.io"
              target="_blank"
              rel="noreferrer"
              className="inline-link"
            >
              Wayspan
            </a>
            , wholesale buyers and sellers trade physical commodities across
            seven verticals with a live inventory map and on-ledger XRP escrow
            or direct RLUSD settlement. At{" "}
            <a
              href="https://receiveclear.com"
              target="_blank"
              rel="noreferrer"
              className="inline-link"
            >
              Receive Clear
            </a>
            , approved invoices and trade receivables are tokenized on XRPL
            mainnet so suppliers settle in seconds with a complete on-chain
            audit trail.
          </p>
          <p>
            Alongside those platforms, I publish open-source tools and visual
            studies on{" "}
            <a
              href="https://github.com/carlwiddowson"
              target="_blank"
              rel="noreferrer"
              className="inline-link"
            >
              GitHub
            </a>
            — including{" "}
            <a
              href="https://carlwiddowson.github.io/xrpl-globe/"
              target="_blank"
              rel="noreferrer"
              className="inline-link"
            >
              XRPL Globe
            </a>{" "}
            (a live WebGL ledger visualizer written without a 3D library) and{" "}
            <a
              href="https://carlwiddowson.github.io/crossriver-cos-kit/"
              target="_blank"
              rel="noreferrer"
              className="inline-link"
            >
              Cross River COS Kit
            </a>{" "}
            (TypeScript and Python SDKs with a FedNow ↔ XRPL cross-border
            settlement demo).
          </p>
        </div>
      </div>

    </div>

    <AbstractBand />

    <div className="container">
      <section className="home-section" aria-labelledby="principles-heading">
        <div className="section-header">
          <h2 id="principles-heading" className="eyebrow">
            Working Principles
          </h2>
          <span className="eyebrow">Coder × Artist</span>
        </div>
        <div className="principles-grid">
          {PRINCIPLES.map((item) => (
            <div key={item.index} className="principle-card">
              <span className="work-index">{item.index}</span>
              <h3 className="principle-title">{item.title}</h3>
              <p className="principle-body">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="home-section" aria-labelledby="books-heading">
        <div className="section-header">
          <h2 id="books-heading" className="eyebrow">
            Books I Like
          </h2>
          <span className="eyebrow">{String(BOOKS.length).padStart(2, "0")} Titles</span>
        </div>
        <ol className="book-list">
          {BOOKS.map((book) => (
            <li key={book.index} className="book-row">
              <span className="work-index">{book.index}</span>
              <div>
                <h3 className="book-title">{book.title}</h3>
                <p className="book-author">{book.author}</p>
              </div>
              <p className="book-note">{book.note}</p>
              <a
                href={book.amazonUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-link book-link"
                aria-label={`${book.title} on Amazon`}
              >
                Amazon ↗
              </a>
            </li>
          ))}
        </ol>
      </section>
    </div>
    </>
  );
}

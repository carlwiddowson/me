export interface ArticleSection {
  readonly heading?: string;
  readonly paragraphs: readonly string[];
  readonly pullQuote?: string;
}

export interface Article {
  readonly slug: string;
  readonly index: string;
  readonly title: string;
  readonly date: string;
  readonly readTime: string;
  readonly category: string;
  readonly excerpt: string;
  readonly sections: readonly ArticleSection[];
}

export const ARTICLES: readonly Article[] = [
  {
    slug: "escrow-vs-direct-rlusd",
    index: "01",
    title: "Escrow vs. Direct RLUSD: Two Patterns for Real-World Settlement",
    date: "Dec 2026",
    readTime: "4 min read",
    category: "Settlement Systems",
    excerpt:
      "When physical goods or approved invoices move on-chain, the payment rail is only half the design. The real question is where trust lives between agreement and close.",
    sections: [
      {
        paragraphs: [
          "Most payment interfaces treat settlement as a single button press. In wholesale trade and institutional receivables, the reality is quieter and more structured: counterparties negotiate terms, verify documents, and only release funds once a condition has been met.",
          "Building both Wayspan and Receive Clear on the XRP Ledger forced a clear distinction between two settlement primitives: conditional escrow and immediate stablecoin finality.",
        ],
      },
      {
        heading: "Conditional release for physical inventory",
        paragraphs: [
          "In physical commodities — coffee lots, cocoa, crude, grain, or beef — buyers and sellers rarely want irreversible transfer before inspection or handoff. Native XRP escrow lets both sides verify funding on-ledger before goods move, then release value only when the agreed condition clears.",
          "The ledger becomes a neutral witness rather than a middleman holding discretionary custody.",
        ],
        pullQuote:
          "Good financial software removes ambiguity without adding ceremony.",
      },
      {
        heading: "Direct RLUSD when approval is already complete",
        paragraphs: [
          "Approved trade receivables sit on the other side of the spectrum. Once a buyer has signed off on an invoice, the commercial obligation is established. What remains is time — waiting thirty to ninety days for maturity.",
          "Settling directly in RLUSD on XRPL mainnet collapses that wait to a 3–5 second ledger close, while mirroring every mint, funding leg, and burn with its exact transaction hash and ledger index.",
        ],
      },
    ],
  },
  {
    slug: "drawing-a-live-ledger-globe",
    index: "02",
    title: "Drawing a Live Ledger Globe Without a 3D Library",
    date: "Dec 2026",
    readTime: "5 min read",
    category: "Graphics & Craft",
    excerpt:
      "Notes from writing XRPL Globe from scratch with a custom WebGL fragment shader and a 2D canvas overlay — and why small dependencies sharpen visual control.",
    sections: [
      {
        paragraphs: [
          "A financial ledger is usually experienced as rows of hashes and timestamps. Yet underneath those tables is a continuous stream of global state transitions — escrows locking, DEX offers crossing, tokens moving across jurisdictions every few seconds.",
          "XRPL Globe started as an exercise in making that stream legible at a glance without pulling in a heavyweight 3D engine.",
        ],
      },
      {
        heading: "Fragment shader for atmosphere, 2D canvas for ink",
        paragraphs: [
          "Splitting the renderer into two thin layers kept the math clean. A single WebGL fragment shader handles the sphere projection, dot-matrix landmass sampling, contour lines, and subtle rim light at full frame rate.",
          "On top of it, a crisp 2D canvas overlay draws the comet-trail arcs, pulsing endpoints, and orbital rings — giving exact control over stroke weights, alpha decay, and typography.",
        ],
        pullQuote:
          "When you own the rendering loop down to the pixel, restraint becomes effortless.",
      },
      {
        heading: "Filtering as an editorial act",
        paragraphs: [
          "Raw transaction firehoses quickly turn into noise. Adding live filters for RWA, Token, Escrow, Direct, DEX/AMM, and NFT turned a visual experiment into an analytical instrument — letting you isolate a single kind of economic activity and watch its rhythm emerge.",
        ],
      },
    ],
  },
  {
    slug: "restraint-as-architecture",
    index: "03",
    title: "Restraint as Architecture in Financial Software",
    date: "Nov 2026",
    readTime: "3 min read",
    category: "Design & Practice",
    excerpt:
      "Why the clearest engineering and the quietest interfaces share the same habit: subtracting until only the essential structure remains.",
    sections: [
      {
        paragraphs: [
          "Years of leading creative UI/UX work taught me that visual clutter is almost always a symptom of unresolved thinking. When a system’s data model is muddy, the interface compensates with extra cards, badges, and explanatory modals.",
          "The opposite is also true. When the underlying protocol is crisp — whether an FBO subledger payout or a tokenized receivable lifecycle — the interface can step back and let typography, spacing, and alignment carry the weight.",
        ],
      },
      {
        heading: "Coder and artist as one discipline",
        paragraphs: [
          "We often split software into engineering and design as if they were opposing instincts. In practice, a well-typed SDK and a well-proportioned page obey the exact same standard: make the valid path obvious, keep every line intentional, and leave room to breathe.",
        ],
      },
    ],
  },
];

export function findArticleBySlug(slug: string): Article | undefined {
  return ARTICLES.find((article) => article.slug === slug);
}

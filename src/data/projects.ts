export interface Project {
  readonly index: string;
  readonly slug: string;
  readonly title: string;
  readonly role: string;
  readonly year: string;
  readonly summary: string;
  readonly detail: string;
  readonly stack: readonly string[];
  readonly liveUrl: string;
  readonly repoUrl?: string;
}

export const PROJECTS: readonly Project[] = [
  {
    index: "01",
    slug: "wayspan",
    title: "Wayspan",
    role: "Founder & Architect",
    year: "2026",
    summary:
      "Wholesale physical commodity trading settled on the XRP Ledger.",
    detail:
      "Connects buyers and sellers across seven verticals — coffee, chocolate, crude oil, grain, corn, soy, and beef — with a live inventory map, verified counterparties, Privy wallets, and on-ledger XRP escrow or direct RLUSD settlement.",
    stack: ["XRP Ledger", "RLUSD", "Escrow", "Privy"],
    liveUrl: "https://wayspan.io",
  },
  {
    index: "02",
    slug: "receive-clear",
    title: "Receive Clear",
    role: "Founder & Architect",
    year: "2026",
    summary:
      "Institutional receivables tokenization and 3–5 second settlement in RLUSD.",
    detail:
      "Tokenizes approved invoices and trade receivables on the XRP Ledger mainnet so suppliers are paid on approval while capital providers fund short-duration, self-liquidating positions with full on-chain lifecycle audit.",
    stack: ["XRPL Mainnet", "RLUSD", "Tokenization", "Audit Trail"],
    liveUrl: "https://receiveclear.com",
  },
  {
    index: "03",
    slug: "xrpl-globe",
    title: "XRPL Globe",
    role: "Creator & Engineer",
    year: "2026",
    summary:
      "Interactive WebGL globe visualizing live XRP Ledger transactions.",
    detail:
      "Draws real-time ledger activity as luminous arcs over a dotted sphere using a custom WebGL fragment shader and 2D canvas overlay written from scratch without a globe library, filterable by RWA, Token, Escrow, Direct, DEX/AMM, and NFT.",
    stack: ["TypeScript", "WebGL", "GLSL", "Canvas 2D"],
    liveUrl: "https://carlwiddowson.github.io/xrpl-globe/",
    repoUrl: "https://github.com/carlwiddowson/xrpl-globe",
  },
  {
    index: "04",
    slug: "crossriver-cos-kit",
    title: "Cross River COS Kit",
    role: "Creator & Engineer",
    year: "2026",
    summary:
      "Open-source TypeScript & Python SDKs for Cross River COS with a FedNow ↔ XRPL demo.",
    detail:
      "Strongly typed SDKs paired with an interactive Next.js Marketplace, Real-Time Subledger Payouts, and FedNow ↔ XRPL/RLUSD cross-border settlement simulator that runs locally with zero credentials.",
    stack: ["TypeScript", "Python", "Next.js", "FedNow ↔ XRPL"],
    liveUrl: "https://carlwiddowson.github.io/crossriver-cos-kit/",
    repoUrl: "https://github.com/carlwiddowson/crossriver-cos-kit",
  },
];

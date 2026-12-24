export interface SocialLink {
  readonly label: string;
  readonly handle: string;
  readonly href: string;
  readonly note: string;
}

export const PROFILE = {
  name: "Carl Widdowson",
  location: "Greater Atlanta, Georgia",
  coordinates: "34.2073° N, 84.1402° W",
  tagline: "Coder & Artist — Settlement systems, expressive interfaces, and quiet software.",
  heroHeadline: "Building settlement systems with the restraint of a studio.",
  heroIntro:
    "I’m Carl Widdowson, an engineer and builder based in the greater Atlanta area. I design and build programmable financial infrastructure on the XRP Ledger alongside open-source developer tools and real-time visual software.",
  links: [
    {
      label: "GitHub",
      handle: "github.com/carlwiddowson",
      href: "https://github.com/carlwiddowson",
      note: "Open-source SDKs, WebGL experiments, and public code.",
    },
    {
      label: "LinkedIn",
      handle: "linkedin.com/in/carlwiddowson",
      href: "https://www.linkedin.com/in/carlwiddowson",
      note: "Background, experience, and direct professional messages.",
    },
    {
      label: "X",
      handle: "@carl_widdowson",
      href: "https://x.com/carl_widdowson",
      note: "Notes on XRPL, RLUSD, and work in progress.",
    },
    {
      label: "Wayspan",
      handle: "wayspan.io",
      href: "https://wayspan.io",
      note: "Wholesale physical commodity trading settled on XRPL.",
    },
    {
      label: "Receive Clear",
      handle: "receiveclear.com",
      href: "https://receiveclear.com",
      note: "Institutional receivables settlement in RLUSD.",
    },
  ] satisfies readonly SocialLink[],
} as const;

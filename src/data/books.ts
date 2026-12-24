export interface Book {
  readonly index: string;
  readonly title: string;
  readonly author: string;
  readonly note: string;
  readonly amazonUrl: string;
}

/** Amazon links verified as live product pages (title + author checked) on 2026-12-24. */
export const BOOKS: readonly Book[] = [
  {
    index: "01",
    title: "“Surely You’re Joking, Mr. Feynman!”",
    author: "Richard P. Feynman",
    note: "Memoir · Curiosity, play, and the pleasure of figuring things out",
    amazonUrl: "https://www.amazon.com/dp/0393355624",
  },
  {
    index: "02",
    title: "Project Hail Mary",
    author: "Andy Weir",
    note: "Science fiction · Problem-solving at the edge of the known",
    amazonUrl: "https://www.amazon.com/dp/0593135229",
  },
  {
    index: "03",
    title: "Dungeon Crawler Carl",
    author: "Matt Dinniman",
    note: "LitRPG · Loud, absurd, and impossible to put down",
    amazonUrl: "https://www.amazon.com/dp/0593820258",
  },
];

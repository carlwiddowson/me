export interface FeynmanQuote {
  readonly text: string;
  readonly source: string;
}

/**
 * Verified Richard Feynman quotes. Each line was checked against the sourced
 * entry on Wikiquote (en.wikiquote.org/wiki/Richard_Feynman) and its cited
 * publication; widely circulated misattributions are deliberately excluded.
 */
export const FEYNMAN_QUOTES: readonly FeynmanQuote[] = [
  {
    text: "The first principle is that you must not fool yourself — and you are the easiest person to fool.",
    source: "“Cargo Cult Science,” 1974 Caltech commencement address",
  },
  {
    text: "What I cannot create, I do not understand.",
    source: "Written on his blackboard at the time of his death, February 1988",
  },
  {
    text: "The imagination of nature is far, far greater than the imagination of man.",
    source: "“The Value of Science,” National Academy of Sciences address, 1955",
  },
  {
    text: "Scientific knowledge is an enabling power to do either good or bad — but it does not carry instructions on how to use it.",
    source: "“The Value of Science,” National Academy of Sciences address, 1955",
  },
  {
    text: "The test of all knowledge is experiment. Experiment is the sole judge of scientific “truth.”",
    source: "The Feynman Lectures on Physics, Vol. I, Lecture 1, 1964",
  },
  {
    text: "Our imagination is stretched to the utmost, not, as in fiction, to imagine things which are not really there, but just to comprehend those things which are there.",
    source: "The Character of Physical Law, Chapter 6, 1965",
  },
  {
    text: "I think I can safely say that nobody understands quantum mechanics.",
    source: "The Character of Physical Law, Chapter 6, 1965",
  },
  {
    text: "Nature’s imagination far surpasses our own.",
    source: "The Character of Physical Law, Chapter 7, 1965",
  },
  {
    text: "I hope you accept Nature as She is — absurd.",
    source: "QED: The Strange Theory of Light and Matter, 1985",
  },
  {
    text: "While I am describing to you how Nature works, you won’t understand why Nature works that way. But you see, nobody understands that.",
    source: "QED: The Strange Theory of Light and Matter, 1985",
  },
  {
    text: "You have no responsibility to live up to what other people think you ought to accomplish.",
    source: "Surely You’re Joking, Mr. Feynman!, “The Dignified Professor,” 1985",
  },
  {
    text: "For a successful technology, reality must take precedence over public relations, for nature cannot be fooled.",
    source: "Rogers Commission Report, Appendix F, 1986",
  },
  {
    text: "I have to understand the world, you see.",
    source: "What Do You Care What Other People Think?, “Certainly, Mr. Big!,” 1988",
  },
  {
    text: "I can live with doubt, and uncertainty, and not knowing. I think it’s much more interesting to live not knowing than to have answers which might be wrong.",
    source: "BBC Horizon, “The Pleasure of Finding Things Out,” 1981",
  },
  {
    text: "The prize is the pleasure of finding the thing out, the kick in the discovery, the observation that other people use it.",
    source: "BBC Horizon, “The Pleasure of Finding Things Out,” 1981",
  },
  {
    text: "There are all kinds of interesting questions that come from a knowledge of science, which only adds to the excitement and mystery and awe of a flower. It only adds.",
    source: "BBC Horizon, “The Pleasure of Finding Things Out,” 1981",
  },
  {
    text: "I don’t know anything, but I do know that everything is interesting if you go into it deeply enough.",
    source: "Omni interview, “The Smartest Man in the World,” 1979",
  },
  {
    text: "The fact that you are not sure means that it is possible that there is another way someday.",
    source: "The Meaning of It All, “The Uncertainty of Values,” 1998",
  },
];

/**
 * Deterministic daily index from the viewer's local calendar date, so the quote
 * changes once per local day and stays the same all day.
 */
export function dailyQuoteIndex(date: Date, length: number = FEYNMAN_QUOTES.length): number {
  const localMidnightUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.floor(localMidnightUtc / 86_400_000);
  return ((days % length) + length) % length;
}

export function dailyFeynmanQuote(date: Date = new Date()): {
  readonly quote: FeynmanQuote;
  readonly index: number;
} {
  const index = dailyQuoteIndex(date);
  const quote: FeynmanQuote = FEYNMAN_QUOTES[index] ?? {
    text: "What I cannot create, I do not understand.",
    source: "Written on his blackboard at the time of his death, February 1988",
  };
  return { quote, index };
}

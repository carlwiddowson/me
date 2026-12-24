import { useEffect, useState } from "react";
import { dailyFeynmanQuote, FEYNMAN_QUOTES } from "../data/feynmanQuotes";

function formatLocalDate(date: Date): string {
  return date
    .toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
    .toUpperCase();
}

function msUntilNextLocalMidnight(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
  return Math.max(1_000, next.getTime() - now.getTime());
}

export function DailyFeynmanQuote() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setTimeout(() => setNow(new Date()), msUntilNextLocalMidnight(new Date()));
    return () => window.clearTimeout(id);
  }, [now]);

  const { quote, index } = dailyFeynmanQuote(now);
  const total = String(FEYNMAN_QUOTES.length).padStart(2, "0");

  return (
    <figure className="daily-quote" aria-labelledby="daily-feynman-kicker">
      <figcaption id="daily-feynman-kicker" className="eyebrow daily-quote-kicker">
        <span>Daily Feynman · {formatLocalDate(now)}</span>
        <span>
          {String(index + 1).padStart(2, "0")} / {total}
        </span>
      </figcaption>
      <blockquote className="daily-quote-text">
        <p>“{quote.text}”</p>
      </blockquote>
      <p className="daily-quote-source font-mono">
        <span className="daily-quote-author">Richard P. Feynman</span>
        <span aria-hidden="true"> · </span>
        <cite>{quote.source}</cite>
      </p>
    </figure>
  );
}

export interface PlaygroundEntry {
  readonly index: string;
  readonly slug: string;
  readonly title: string;
  readonly year: string;
  readonly tags: readonly string[];
  readonly summary: string;
}

export const PLAYGROUND: readonly PlaygroundEntry[] = [
  {
    index: "01",
    slug: "hydrogen-atom",
    title: "Hydrogen Atom",
    year: "2026",
    tags: ["WebGL", "Interactive", "Quantum", "Canvas"],
    summary:
      "An interactive Hydrogen-1 atom drawn as a living probability field. Inspect the proton, electron, and orbitals, tilt the view, and trigger quantum jumps that emit photons.",
  },
];

export function findPlaygroundEntry(slug: string): PlaygroundEntry | undefined {
  return PLAYGROUND.find((entry) => entry.slug === slug);
}

/** Entries are listed oldest first, so the most recent experiment is the last one. */
export function latestPlaygroundEntry(): PlaygroundEntry | undefined {
  return PLAYGROUND[PLAYGROUND.length - 1];
}

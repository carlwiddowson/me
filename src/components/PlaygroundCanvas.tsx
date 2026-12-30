import { BetaDecayCanvas } from "./BetaDecayCanvas";
import { FeynmanDiagramCanvas } from "./FeynmanDiagramCanvas";
import { HydrogenAtomCanvas } from "./HydrogenAtomCanvas";

interface PlaygroundCanvasProps {
  readonly slug: string;
  /** Compact preview mode for cards (no controls, no popups). */
  readonly preview?: boolean;
}

/** Renders the interactive canvas that belongs to a playground entry. */
export function PlaygroundCanvas({ slug, preview = false }: PlaygroundCanvasProps) {
  switch (slug) {
    case "hydrogen-atom":
      return <HydrogenAtomCanvas preview={preview} />;
    case "beta-decay":
      return <BetaDecayCanvas preview={preview} />;
    case "feynman-diagrams":
      return <FeynmanDiagramCanvas preview={preview} />;
    default:
      return null;
  }
}

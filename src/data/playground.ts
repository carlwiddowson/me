export interface PlaygroundWriteupSection {
  readonly kicker: string;
  readonly heading: string;
  readonly paragraphs: readonly string[];
  readonly quote?: string;
}

export interface PlaygroundEntry {
  readonly index: string;
  readonly slug: string;
  readonly title: string;
  readonly year: string;
  readonly tags: readonly string[];
  readonly summary: string;
  /** Optional editorial write-up rendered below the experiment (hydrogen keeps its original inline copy). */
  readonly writeup?: readonly PlaygroundWriteupSection[];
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
  {
    index: "02",
    slug: "beta-decay",
    title: "Beta Decay",
    year: "2026",
    tags: ["WebGL", "Interactive", "Nuclear", "Canvas"],
    summary:
      "Watch a neutron turn into a proton through the weak force. Trigger β⁻ or β⁺ decay, slow it down to catch the virtual W boson, and inspect each particle along the way.",
    writeup: [
      {
        kicker: "01 · A Quark Changes Its Mind",
        heading: "Beta decay starts with a single quark.",
        paragraphs: [
          "A free neutron is not quite stable. Left alone, it lives on average about fifteen minutes before turning into a proton, an electron, and an electron antineutrino. The change happens deep inside: one of the neutron’s down quarks changes into an up quark, turning udd into uud.",
          "That change of flavour is the work of the weak interaction, the only force that can turn one kind of quark into another. In β⁻ decay the quark gives off a virtual W⁻ boson, which immediately becomes the electron and antineutrino. β⁺ decay runs the other way, with an up quark becoming a down quark, but only inside a proton-rich nucleus such as carbon-11, because a free proton is lighter than a neutron and has nothing to give.",
        ],
        quote: "“One quark changes flavour, and a neutron becomes a proton.”",
      },
      {
        kicker: "02 · The Missing Energy and Pauli’s Ghost",
        heading: "The electron never carries all of the energy.",
        paragraphs: [
          "Early measurements of beta decay were puzzling. If a neutron split into just a proton and an electron, the electron should always leave with the same energy. Instead its energy varied smoothly from decay to decay, as if some energy had gone missing.",
          "In 1930 Wolfgang Pauli suggested that a third, unseen particle carried the rest away. Enrico Fermi later named it the neutrino and built it into his theory of beta decay. It is neutral and almost massless, which is why it is drawn here as a faint dashed trail. The continuous beta energy spectrum is shared between the electron and the neutrino, and the total, about 0.782 MeV for a free neutron, always adds up.",
        ],
      },
      {
        kicker: "03 · Drawing a Virtual Boson",
        heading: "Slowing down something that cannot really be seen.",
        paragraphs: [
          "The W boson is heavy, about 80.4 GeV/c², far more than the energy released in beta decay. It can only exist briefly as a virtual particle, which is one reason the weak force reaches only about 10⁻¹⁸ m. The undulating line in this piece is a sketch of that short-lived propagator, not a photograph of anything.",
          "As in the Hydrogen Atom, a WebGL fragment shader draws the background as a quiet contour field that ripples outward from the weak vertex, and a canvas layer on top draws the nucleon, its three quarks, and the outgoing particles. Slow-Mo stretches the timeline so the W can be hovered and inspected mid-flight, and the readout underneath checks that charge, baryon number, and lepton number balance on both sides of the reaction.",
          "Distances and sizes are chosen for clarity. Quarks, nucleons, and the particles leaving them are not drawn to scale, and the straight-looking tracks are guides rather than measured paths.",
        ],
      },
    ],
  },
];

export function findPlaygroundEntry(slug: string): PlaygroundEntry | undefined {
  return PLAYGROUND.find((entry) => entry.slug === slug);
}

/** Entries are listed oldest first, so the most recent experiment is the last one. */
export function latestPlaygroundEntry(): PlaygroundEntry | undefined {
  return PLAYGROUND[PLAYGROUND.length - 1];
}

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
  /** Optional sourced quote shown on the detail page. */
  readonly quote?: PlaygroundQuote;
  /** Optional links to related work shown on the detail page. */
  readonly links?: readonly PlaygroundLink[];
}

export interface PlaygroundQuote {
  readonly text: string;
  readonly author: string;
  readonly source: string;
}

export interface PlaygroundLink {
  readonly label: string;
  readonly note: string;
  readonly href: string;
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
  {
    index: "03",
    slug: "feynman-diagrams",
    title: "Feynman Diagrams",
    year: "2026",
    tags: ["WebGL", "Interactive", "QED", "Canvas"],
    summary:
      "Four classic Feynman diagrams drawn along a time axis. Pick a process, play or scrub the interaction, and hover or tap each line and vertex to see what it stands for.",
    quote: {
      text: "You will have to brace yourselves for this — not because it is difficult to understand, but because it is absolutely ridiculous: All we do is draw little arrows on a piece of paper — that’s all!",
      author: "Richard P. Feynman",
      source: "QED: The Strange Theory of Light and Matter (1985), p. 24",
    },
    links: [
      {
        label: "The Feynman Lectures on Physics",
        note: "Caltech’s free online edition of the lectures",
        href: "https://www.feynmanlectures.caltech.edu/",
      },
      {
        label: "Nobel Lecture (1965)",
        note: "“The Development of the Space-Time View of Quantum Electrodynamics”",
        href: "https://www.nobelprize.org/prizes/physics/1965/feynman/lecture/",
      },
      {
        label: "Space-Time Approach to Quantum Electrodynamics (1949)",
        note: "Physical Review 76, 769–789, where the diagrams took shape",
        href: "https://doi.org/10.1103/PhysRev.76.769",
      },
      {
        label: "QED: The Strange Theory of Light and Matter (1985)",
        note: "His lectures on QED for a general audience",
        href: "https://en.wikipedia.org/wiki/QED:_The_Strange_Theory_of_Light_and_Matter",
      },
    ],
    writeup: [
      {
        kicker: "01 · Pictures That Calculate",
        heading: "A diagram is a term in a calculation.",
        paragraphs: [
          "Feynman diagrams began as a bookkeeping tool. In the late 1940s, calculations in quantum electrodynamics were long and hard to keep straight, and drawing the particles as lines made it easier to see which terms belonged together. Each line and vertex stands for a mathematical factor, and the whole picture stands for one contribution to the probability amplitude of a process.",
          "That is why the drawings here follow the usual conventions. Straight lines are fermions, wavy lines are photons or W bosons, and time runs upward. An arrow that points along time marks a particle; an arrow that points against time marks an antiparticle, which is how the positron, the antimuon, and the electron antineutrino are drawn.",
        ],
      },
      {
        kicker: "02 · Four Processes",
        heading: "Scattering, annihilation, and a weak decay.",
        paragraphs: [
          "Electron–electron scattering, called Møller scattering, shows two electrons exchanging a virtual photon. Electron–positron annihilation shows the pair turning into a virtual photon, which then creates a muon and an antimuon; this needs a total energy above about 211 MeV, twice the muon mass. Compton scattering shows a photon absorbed by an electron and another photon emitted, with the electron carrying on in between.",
          "The fourth diagram is beta decay, drawn at the quark level: a down quark becomes an up quark and emits a virtual W⁻, which becomes an electron and an electron antineutrino. It is the same process as the Beta Decay experiment, seen as a diagram.",
        ],
      },
      {
        kicker: "03 · Reading the Drawing",
        heading: "Play it through, then look closer.",
        paragraphs: [
          "Pressing play draws each diagram from the bottom upward along the time axis, and the slider lets you stop anywhere in between. Hovering or tapping a line opens a small card with the particle, its charge, and its mass. Hovering a vertex shows the coupling: each QED vertex contributes an amplitude proportional to the electron charge, and α ≈ 1/137.036 is the fine-structure constant.",
          "The background is the same contour field used elsewhere on this site. The diagrams themselves are schematic: the angles and lengths of the lines are chosen for clarity and do not represent measured momenta.",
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

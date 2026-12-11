export interface InitialOption {
  id: string;
  label: string;
  src: string;
  avaraSrc?: string;
  sourceUrl: string;
  kind: "library" | "generated";
}

export const DEFAULT_INITIAL_ID = "wiggly";

export const INITIALS: readonly InitialOption[] = [
  {
    id: "filled",
    label: "Filled",
    src: "/rootring/initials/filled.svg",
    sourceUrl: "https://alembic.space/dropcaps/filled/glyphs/L.svg",
    kind: "library",
  },
  {
    id: "floral",
    label: "Floral",
    src: "/rootring/initials/floral.svg",
    sourceUrl: "https://alembic.space/dropcaps/floral/glyphs/L.svg",
    kind: "library",
  },
  {
    id: "floral-squares",
    label: "Floral squares",
    src: "/rootring/initials/floral-squares.svg",
    sourceUrl: "https://alembic.space/dropcaps/floral-squares/L.svg",
    kind: "library",
  },
  {
    id: "wiggly",
    label: "Wiggly",
    src: "/rootring/initials/wiggly.svg",
    avaraSrc: "/rootring/initials/wiggly-avara.svg",
    sourceUrl: "https://alembic.space/dropcaps/wiggly/glyphs/L.svg",
    kind: "library",
  },
  {
    id: "blackletter-circle",
    label: "Blackletter circle",
    src: "/rootring/initials/blackletter-circle.png",
    sourceUrl: "https://alembic.space/editor?dev=1",
    kind: "generated",
  },
  {
    id: "uncial-square",
    label: "Uncial square",
    src: "/rootring/initials/uncial-square.png",
    sourceUrl: "https://alembic.space/editor?dev=1",
    kind: "generated",
  },
  {
    id: "blackletter-shield",
    label: "Blackletter shield",
    src: "/rootring/initials/blackletter-shield.png",
    sourceUrl: "https://alembic.space/editor?dev=1",
    kind: "generated",
  },
  {
    id: "swash-arch",
    label: "Swash arch",
    src: "/rootring/initials/swash-arch.png",
    sourceUrl: "https://alembic.space/editor?dev=1",
    kind: "generated",
  },
  {
    id: "roman-quatrefoil",
    label: "Roman quatrefoil",
    src: "/rootring/initials/roman-quatrefoil.png",
    sourceUrl: "https://alembic.space/editor?dev=1",
    kind: "generated",
  },
  {
    id: "cursive-foliage",
    label: "Cursive foliage",
    src: "/rootring/initials/cursive-foliage.png",
    sourceUrl: "https://alembic.space/editor?dev=1",
    kind: "generated",
  },
];

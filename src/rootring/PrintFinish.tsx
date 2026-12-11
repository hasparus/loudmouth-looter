import { createMemo } from "solid-js";

import styles from "./RootringArtwork.module.css";

const TILE_SIZE = 8;
const BAYER_4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const QUADRANTS = [0, 2, 3, 1];
const BAYER = Array.from({ length: TILE_SIZE ** 2 }, (_, index) => {
  const x = index % TILE_SIZE;
  const y = Math.floor(index / TILE_SIZE);
  return (
    4 * (BAYER_4[(y % 4) * 4 + (x % 4)] ?? 0) +
    (QUADRANTS[Math.floor(y / 4) * 2 + Math.floor(x / 4)] ?? 0)
  );
});
const thresholdTile = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 8 8">${BAYER.map(
    (value, index) => {
      const shade = Math.round(((value + 0.5) / BAYER.length) * 255);
      return `<rect x="${index % TILE_SIZE}" y="${Math.floor(index / TILE_SIZE)}" width="1" height="1" fill="rgb(${shade},${shade},${shade})"/>`;
    },
  ).join("")}</svg>`,
)}`;

interface Props {
  id: string;
  amount: number;
  levels: number;
}

export function PrintFinish(props: Props) {
  const shades = createMemo(() => {
    const levels = props.levels;
    return Array.from({ length: levels }, (_, index) =>
      (index / (levels - 1)).toFixed(6),
    ).join(" ");
  });
  return (
    <svg
      class={styles.printDefinitions}
      width="0"
      height="0"
      aria-hidden="true"
    >
      <defs>
        <filter
          id={props.id}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          color-interpolation-filters="sRGB"
        >
          <feImage
            href={thresholdTile}
            x="0"
            y="0"
            width={TILE_SIZE}
            height={TILE_SIZE}
            preserveAspectRatio="none"
            result="thresholdTile"
          />
          <feTile in="thresholdTile" result="threshold" />
          <feComposite
            in="SourceGraphic"
            in2="threshold"
            operator="arithmetic"
            k2={(props.levels - 1) / props.levels}
            k3={1 / props.levels}
            result="biased"
          />
          <feComponentTransfer in="biased" result="quantized">
            <feFuncR type="discrete" tableValues={shades()} />
            <feFuncG type="discrete" tableValues={shades()} />
            <feFuncB type="discrete" tableValues={shades()} />
          </feComponentTransfer>
          <feComposite
            in="quantized"
            in2="SourceGraphic"
            operator="arithmetic"
            k2={props.amount}
            k3={1 - props.amount}
          />
        </filter>
      </defs>
    </svg>
  );
}

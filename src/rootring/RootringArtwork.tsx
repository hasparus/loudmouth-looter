import { createUniqueId, Show } from "solid-js";

import { SITE_BLURB, SITE_NAME, SITE_OG_IMAGE } from "../lib/siteMeta";
import { Parchment } from "./Parchment";
import { PrintFinish } from "./PrintFinish";
import styles from "./RootringArtwork.module.css";

export type RootringFormat = "banner" | "brick";

interface Props {
  format: RootringFormat;
  initialSrc: string;
  exportId?: string;
}

export function RootringArtwork(props: Props) {
  const printFilterId = `rootring-print-${createUniqueId()}`;
  return (
    <>
      <PrintFinish
        id={printFilterId}
        amount={props.format === "banner" ? 0.55 : 0.15}
        levels={props.format === "banner" ? 8 : 16}
      />
      <div
        class={styles.artwork}
        style={{ "--print-filter": `url("#${printFilterId}")` }}
        data-format={props.format}
        data-export={props.exportId}
        role="img"
        aria-label={`${SITE_NAME} — ${SITE_BLURB}`}
      >
        <Parchment
          width={props.format === "banner" ? 466 : 88}
          height={props.format === "banner" ? 58 : 31}
        />
        <div class={styles.illustration}>
          <img src={SITE_OG_IMAGE} alt="" loading="eager" draggable={false} />
        </div>
        <span class={styles.initial} aria-hidden="true">
          <img
            src={props.initialSrc}
            alt=""
            loading="eager"
            draggable={false}
          />
        </span>
        <div class={styles.title} aria-hidden="true">
          <span class={styles.loudmouth}>oudmouth</span>
          <span class={styles.looter}>Looter</span>
        </div>
        <Show when={props.format === "banner"}>
          <p class={styles.tagline} aria-hidden="true">
            {SITE_BLURB}
          </p>
        </Show>
      </div>
    </>
  );
}

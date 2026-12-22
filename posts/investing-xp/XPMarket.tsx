import { createMemo, For, type JSX } from "solid-js";

import styles from "./XPMarket.module.css";

type XPMarketProps = {
  children: JSX.Element;
  positions: [player: string, side: boolean, xp: number][];
};

export function XPMarket(props: XPMarketProps) {
  const totals = createMemo(() => {
    let pot = 0;
    let yes = 0;
    for (const [, side, xp] of props.positions) {
      pot += xp;
      if (side) yes += xp;
    }
    return { pot, yesPercent: Math.round((100 * yes) / pot) };
  });

  return (
    <article class={styles.market}>
      <div class={styles.question}>{props.children}</div>
      <div class={styles.split}>
        <span data-side="Yes">Yes {totals().yesPercent}%</span>
        <span data-side="No">No {100 - totals().yesPercent}%</span>
      </div>
      <div class={styles.bar} aria-hidden="true">
        <span style={{ width: `${totals().yesPercent}%` }} />
      </div>
      <dl class={styles.positions}>
        <For each={props.positions}>
          {([player, side, xp]) => {
            const label = side ? "Yes" : "No";
            return (
              <div>
                <dt>{player}</dt>
                <dd data-side={label}>{label}</dd>
                <dd>{xp} XP</dd>
              </div>
            );
          }}
        </For>
      </dl>
      <div class={styles.volume}>{totals().pot} XP volume</div>
    </article>
  );
}

import type { JSX } from "solid-js";

import styles from "./Compendium.module.css";

export function Compendium(props: { children: JSX.Element }) {
  return <section class={styles.compendium}>{props.children}</section>;
}

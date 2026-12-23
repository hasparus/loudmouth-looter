import { onCleanup, onMount } from "solid-js";

import styles from "./AssociatesCue.module.css";

export function AssociatesCue() {
  onMount(() => {
    const link = document.querySelector<HTMLAnchorElement>(
      'a[href="#associates-bond"]',
    );
    const figure = document.getElementById("associates-bond");
    if (!link || !figure) throw new Error("Associates bond target missing");

    const onClick = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !matchMedia("(min-width: 1100px)").matches ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      event.preventDefault();
      figure.classList.remove(styles.shake!);
      void figure.offsetWidth;
      figure.classList.add(styles.shake!);
    };
    const onEnd = () => figure.classList.remove(styles.shake!);
    link.addEventListener("click", onClick);
    figure.addEventListener("animationend", onEnd);
    onCleanup(() => {
      link.removeEventListener("click", onClick);
      figure.removeEventListener("animationend", onEnd);
    });
  });

  return null;
}

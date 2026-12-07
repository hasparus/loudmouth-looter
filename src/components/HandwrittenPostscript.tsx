import type { JSX } from "solid-js";

export function HandwrittenPostscript(props: { children: JSX.Element }) {
  return (
    <footer class="font-hand [&_a]:decoration-link-600! [&_a]:dark:decoration-link-400! mt-1.5 space-y-1 text-2xl md:ms-[min(3vw,2rem)] md:text-3xl [&_a]:decoration-2 [&>p]:leading-[inherit]!">
      {props.children}
    </footer>
  );
}

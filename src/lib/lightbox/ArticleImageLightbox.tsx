import { createSignal, onCleanup, onMount, Show } from "solid-js";

import type { ImageOpenRequest } from "./ImageLightbox";

const IMAGE_FRAME =
  ".zaduma-prose-grid a[zaduma-image][data-image-original-width]";

type ViewerModule = typeof import("./ImageLightbox");

export function ArticleImageLightbox() {
  const [viewer, setViewer] = createSignal<ViewerModule>();
  const [request, setRequest] = createSignal<ImageOpenRequest>();

  onMount(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    onCleanup(() => listeners.abort());

    let pending: Promise<ViewerModule | undefined> | undefined;
    function warm() {
      pending ??= import("./ImageLightbox").catch((): undefined => {
        pending = undefined;
      });
      return pending;
    }

    for (const trigger of document.querySelectorAll<HTMLAnchorElement>(
      IMAGE_FRAME,
    )) {
      const thumbnail = trigger.querySelector("img");
      const width = Number(trigger.dataset.imageOriginalWidth);
      const height = Number(trigger.dataset.imageOriginalHeight);
      if (!thumbnail || !width || !height) continue;

      const caption =
        trigger
          .closest("figure")
          ?.querySelector("figcaption")
          ?.textContent?.trim() || thumbnail.alt;
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-expanded", "false");

      const preload = () => void warm();
      trigger.addEventListener("pointerenter", preload, { once: true, signal });
      trigger.addEventListener("focus", preload, { once: true, signal });
      trigger.addEventListener(
        "click",
        (event) => {
          if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          )
            return;
          event.preventDefault();
          const image = {
            trigger,
            thumbnail,
            width,
            height,
            caption,
            animate: event.detail > 0,
          };
          const loaded = viewer();
          if (loaded) {
            setRequest(image);
            return;
          }
          void warm().then((module) => {
            if (signal.aborted) return;
            if (!module) {
              window.location.assign(trigger.href);
              return;
            }
            setRequest(image);
            setViewer(module);
          });
        },
        { signal },
      );

      onCleanup(() => {
        trigger.removeAttribute("aria-haspopup");
        trigger.removeAttribute("aria-expanded");
        delete trigger.dataset.imageGhost;
      });
    }
  });

  return (
    <Show when={viewer()} keyed>
      {({ ImageLightbox }) => <ImageLightbox request={request()} />}
    </Show>
  );
}

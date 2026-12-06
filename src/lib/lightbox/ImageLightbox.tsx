import {
  createSignal,
  createUniqueId,
  type JSX,
  onCleanup,
  Show,
} from "solid-js";
import { Portal } from "solid-js/web";

import styles from "./image-lightbox.module.css";

export interface ImageLightboxProps {
  src: string;
  previewSrc: string;
  alt: string;
  width: number;
  height: number;
  caption?: string | undefined;
  children: JSX.Element;
}

export function ImageLightbox(props: ImageLightboxProps) {
  const captionId = createUniqueId();
  const [opened, setOpened] = createSignal(false);
  const [zoomed, setZoomed] = createSignal(false);
  const [loaded, setLoaded] = createSignal(false);
  const [failed, setFailed] = createSignal(false);
  const [caption, setCaption] = createSignal("");
  const [pull, setPull] = createSignal(0);
  let trigger: HTMLAnchorElement | undefined;
  let dialog: HTMLDialogElement | undefined;
  let viewport: HTMLDivElement | undefined;
  let picture: HTMLDivElement | undefined;
  let closeButton: HTMLButtonElement | undefined;
  let request: HTMLImageElement | undefined;
  let disposed = false;
  let closing = false;
  let keyboardOpen = false;
  let unlock: (() => void) | undefined;
  let motion: Animation[] = [];
  let drag:
    | { id: number; x: number; y: number; time: number; pan: boolean }
    | undefined;
  let backdropPress = false;

  const reducedMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function lockScroll() {
    const root = document.documentElement;
    const overflow = root.style.overflow;
    const padding = root.style.paddingInlineEnd;
    const gap = window.innerWidth - root.clientWidth;
    if (gap > 0) {
      root.style.paddingInlineEnd = `${Number.parseFloat(getComputedStyle(root).paddingInlineEnd) + gap}px`;
    }
    root.style.overflow = "hidden";
    unlock = () => {
      root.style.overflow = overflow;
      root.style.paddingInlineEnd = padding;
      unlock = undefined;
    };
  }

  async function animate(
    element: HTMLElement,
    frames: Keyframe[],
    duration: number,
  ) {
    const animation = element.animate(frames, {
      duration,
      easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      fill: "both",
    });
    motion.push(animation);
    await Promise.allSettled([animation.finished]);
    animation.cancel();
    motion = motion.filter((active) => active !== animation);
  }

  function stopMotion() {
    for (const animation of motion) animation.cancel();
    motion = [];
  }

  function thumbnailTransform() {
    const image = trigger?.querySelector("img");
    if (!image || !picture) return;
    const from = image.getBoundingClientRect();
    const to = picture.getBoundingClientRect();
    if (!from.width || !from.height || !to.width || !to.height) return;
    if (from.bottom < 0 || from.top > innerHeight) return;
    return `translate(${from.x + from.width / 2 - to.x - to.width / 2}px, ${from.y + from.height / 2 - to.y - to.height / 2}px) scale(${from.width / to.width}, ${from.height / to.height})`;
  }

  function loadOriginal() {
    if (loaded() || request) return;
    setFailed(false);
    request = new Image();
    request.src = props.src;
    void request
      .decode()
      .then(() => {
        if (disposed) return;
        setLoaded(true);
        request = undefined;
      })
      .catch(() => {
        if (disposed) return;
        setFailed(true);
        request = undefined;
      });
  }

  function open(event: MouseEvent) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      !dialog
    )
      return;
    event.preventDefault();
    if (dialog.open) return;
    keyboardOpen = event.detail === 0;
    closing = false;
    setZoomed(false);
    setPull(0);
    setCaption(
      props.caption ??
        trigger
          ?.closest("figure")
          ?.querySelector("figcaption")
          ?.textContent?.trim()
          .replaceAll(/\s+/g, " ") ??
        props.alt,
    );
    lockScroll();
    setOpened(true);
    dialog.showModal();
    closeButton?.focus({ preventScroll: true });
    loadOriginal();
    requestAnimationFrame(() => {
      if (
        !dialog?.open ||
        closing ||
        !picture ||
        keyboardOpen ||
        reducedMotion()
      )
        return;
      const transform = thumbnailTransform();
      if (transform)
        void animate(picture, [{ transform }, { transform: "none" }], 240);
    });
  }

  function finishClose() {
    if (!opened() && !unlock) return;
    stopMotion();
    dialog?.close();
    setOpened(false);
    setZoomed(false);
    setPull(0);
    drag = undefined;
    closing = false;
    unlock?.();
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  }

  async function close() {
    if (!dialog?.open || closing) return;
    closing = true;
    stopMotion();
    if (!reducedMotion() && !keyboardOpen) {
      const animations = [
        animate(dialog, [{ opacity: 1 }, { opacity: 0 }], 180),
      ];
      const transform = !zoomed() && !pull() ? thumbnailTransform() : undefined;
      if (picture && transform)
        animations.push(
          animate(picture, [{ transform: "none" }, { transform }], 180),
        );
      await Promise.all(animations);
    }
    finishClose();
  }

  function toggleZoom() {
    stopMotion();
    setZoomed(!zoomed());
    requestAnimationFrame(() => {
      if (!viewport) return;
      viewport.scrollTo({
        left: zoomed() ? (viewport.scrollWidth - viewport.clientWidth) / 2 : 0,
        top: zoomed() ? (viewport.scrollHeight - viewport.clientHeight) / 2 : 0,
        behavior: "instant",
      });
      if (zoomed()) viewport.focus({ preventScroll: true });
    });
  }

  const onKeyDown: JSX.EventHandler<HTMLDialogElement, KeyboardEvent> = (
    event,
  ) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (
      (["+", "="].includes(event.key) && !zoomed()) ||
      (["-", "0"].includes(event.key) && zoomed())
    ) {
      event.preventDefault();
      toggleZoom();
    }
  };

  const onPointerDown: JSX.EventHandler<HTMLDivElement, PointerEvent> = (
    event,
  ) => {
    if (!event.isPrimary) {
      drag = undefined;
      setPull(0);
      return;
    }
    if (event.button !== 0 || (!zoomed() && event.pointerType !== "touch"))
      return;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
      pan: zoomed(),
    };
    if (zoomed() && event.pointerType === "mouse")
      event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove: JSX.EventHandler<HTMLDivElement, PointerEvent> = (
    event,
  ) => {
    if (!drag || drag.id !== event.pointerId) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (Math.abs(x) > 5 || Math.abs(y) > 5) backdropPress = false;
    if (drag.pan) {
      if (event.pointerType !== "mouse" || !viewport) return;
      viewport.scrollBy(-x, -y);
      drag.x = event.clientX;
      drag.y = event.clientY;
    } else if (y > 8 && y > Math.abs(x) * 1.2) {
      event.currentTarget.setPointerCapture(event.pointerId);
      setPull(y);
    }
  };

  const onPointerUp: JSX.EventHandler<HTMLDivElement, PointerEvent> = (
    event,
  ) => {
    if (!drag || drag.id !== event.pointerId) return;
    const distance = pull();
    const elapsed = Math.max(1, event.timeStamp - drag.time);
    drag = undefined;
    if (distance > 100 || (distance > 24 && distance / elapsed > 0.4))
      void close();
    else setPull(0);
  };

  onCleanup(() => {
    disposed = true;
    stopMotion();
    unlock?.();
    if (dialog?.open) dialog.close();
  });

  return (
    <>
      <a
        class={styles["image-lightbox-trigger"]}
        href={props.src}
        aria-label={`Enlarge image: ${props.alt || "Article image"}`}
        aria-haspopup="dialog"
        aria-expanded={opened()}
        onClick={open}
        ref={trigger}
      >
        {props.children}
      </a>
      <Portal>
        <dialog
          class={styles["image-lightbox"]}
          aria-label="Image viewer"
          aria-describedby={captionId}
          data-zoomed={zoomed() || undefined}
          data-pulling={pull() > 0 || undefined}
          style={{ "--lightbox-pull": `${pull()}px` }}
          onCancel={(event) => {
            event.preventDefault();
            keyboardOpen = true;
            void close();
          }}
          onClose={() => {
            if (!dialog?.open) finishClose();
          }}
          onKeyDown={onKeyDown}
          onPointerDown={(event) => {
            backdropPress =
              event.button === 0 &&
              (event.target === dialog || event.target === viewport);
          }}
          onPointerUp={(event) => {
            if (
              backdropPress &&
              event.button === 0 &&
              !drag &&
              !pull() &&
              (event.target === dialog || event.target === viewport)
            )
              void close();
            backdropPress = false;
          }}
          ref={dialog}
        >
          <header class={styles["image-lightbox-toolbar"]}>
            <a
              class={styles["image-lightbox-control"]}
              href={props.src}
              target="_blank"
              rel="noreferrer"
              aria-label="Open original image"
              title="Open original image"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                aria-hidden="true"
              >
                <path d="M14 4h6v6M20 4l-9 9M10 4H4v16h16v-6" />
              </svg>
            </a>
            <button
              type="button"
              class={styles["image-lightbox-control"]}
              aria-label={
                zoomed() ? "Fit image to screen" : "View original size"
              }
              aria-pressed={zoomed()}
              title={zoomed() ? "Fit to screen (0)" : "Original size (+)"}
              onClick={toggleZoom}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                aria-hidden="true"
              >
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m16 16 5 5M7 10.5h7" />
                <Show when={!zoomed()}>
                  <path d="M10.5 7v7" />
                </Show>
              </svg>
            </button>
            <button
              type="button"
              class={styles["image-lightbox-control"]}
              aria-label="Close image viewer"
              title="Close (Esc)"
              onClick={() => void close()}
              ref={closeButton}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                aria-hidden="true"
              >
                <path d="m6 6 12 12M6 18 18 6" />
              </svg>
            </button>
          </header>
          <div
            class={styles["image-lightbox-viewport"]}
            role="region"
            aria-label={
              zoomed()
                ? "Full-size image; scroll or use arrow keys to pan"
                : "Image"
            }
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll region must be focusable for native arrow-key panning
            tabIndex={zoomed() ? 0 : -1}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              drag = undefined;
              setPull(0);
            }}
            ref={viewport}
          >
            <Show when={opened()}>
              <div
                class={styles["image-lightbox-picture"]}
                style={{
                  "--lightbox-ratio": props.width / props.height,
                  "--lightbox-width": `${props.width}px`,
                }}
                ref={picture}
              >
                <img
                  src={loaded() ? props.src : props.previewSrc}
                  width={props.width}
                  height={props.height}
                  alt={props.alt}
                  draggable={false}
                />
              </div>
            </Show>
          </div>
          <footer class={styles["image-lightbox-caption"]} id={captionId}>
            <p>{caption()}</p>
            <Show when={failed()}>
              <p role="status">
                The full-size image couldn’t load. Showing the preview.
              </p>
            </Show>
          </footer>
        </dialog>
      </Portal>
    </>
  );
}

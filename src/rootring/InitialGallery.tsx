import { createMemo, createSignal, For, onMount, Show } from "solid-js";

import { DEFAULT_INITIAL_ID, type InitialOption } from "./initials";
import styles from "./InitialGallery.module.css";
import { RootringArtwork } from "./RootringArtwork";

interface Props {
  options: readonly InitialOption[];
}

export function InitialGallery(props: Props) {
  const [selectedId, setSelectedId] = createSignal(DEFAULT_INITIAL_ID);
  const [ready, setReady] = createSignal(false);
  const [useAvara, setUseAvara] = createSignal(true);
  const [printFinish, setPrintFinish] = createSignal(true);
  const selected = createMemo(
    () =>
      props.options.find((option) => option.id === selectedId()) ??
      props.options[0],
  );

  function persist(id: string) {
    const url = new URL(window.location.href);
    url.searchParams.set("initial", id);
    const option = props.options.find((item) => item.id === id);
    if (option?.avaraSrc)
      url.searchParams.set("letter", useAvara() ? "avara" : "original");
    else url.searchParams.delete("letter");
    window.history.replaceState(null, "", url);
  }

  function choose(id: string) {
    setSelectedId(id);
    persist(id);
  }

  function changeLetter(checked: boolean) {
    setUseAvara(checked);
    const id = selected()?.id;
    if (id) persist(id);
  }

  function sourceFor(option: InitialOption) {
    return useAvara() ? (option.avaraSrc ?? option.src) : option.src;
  }

  onMount(() => {
    const parameters = new URL(window.location.href).searchParams;
    const id = parameters.get("initial");
    if (id && props.options.some((option) => option.id === id))
      setSelectedId(id);
    setUseAvara(parameters.get("letter") !== "original");
    setReady(true);
  });

  return (
    <div
      class={styles.gallery}
      data-initial-gallery
      data-ready={ready()}
      data-selected-initial={selected()?.id}
      data-letter-form={
        selected()?.avaraSrc && useAvara() ? "avara" : "original"
      }
      data-rootring-gallery
      data-print-finish={printFinish() ? "on" : "off"}
    >
      <section aria-labelledby="initial-options-title">
        <h2 id="initial-options-title">
          {props.options.length} Alembic initials.
        </h2>
        <p class={styles.description}>
          Original letterforms below. For Wiggly, toggle an Avara L in the
          preview without rebuilding its ornament.
        </p>
        <ol
          class={styles.choices}
          style={{ "--initial-columns": Math.min(props.options.length, 5) }}
        >
          <For each={props.options}>
            {(option, index) => (
              <li>
                <button
                  class={styles.choice}
                  type="button"
                  aria-pressed={selected()?.id === option.id}
                  aria-label={`Try initial ${index() + 1}: ${option.label}`}
                  onClick={() => choose(option.id)}
                >
                  <span class={styles.number}>{index() + 1}</span>
                  <img src={option.src} alt="" width="88" height="96" />
                  <span class={styles.label}>{option.label}</span>
                  <small class={styles.kind}>
                    {option.kind === "library"
                      ? "Library"
                      : "Generated in Alembic"}
                  </small>
                </button>
              </li>
            )}
          </For>
        </ol>
      </section>

      <Show when={selected()}>
        {(option) => (
          <section aria-labelledby="selected-initial-title">
            <div class={styles.selectedHeading}>
              <h2 id="selected-initial-title">{option().label}</h2>
              <a href={option().sourceUrl} target="_blank" rel="noreferrer">
                Alembic source ↗
              </a>
            </div>
            <div class={styles.controls}>
              <Show when={option().avaraSrc}>
                <label class={styles.printControl}>
                  <input
                    type="checkbox"
                    checked={useAvara()}
                    onChange={(event) =>
                      changeLetter(event.currentTarget.checked)
                    }
                    aria-controls="selected-artwork"
                  />
                  Use Avara L
                </label>
              </Show>
              <label class={styles.printControl}>
                <input
                  type="checkbox"
                  checked={printFinish()}
                  onChange={(event) =>
                    setPrintFinish(event.currentTarget.checked)
                  }
                  aria-controls="selected-artwork"
                />
                Preview print finish
              </label>
            </div>
            <div id="selected-artwork">
              <div
                class={styles.enlarged}
                aria-label="Selected banner enlarged two times"
              >
                <div class={styles.zoom}>
                  <RootringArtwork
                    format="banner"
                    initialSrc={sourceFor(option())}
                  />
                </div>
              </div>
              <div class={styles.nativePreviews}>
                <figure>
                  <figcaption>Banner · 468 × 60 · actual size</figcaption>
                  <div class={styles.nativeBanner}>
                    <RootringArtwork
                      format="banner"
                      initialSrc={sourceFor(option())}
                      exportId="banner"
                    />
                  </div>
                </figure>
                <figure>
                  <figcaption>Brick · 88 × 31 · actual size</figcaption>
                  <div class={styles.nativeBrick}>
                    <RootringArtwork
                      format="brick"
                      initialSrc={sourceFor(option())}
                      exportId="brick"
                    />
                  </div>
                </figure>
              </div>
            </div>
            <p class={styles.note}>
              The initial and letter choice are kept in the page URL. Changing
              this preview does not overwrite the saved PNGs.
            </p>
          </section>
        )}
      </Show>
    </div>
  );
}

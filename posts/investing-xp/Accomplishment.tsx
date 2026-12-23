import type { JSX } from "solid-js";

type AccomplishmentProps = {
  recipient: string;
  from: string;
  children: JSX.Element;
};

export function Accomplishment(props: AccomplishmentProps) {
  return (
    <figure class="border-neu-400 dark:border-neu-600 mt-2 break-inside-avoid border-b-3 border-double pb-3">
      <div class="flex flex-wrap items-center gap-2 font-serif text-xl/[1.3] font-bold">
        <svg
          aria-hidden="true"
          class="text-accent-800 dark:text-accent-400 w-[1.6rem] flex-none"
          viewBox="0 0 32 40"
          fill="currentColor"
        >
          <path d="M6 22 2 38l7-4 4 5 3-13 3 13 4-5 7 4-4-16Z" />
          <path
            fill-rule="evenodd"
            d="m16 0 4 3 5-.2 1.4 4.8 4 3-1.6 4.7 1.6 4.7-4 3-1.4 4.8-5-.2-4 3-4-3-5 .2L5.6 23l-4-3 1.6-4.7-1.6-4.7 4-3L7 2.8l5 .2Z
               M16 5a10.3 10.3 0 1 0 0 20.6A10.3 10.3 0 1 0 16 5"
          />
          <path d="m16 7 2.5 5.8 5.5 2.5-5.5 2.5-2.5 5.8-2.5-5.8L8 15.3l5.5-2.5Z" />
        </svg>
        {props.recipient}
        <span class="border-neu-400 dark:border-neu-600 flex-1 border-t" />
      </div>
      <blockquote class="mx-4 mt-3 mb-1">{props.children}</blockquote>
      <figcaption class="font-hand! px-4! text-right text-[1.6rem]/[1.1]! not-italic!">
        ~ {props.from}
      </figcaption>
    </figure>
  );
}

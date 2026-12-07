import { markdown } from "yace/highlighters/markdown";

import { handleMarkdownKey } from "../../../src/lib/comments/editorKeys";
import { commentMarkdown } from "../../../src/lib/comments/markdown";

const highlight = markdown();

const entries = JSON.parse(
  document.querySelector("#sample-thread").textContent,
);
const discussion = document.querySelector(".discussion");
const threads = document.querySelector("#threads");
const addButton = discussion.querySelector('[data-action="add"]');
const newComment = document.querySelector("#new-comment");
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const theme = document.querySelector("#theme");
const folded = new Set();
const drafts = new Map();
let composing = null;

const find = (id) => entries.find((entry) => entry.id === id);
const rootOf = (entry) => (entry.parent ? rootOf(find(entry.parent)) : entry);
const repliesTo = (root) =>
  entries.filter((entry) => entry.parent && rootOf(entry).id === root.id);

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

function comment(entry) {
  const name = escapeHtml(entry.name);
  const parent = entry.parent && find(entry.parent);
  const nested = parent?.parent;
  const date = dateFormat.format(new Date(entry.date));
  const source = entry.source
    ? `<a class="external-source" href="${escapeHtml(entry.source)}" rel="ugc nofollow">${entry.kind === "mention" ? "Mention" : "Reply"} from ${new URL(entry.source).hostname}</a>`
    : "";
  return `<article id="entry-${entry.id}" class="comment" tabindex="-1" aria-labelledby="byline-${entry.id}">
    <header class="byline">
      <div class="comment-person">
        <h3 id="byline-${entry.id}"${entry.author ? " data-site-author" : ""}>${name}</h3>
        ${nested ? `<a href="#entry-${parent.id}" class="parent-link" data-parent="${parent.id}" aria-label="In reply to ${escapeHtml(parent.name)}">to ${escapeHtml(parent.name)}</a>` : ""}
      </div>
      <div class="comment-meta">
        <time datetime="${entry.date}">${date}</time>
        <button type="button" class="quiet-action reply-action zaduma-hover-before" data-action="reply" data-id="${entry.id}"
          aria-label="Reply to ${name}" aria-expanded="${composing === entry.id}">Reply</button>
      </div>
    </header>
    <div class="comment-copy zaduma-prose">${commentMarkdown.render(entry.body)}</div>
    ${source}
    ${composing === entry.id ? "<div data-composer-slot></div>" : ""}
  </article>`;
}

function replyThread(root, replies) {
  const count = replies.length;
  const label = count === 1 ? "1 reply" : `${count} replies`;
  const expanded = !folded.has(root.id);
  const name = escapeHtml(root.name);
  return `<div class="thread-replies">
    <button type="button" class="quiet-action disclosure zaduma-hover-before" data-action="toggle" data-id="${root.id}"
      aria-controls="replies-${root.id}" aria-expanded="${expanded}" aria-label="${expanded ? "Hide replies to" : `Show ${label} to`} ${name}">
      <span class="fold-marker" aria-hidden="true"></span>
      <span class="fold-count">${label}</span>
    </button>
    <div class="reply-list" id="replies-${root.id}" ${expanded ? "" : "hidden"}>
      ${replies.map(comment).join("")}
    </div>
  </div>`;
}

function render() {
  addButton.setAttribute("aria-expanded", String(composing === "new"));
  newComment.replaceChildren();
  threads.innerHTML = entries
    .filter((entry) => !entry.parent)
    .map((root) => {
      const replies = repliesTo(root);
      return `<div class="thread-root">
      ${comment(root)}
      ${replies.length ? replyThread(root, replies) : ""}
    </div>`;
    })
    .join("");

  if (composing === null) return;
  const target = composing === "new" ? null : find(composing);
  const slot = target
    ? discussion.querySelector("[data-composer-slot]")
    : newComment;
  const form = document
    .querySelector("#composer")
    .content.firstElementChild.cloneNode(true);
  form.setAttribute("aria-labelledby", "composer-title");
  form.querySelector("h3").textContent = target
    ? `Reply to ${target.name}`
    : "Leave a comment";
  form.querySelector('[for="comment-body"]').textContent = target
    ? "Reply"
    : "Comment";
  form.querySelector('[type="submit"]').textContent = target
    ? "Add reply to preview"
    : "Add comment to preview";
  const draft = drafts.get(composing);
  if (draft) {
    form.elements.name.value = draft.name;
    form.elements.body.value = draft.body;
  }
  slot.replaceChildren(form);
  const textarea = form.elements.body;
  const editor = textarea.parentElement;
  const layer = textarea.nextElementSibling;
  const paint = () => {
    layer.innerHTML = highlight(textarea.value) + "<br>";
  };
  paint();
  editor.dataset.ready = "";
  textarea.addEventListener("input", paint);
  textarea.addEventListener("keydown", (event) =>
    handleMarkdownKey(textarea, event),
  );
}

function updateTheme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  theme.setAttribute("aria-pressed", String(dark));
}
updateTheme(matchMedia("(prefers-color-scheme: dark)").matches);
theme.addEventListener("click", () =>
  updateTheme(theme.getAttribute("aria-pressed") !== "true"),
);

discussion.addEventListener("click", (event) => {
  const link = event.target.closest("[data-parent]");
  if (link) {
    event.preventDefault();
    document.getElementById("entry-" + link.dataset.parent)?.focus();
    return;
  }

  const control = event.target.closest("[data-action]");
  if (!control) return;
  const { action, id } = control.dataset;

  if (action === "reply" || action === "add") {
    composing = id ?? "new";
    render();
    const form = discussion.querySelector(
      'form[aria-labelledby="composer-title"]',
    );
    (form.elements.name.value
      ? form.elements.body
      : form.elements.name
    ).focus();
  } else if (action === "cancel") {
    const target = composing;
    composing = null;
    render();
    const trigger =
      target === "new"
        ? addButton
        : discussion.querySelector(
            `[data-action="reply"][data-id="${target}"]`,
          );
    trigger.focus();
  } else if (action === "toggle") {
    const list = document.getElementById("replies-" + id);
    list.hidden = !list.hidden;
    if (list.hidden) folded.add(id);
    else folded.delete(id);
    control.setAttribute("aria-expanded", String(!list.hidden));
    const action = list.hidden
      ? `Show ${control.querySelector(".fold-count").textContent} to`
      : "Hide replies to";
    control.setAttribute("aria-label", `${action} ${find(id).name}`);
  }
});

const externalComposer = document.getElementById("external-composer");

discussion.addEventListener("input", ({ target }) => {
  if (target.form === externalComposer) return;
  target.setCustomValidity("");
  const { name, body } = target.form.elements;
  drafts.set(composing, { name: name.value, body: body.value });
});

discussion.addEventListener("submit", (event) => {
  event.preventDefault();
  if (event.target === externalComposer) {
    document.getElementById("external-result").textContent =
      "This preview simulates link submission. The live site checks the link before review.";
    return;
  }
  const { name, body } = event.target.elements;
  for (const [field, message] of [
    [name, "Enter a name."],
    [body, "Enter a comment or reply."],
  ]) {
    if (field.value.trim()) continue;
    field.setCustomValidity(message);
    field.reportValidity();
    return;
  }

  const parent = composing === "new" ? null : composing;
  const entry = {
    id: "preview-" + entries.length,
    parent,
    name: name.value.trim(),
    body: body.value,
    date: new Date().toISOString().slice(0, 10),
  };
  entries.push(entry);
  folded.delete(rootOf(entry).id);
  drafts.delete(composing);
  composing = null;
  render();
  document.querySelector("#status").textContent = parent
    ? "Reply added to this preview."
    : "Comment added to this preview.";
  document.getElementById("entry-" + entry.id).focus();
});

render();

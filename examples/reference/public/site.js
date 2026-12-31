const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const themeSwitch = $("[data-theme-switch]");
themeSwitch.hidden = false;
themeSwitch.addEventListener("click", () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
  try { localStorage.setItem("theme", root.dataset.theme); } catch { }
});

const menu = $(".menu");
document.addEventListener("click", (e) => { if (!menu.contains(e.target)) menu.open = false; });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.open) { menu.open = false; $("summary", menu).focus(); }
});

for (const block of $$(".code, .signature")) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "copy";
  button.textContent = "Copy";
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("code", block).textContent);
      button.textContent = "Copied";
    } catch {
      getSelection().selectAllChildren($("code", block));
      button.textContent = "Selected";
    }
    setTimeout(() => { button.textContent = "Copy"; }, 1600);
  });
  block.append(button);
}

const links = new Map($$(".contents a").map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
if (links.size) {
  const sections = $$(".text section[id]");
  let waiting = false;
  const mark = () => {
    waiting = false;
    let current = null;
    for (const s of sections) if (s.getBoundingClientRect().top < 140) current = s.id;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = sections.at(-1).id;
    for (const [id, a] of links) id === current ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
  };
  addEventListener("scroll", () => { if (!waiting) { waiting = true; requestAnimationFrame(mark); } }, { passive: true });
  mark();
}

const dialog = $("dialog.search");
const input = $("#quick");
const results = $("#quick-results");
let request;
let timer;

const show = (found, query) => {
  results.replaceChildren(...found.map((f) => {
    const a = document.createElement("a");
    const name = document.createElement("strong");
    const chapter = document.createElement("span");
    const excerpt = document.createElement("p");
    a.href = f.url;
    name.textContent = f.name;
    chapter.textContent = f.chapter;
    excerpt.textContent = f.excerpt;
    a.append(name, " ", chapter, excerpt);
    return a;
  }));
  if (!found.length && query) results.textContent = `Nothing found for “${query}”.`;
};

const search = async () => {
  const query = input.value.trim();
  request?.abort();
  if (!query) return show([], "");
  request = new AbortController();
  try {
    const answer = await fetch(`/search.json?q=${encodeURIComponent(query)}`, { signal: request.signal });
    if (!answer.ok) throw new Error(answer.status);
    show(await answer.json(), query);
  } catch (e) {
    if (e.name !== "AbortError") results.textContent = "The search did not answer. Press Enter to try the search page.";
  }
};

const open = () => { if (!dialog.open) dialog.showModal(); input.select(); };
$("[data-search]").addEventListener("click", (e) => { e.preventDefault(); open(); });
$("[data-close]", dialog).addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (e) => { if (e.target === dialog || e.target.closest(".results a")) dialog.close(); });
input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(search, 120); });
dialog.addEventListener("keydown", (e) => {
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const stops = [input, ...$$("a", results)];
  stops[(stops.indexOf(document.activeElement) + step + stops.length) % stops.length].focus();
});
document.addEventListener("keydown", (e) => {
  const typing = e.target.closest("input, textarea, select, [contenteditable]");
  if ((e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) {
    e.preventDefault();
    open();
  }
});

const side = $(".side");
const here = side && $("[aria-current]", side);
if (here && here.offsetTop + here.offsetHeight > side.clientHeight) side.scrollTop = here.offsetTop - side.clientHeight / 2;

const shown = $("dialog.window");
let example;
for (const details of $$("details.example")) {
  $("summary", details).setAttribute("aria-haspopup", "dialog");
  $("summary", details).addEventListener("click", (e) => {
    e.preventDefault();
    example = details;
    const section = $("h2", details.closest("section"))?.firstChild.textContent.trim() ?? "";
    $("header p", shown).textContent = section;
    $("h2", shown).textContent = $("summary", details).textContent.replace(/^Example: /, "");
    $(".text", shown).append(details.lastElementChild);
    shown.showModal();
    shown.scrollTop = 0;
  });
}
$("[data-close]", shown).addEventListener("click", () => shown.close());
shown.addEventListener("click", (e) => { if (e.target === shown || e.target.closest("a")) shown.close(); });
shown.addEventListener("close", () => example.append($(".text", shown).firstElementChild));

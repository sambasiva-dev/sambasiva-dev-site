import { d as createAstro, c as createComponent, r as renderComponent, F as Fragment, a as renderTemplate, u as unescapeHTML, m as maybeRenderHead, b as addAttribute, e as renderScript } from './astro/server-BgoR1PYK.js';
import 'piccolore';
import { bundledLanguages } from 'shiki/langs';
import { createShikiHighlighter } from '@astrojs/markdown-remark';

const cachedHighlighters = /* @__PURE__ */ new Map();
function getCachedHighlighter(opts) {
  const key = JSON.stringify(opts, Object.keys(opts).sort());
  if (cachedHighlighters.has(key)) {
    return cachedHighlighters.get(key);
  }
  const highlighter = createShikiHighlighter(opts);
  cachedHighlighters.set(key, highlighter);
  return highlighter;
}

const $$Astro$2 = createAstro("https://www.sambasiva.dev");
const $$Code = createComponent(async ($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro$2, $$props, $$slots);
  Astro2.self = $$Code;
  const {
    code,
    lang = "plaintext",
    meta,
    theme = "github-dark",
    themes = {},
    defaultColor = "light",
    wrap = false,
    inline = false,
    transformers = [],
    ...rest
  } = Astro2.props;
  if (typeof lang === "object") {
    if (lang.id) {
      lang.name = lang.id;
    }
    if (lang.grammar) {
      Object.assign(lang, lang.grammar);
    }
  }
  const highlighter = await getCachedHighlighter({
    langs: [
      typeof lang === "string" ? Object.keys(bundledLanguages).includes(lang) ? lang : "plaintext" : lang
    ],
    theme,
    themes
  });
  const html = await highlighter.codeToHtml(code, typeof lang === "string" ? lang : lang.name, {
    defaultColor,
    wrap,
    inline,
    transformers,
    meta,
    attributes: rest
  });
  return renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": async ($$result2) => renderTemplate`${unescapeHTML(html)}` })}`;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/node_modules/astro/components/Code.astro", void 0);

const $$Astro$1 = createAstro("https://www.sambasiva.dev");
const $$Debug = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro$1, $$props, $$slots);
  Astro2.self = $$Debug;
  const key = Object.keys(Astro2.props)[0];
  const value = Astro2.props[key];
  return renderTemplate`${maybeRenderHead()}<div class="astro-debug"> <div class="astro-debug-header"> <h2 class="astro-debug-title"> <span class="astro-debug-label">Debug</span> <span class="astro-debug-name">"${key}"</span> </h2> </div> ${renderComponent($$result, "Code", $$Code, { "code": JSON.stringify(value, null, 2) })} </div> <style>
	.astro-debug {
		font-size: 14px;
		padding: 1rem 1.5rem;
		background: white;
		font-family:
			-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans',
			'Helvetica Neue', sans-serif;
	}

	.astro-debug-header,
	pre.astro-code {
		margin: -1rem -1.5rem 1rem;
		padding: 0.25rem 0.75rem;
	}

	.astro-debug-header {
		background: #ff1639;
		border-radius: 4px;
		border-bottom-left-radius: 0;
		border-bottom-right-radius: 0;
	}

	.astro-debug-title {
		font-size: 1em;
		color: white;
		margin: 0.5em 0;
	}

	.astro-debug-label {
		font-weight: bold;
		text-transform: uppercase;
		margin-right: 0.75em;
	}

	pre.astro-code {
		border: 1px solid #eee;
		padding: 1rem 0.75rem;
		border-radius: 4px;
		border-top-left-radius: 0;
		border-top-right-radius: 0;
		font-size: 14px;
	}
</style>`;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/node_modules/astro/components/Debug.astro", void 0);

const $$Astro = createAstro("https://www.sambasiva.dev");
const $$CodeTabs = createComponent(async ($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$CodeTabs;
  const { examples = [], syncKey = "" } = Astro2.props;
  const id = `code-tabs-${Math.random().toString(36).slice(2, 9)}`;
  const escapeHtml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const formatNote = (text) => escapeHtml(text).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  const extensionFor = { java: "java", csharp: "cs", typescript: "ts", javascript: "js", yaml: "yml", sql: "sql", json: "json", xml: "xml", bash: "sh", shell: "sh", python: "py", go: "go" };
  const declaration = /\b(?:class|interface|record|enum|function|type)\s+([A-Za-z_]\w*)/;
  const fileMarker = /^\s*(?:\/\/|#)\s*file:\s*(\S+)\s*$/;
  const fileLanguage = (name, fallback) => {
    if (/\.ya?ml$/i.test(name)) return "yaml";
    if (/\.xml$/i.test(name)) return "xml";
    if (/\.properties$/i.test(name)) return "properties";
    return fallback;
  };
  const splitFiles = (example) => {
    if (example.files) {
      return example.files.map((file) => ({ name: file.name, lang: file.lang ?? fileLanguage(file.name, example.language), code: file.code.trim() }));
    }
    const raw = example.code ?? "";
    const source = Array.isArray(raw) ? raw.join("\n\n") : raw;
    const lines = source.split("\n");
    const chunks = [[]];
    lines.forEach((line, i) => {
      const startsTopLevel = i > 0 && /^[^\s})\]]/.test(line) && lines[i - 1].trim() === "" && chunks[chunks.length - 1].some((l) => l.trim() !== "");
      if (startsTopLevel) chunks.push([]);
      chunks[chunks.length - 1].push(line);
    });
    const ext = extensionFor[example.language] ?? "txt";
    const files = [];
    let carry = [];
    const flushCarry = () => {
      if (!carry.length) return;
      if (files.length) files[files.length - 1].lines.push(...carry);
      else files.push({ name: null, lines: carry });
      carry = [];
    };
    chunks.forEach((chunk) => {
      const marker = chunk[0]?.match(fileMarker);
      if (marker) {
        flushCarry();
        files.push({ name: marker[1], lines: chunk.slice(1) });
        return;
      }
      const match = chunk.join("\n").match(declaration);
      if (!match) {
        carry = [...carry, ...chunk];
        return;
      }
      files.push({ name: `${match[1]}.${ext}`, lines: [...carry, ...chunk] });
      carry = [];
    });
    flushCarry();
    const base = example.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "snippet";
    return files.map((file, i) => {
      const name = file.name ?? `${base}${files.length > 1 ? `-${i + 1}` : ""}.${ext}`;
      return { name, lang: fileLanguage(name, example.language), code: file.lines.join("\n").trim() };
    });
  };
  const panelFiles = examples.map((example) => splitFiles(example));
  const buildTree = (names) => {
    const root = { children: [] };
    names.forEach((name, index) => {
      const parts = name.split("/");
      let node = root;
      parts.forEach((part, i) => {
        const path = parts.slice(0, i + 1).join("/");
        const isFile = i === parts.length - 1;
        let child = node.children.find((item) => item.path === path);
        if (!child) {
          child = { name: part, path, children: [], index: isFile ? index : void 0 };
          node.children.push(child);
        }
        node = child;
      });
    });
    const compact = (node) => {
      node.children = node.children.map(compact);
      while (node.index === void 0 && node.children.length === 1 && node.children[0].index === void 0) {
        const only = node.children[0];
        node = { name: `${node.name}/${only.name}`, path: only.path, children: only.children };
      }
      return node;
    };
    root.children = root.children.map(compact);
    return root.children;
  };
  const flattenTree = (nodes, depth = 0, ancestors = []) => nodes.flatMap((node) => [
    { depth, name: node.name, path: node.path, index: node.index, ancestors },
    ...node.index === void 0 ? flattenTree(node.children, depth + 1, [...ancestors, node.path]) : []
  ]);
  const panelRows = panelFiles.map((files) => flattenTree(buildTree(files.map((file) => file.name))));
  return renderTemplate`${maybeRenderHead()}<div class="code-tabs" data-code-tabs${addAttribute(syncKey || void 0, "data-sync")}${addAttribute(id, "id")}> <div class="code-tabs-bar" role="tablist" aria-label="Code language"> ${examples.map((example, index) => renderTemplate`<button${addAttribute(["code-tab", index === 0 ? "selected" : ""], "class:list")} role="tab"${addAttribute(index === 0 ? "true" : "false", "aria-selected")} type="button"${addAttribute(index, "data-tab")}>${example.label}</button>`)} <span class="code-tabs-spacer"></span> <button class="download-code" type="button" aria-label="Download code" title="Download this language's code">Download</button> <button class="copy-code" type="button" aria-label="Copy code" title="Copy code">Copy</button> </div> ${examples.map((example, index) => renderTemplate`<div class="code-panel"${addAttribute(index, "data-panel")}${addAttribute(JSON.stringify(panelFiles[index].map((file) => ({ name: file.name, code: file.code }))), "data-files")}${addAttribute(index !== 0, "hidden")}> <div class="code-explorer" data-explorer> <aside class="code-sidebar"> <button type="button" class="code-collapse" aria-expanded="true" aria-label="Collapse file list" title="Collapse file list">‹</button> <p class="code-files-title">Files</p> <ul class="code-files" aria-label="Files"> ${panelRows[index].map((row) => row.index === void 0 ? renderTemplate`<li class="code-row"${addAttribute(row.path, "data-dir")}${addAttribute(row.ancestors.join("|"), "data-ancestors")}${addAttribute(`--depth:${row.depth}`, "style")}> <button type="button" class="code-dir-btn" aria-expanded="true"${addAttribute(row.path, "title")}><span class="code-chevron" aria-hidden="true">▾</span>${row.name}</button> </li>` : renderTemplate`<li${addAttribute(["code-row", row.ancestors.length ? "in-dir" : ""], "class:list")}${addAttribute(row.ancestors.join("|"), "data-ancestors")}${addAttribute(`--depth:${row.depth}`, "style")}> <button type="button"${addAttribute(["code-file-btn", row.index === 0 ? "selected" : ""], "class:list")}${addAttribute(row.index, "data-file-btn")}${addAttribute(row.index === 0 ? "true" : "false", "aria-selected")}${addAttribute(row.path, "title")}>${row.name}</button> </li>`)} </ul> </aside> <div class="code-files-body"> ${panelFiles[index].map((file, fileIndex) => renderTemplate`<div class="code-file"${addAttribute(fileIndex, "data-file-panel")}${addAttribute(fileIndex !== 0, "hidden")}> <div class="code-block">${renderComponent($$result, "Code", $$Code, { "code": file.code, "lang": file.lang, "theme": "github-dark" })}</div> </div>`)} </div> </div> ${example.notes && example.notes.length > 0 && renderTemplate`<div class="code-notes">${example.notes.map((note) => renderTemplate`<p>${unescapeHTML(formatNote(note))}</p>`)}</div>`} </div>`)} </div> ${renderScript($$result, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/CodeTabs.astro?astro&type=script&index=0&lang.ts")}`;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/CodeTabs.astro", void 0);

export { $$CodeTabs as $ };

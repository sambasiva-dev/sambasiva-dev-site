import { c as createComponent, a as renderTemplate, b as addAttribute, m as maybeRenderHead } from './astro/server-Cw8o-LKw.js';
import 'piccolore';
import 'clsx';
/* empty css                        */

const goatcounter = {
  code: "sambasiva-dev"
};
const giscus = {
  repo: "sambasiva-dev/sammbasiva-dev-site",
  repoId: "",
  category: "Announcements",
  categoryId: ""
};

var __freeze = Object.freeze;
var __defProp = Object.defineProperty;
var __template = (cooked, raw) => __freeze(__defProp(cooked, "raw", { value: __freeze(cooked.slice()) }));
var _a;
const $$Giscus = createComponent(($$result, $$props, $$slots) => {
  const enabled = Boolean(giscus.repoId);
  return renderTemplate`${enabled && renderTemplate(_a || (_a = __template(["", '<section class="article-comments" aria-label="Comments" data-astro-cid-an2nl7ar><p class="eyebrow" data-astro-cid-an2nl7ar>COMMENTS</p><script src="https://giscus.app/client.js"', "", "", "", ' data-mapping="pathname" data-strict="0" data-reactions-enabled="1" data-emit-metadata="0" data-input-position="bottom" data-theme="preferred_color_scheme" data-lang="en" crossorigin="anonymous" async><\/script></section>'])), maybeRenderHead(), addAttribute(giscus.repo, "data-repo"), addAttribute(giscus.repoId, "data-repo-id"), addAttribute(giscus.category, "data-category"), addAttribute(giscus.categoryId, "data-category-id"))}`;
}, "/Users/sambasiva.reddy/Downloads/yourname-astro-portfolio/src/components/Giscus.astro", void 0);

export { $$Giscus as $, goatcounter as g };

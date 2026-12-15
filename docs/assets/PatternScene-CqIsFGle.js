import { c as createComponent, m as maybeRenderHead, b as addAttribute, f as renderSlot, a as renderTemplate, e as renderScript, d as createAstro } from './astro/server-BgoR1PYK.js';
import 'piccolore';
import 'clsx';
/* empty css                                 */

const $$Astro = createAstro("https://www.sambasiva.dev");
const $$PatternScene = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$PatternScene;
  const { steps, label } = Astro2.props;
  return renderTemplate`${maybeRenderHead()}<div class="pattern-scene" data-pattern-scene${addAttribute(JSON.stringify(steps), "data-steps")} data-interval="4500" role="group"${addAttribute(label, "aria-label")}> <div class="scene-stage">${renderSlot($$result, $$slots["default"])}</div> <div class="scene-caption" aria-live="polite"> <p class="scene-step-title" data-step-title>${steps[0].title}</p> <p class="scene-step-text" data-step-text>${steps[0].text}</p> </div> <div class="scene-controls"> <button type="button" class="scene-button" data-step-prev aria-label="Previous step">← Prev</button> <button type="button" class="scene-button scene-button-primary" data-step-toggle aria-pressed="true">Pause</button> <button type="button" class="scene-button" data-step-next aria-label="Next step">Next →</button> <ol class="scene-dots" aria-label="Steps"> ${steps.map((step, index) => renderTemplate`<li><button type="button" class="scene-dot"${addAttribute(index, "data-step-dot")}${addAttribute(`Step ${index + 1}: ${step.title}`, "aria-label")}></button></li>`)} </ol> </div> </div> ${renderScript($$result, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/PatternScene.astro?astro&type=script&index=0&lang.ts")}`;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/PatternScene.astro", void 0);

export { $$PatternScene as $ };

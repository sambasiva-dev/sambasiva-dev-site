import { c as createComponent, r as renderComponent, a as renderTemplate, m as maybeRenderHead } from './astro/server-BgoR1PYK.js';
import 'piccolore';
import { $ as $$PatternScene } from './PatternScene-CqIsFGle.js';
/* empty css                                                                        */

const $$ReadReplicasScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "primary" },
      labels: { note: "every read and write goes to the primary" },
      title: "Start with one database",
      text: "Every read and write hits the primary. Reads compete with writes for the same CPU, connections and locks."
    },
    {
      attrs: { stage: "spread" },
      labels: { note: "writes \u2192 primary \xB7 reads \u2192 replicas" },
      title: "Spread reads across replicas",
      text: "Replicas copy the primary\u2019s changes. Read-heavy traffic goes to replicas, so the primary keeps its capacity for writes."
    },
    {
      attrs: { stage: "lag" },
      labels: { lagA: "lag 1.8 s", note: "a read right after a write can return the old value" },
      title: "Replicas lag behind the primary",
      text: "Replication is asynchronous. A user who has just saved a change can read the old value from a replica that is still catching up."
    },
    {
      attrs: { stage: "pinned" },
      labels: { lagA: "lag 1.8 s", note: "reads right after a user\u2019s write go to the primary" },
      title: "Pin recent writers to the primary",
      text: "Send a user\u2019s reads to the primary for a few seconds after they write, or compare the replica\u2019s position with the write. Everyone else keeps reading from replicas."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated read replicas walkthrough", "data-astro-cid-ul43evto": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 290" role="img" aria-labelledby="rr-title" data-astro-cid-ul43evto> <title id="rr-title">An application sending writes to a primary and reads to two replicas that lag slightly behind</title> <rect x="40" y="40" width="130" height="220" rx="16" data-astro-cid-ul43evto></rect> <text class="lbl" x="105" y="140" data-astro-cid-ul43evto>App</text> <text class="sub" x="105" y="164" data-astro-cid-ul43evto>reads + writes</text> <line class="wire" x1="170" y1="70" x2="300" y2="70" data-astro-cid-ul43evto></line> <line class="wire" x1="170" y1="150" x2="300" y2="150" data-astro-cid-ul43evto></line> <line class="wire" x1="170" y1="230" x2="300" y2="230" data-astro-cid-ul43evto></line> <rect x="300" y="40" width="200" height="60" rx="12" data-astro-cid-ul43evto></rect> <text class="lbl" x="400" y="66" data-astro-cid-ul43evto>Primary</text> <text class="sub" x="400" y="88" data-astro-cid-ul43evto>takes all writes</text> <g class="rr-rep" data-astro-cid-ul43evto> <rect x="300" y="120" width="200" height="60" rx="12" data-astro-cid-ul43evto></rect> <text class="lbl" x="400" y="146" data-astro-cid-ul43evto>Replica A</text> <text class="sub" x="400" y="168" data-label="lagA" data-astro-cid-ul43evto>lag 0.0 s</text> </g> <g class="rr-rep" data-astro-cid-ul43evto> <rect x="300" y="200" width="200" height="60" rx="12" data-astro-cid-ul43evto></rect> <text class="lbl" x="400" y="226" data-astro-cid-ul43evto>Replica B</text> <text class="sub" x="400" y="248" data-label="lagB" data-astro-cid-ul43evto>lag 0.1 s</text> </g> <text class="mono" x="400" y="284" data-label="note" data-astro-cid-ul43evto>every read and write goes to the primary</text> <circle class="pk rr-w" cx="170" cy="70" r="7" data-astro-cid-ul43evto></circle> <circle class="pk rr-pin" cx="170" cy="70" r="7" data-astro-cid-ul43evto></circle> <circle class="pk rr-r1" cx="170" cy="150" r="7" data-astro-cid-ul43evto></circle> <circle class="pk rr-stale" cx="170" cy="150" r="7" data-astro-cid-ul43evto></circle> <circle class="pk rr-r2" cx="170" cy="230" r="7" data-astro-cid-ul43evto></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/ReadReplicasScene.astro", void 0);

export { $$ReadReplicasScene as $ };

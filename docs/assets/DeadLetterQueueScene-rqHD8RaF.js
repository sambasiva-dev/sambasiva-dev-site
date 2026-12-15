import { c as createComponent, r as renderComponent, a as renderTemplate, m as maybeRenderHead } from './astro/server-BgoR1PYK.js';
import 'piccolore';
import { $ as $$PatternScene } from './PatternScene-CqIsFGle.js';
/* empty css                                                                           */

const $$DeadLetterQueueScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "flow", parked: "no" },
      vars: { "--attempts": "0" },
      labels: { status: "processing \xB7 ok" },
      title: "Healthy messages keep moving",
      text: "The consumer processes messages in order. Most messages succeed on the first attempt."
    },
    {
      attrs: { stage: "poison" },
      vars: { "--attempts": "1" },
      labels: { status: "attempt 1 \xB7 parse error" },
      title: "A poison message arrives",
      text: "Message P-7 has a payload the consumer cannot parse. It will fail every time, no matter how often it is retried."
    },
    {
      attrs: { stage: "retry" },
      vars: { "--attempts": "2" },
      labels: { status: "attempt 2 \xB7 same error" },
      title: "A few retries with a fixed backoff",
      text: "Short retries catch transient faults. This error is not transient, so the retries fail too."
    },
    {
      vars: { "--attempts": "3" },
      labels: { status: "attempt 3 \xB7 giving up" },
      title: "Retries are exhausted",
      text: "After the configured attempts, the consumer stops retrying this message. Without a limit, the partition would be blocked forever."
    },
    {
      attrs: { stage: "dead", parked: "yes" },
      labels: { status: "moved to the dead-letter topic" },
      title: "Park it in the dead-letter queue",
      text: "P-7 goes to orders.events-dlt with its payload, headers and error. The consumer moves on to the next message."
    },
    {
      attrs: { stage: "flow" },
      vars: { "--attempts": "0" },
      labels: { status: "processing \xB7 ok" },
      title: "The queue moves on",
      text: "The rest of the queue is no longer blocked. Engineers can inspect P-7 at their own pace."
    },
    {
      attrs: { stage: "replay" },
      labels: { status: "fixed \xB7 replaying P-7" },
      title: "Fix the cause, then replay",
      text: "Once the bug is fixed, the message is moved back to the main topic. Replays need idempotent consumers, because part of the work may already have run."
    },
    {
      attrs: { stage: "flow", parked: "no" },
      labels: { status: "P-7 processed" },
      title: "Replayed and processed",
      text: "P-7 is processed successfully and leaves the dead-letter queue for good."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated dead-letter queue walkthrough", "data-astro-cid-7j73k2v6": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 290" role="img" aria-labelledby="dl-title" data-astro-cid-7j73k2v6> <title id="dl-title">Consumer retrying a poison message, parking it in a dead-letter topic, and replaying it after a fix</title> <rect x="30" y="60" width="230" height="190" rx="16" data-astro-cid-7j73k2v6></rect> <text class="lbl" x="145" y="88" data-astro-cid-7j73k2v6>orders.events</text> <text class="sub" x="145" y="106" data-astro-cid-7j73k2v6>main topic</text> <g class="dl-poison" data-astro-cid-7j73k2v6> <rect class="dl-poison-box" x="56" y="118" width="178" height="34" rx="8" data-astro-cid-7j73k2v6></rect> <text class="mono" x="145" y="140" data-astro-cid-7j73k2v6>P-7 · malformed JSON</text> </g> <rect class="dl-row" x="56" y="164" width="178" height="34" rx="8" data-astro-cid-7j73k2v6></rect> <text class="mono" x="145" y="186" data-astro-cid-7j73k2v6>O-104 · ok</text> <rect class="dl-row" x="56" y="208" width="178" height="34" rx="8" data-astro-cid-7j73k2v6></rect> <text class="mono" x="145" y="230" data-astro-cid-7j73k2v6>O-105 · ok</text> <line class="wire" x1="260" y1="181" x2="320" y2="181" data-astro-cid-7j73k2v6></line> <rect class="dl-consumer" x="320" y="60" width="180" height="190" rx="16" data-astro-cid-7j73k2v6></rect> <text class="lbl" x="410" y="88" data-astro-cid-7j73k2v6>Consumer</text> <text class="sub" x="410" y="130" data-label="status" data-astro-cid-7j73k2v6>processing · ok</text> <circle class="dl-att" style="--k: 1" cx="370" cy="180" r="14" data-astro-cid-7j73k2v6></circle> <circle class="dl-att" style="--k: 2" cx="410" cy="180" r="14" data-astro-cid-7j73k2v6></circle> <circle class="dl-att" style="--k: 3" cx="450" cy="180" r="14" data-astro-cid-7j73k2v6></circle> <text class="sub" x="410" y="222" data-astro-cid-7j73k2v6>retry attempts</text> <line class="wire dl-dead-line" x1="500" y1="162" x2="570" y2="162" data-astro-cid-7j73k2v6></line> <rect x="570" y="60" width="200" height="190" rx="16" data-astro-cid-7j73k2v6></rect> <text class="lbl" x="670" y="88" data-astro-cid-7j73k2v6>Dead-letter topic</text> <text class="sub" x="670" y="106" data-astro-cid-7j73k2v6>orders.events-dlt</text> <g class="dl-dlq" data-astro-cid-7j73k2v6> <rect class="dl-dlq-box" x="590" y="140" width="160" height="44" rx="8" data-astro-cid-7j73k2v6></rect> <text class="mono" x="670" y="167" data-astro-cid-7j73k2v6>P-7 + error headers</text> </g> <circle class="pk dl-ok" cx="236" cy="181" r="7" data-astro-cid-7j73k2v6></circle> <circle class="pk dl-bad" cx="236" cy="135" r="7" data-astro-cid-7j73k2v6></circle> <circle class="pk dl-back" cx="590" cy="162" r="7" data-astro-cid-7j73k2v6></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/DeadLetterQueueScene.astro", void 0);

export { $$DeadLetterQueueScene as $ };

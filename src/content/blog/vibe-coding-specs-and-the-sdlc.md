---
title: "Vibe Coding, Specs, and the SDLC: How to Use AI Without Losing Control of Your Codebase"
description: "AI makes writing code cheap, so the work moves to defining and verifying it. When to vibe code, when to write a spec, and which SDLC artifacts still matter."
pubDate: 2026-12-07
tags: ["AI", "SDLC", "Spec-Driven Development", "Testing", "Architecture", "OpenCode"]
category: "AI Engineering"
draft: false
featured: false
readingTime: "12 min read"
---

<figure class="post-figure post-figure-hero">
  <img src="/blog/vibe-coding-specs-and-the-sdlc/cover.svg" alt="Cover: three ways to build with AI on a spectrum from vibe coding, through plan then test, to spec-driven development." width="1200" height="630" />
  <figcaption>Three ways to build with AI, from least to most up-front spec.</figcaption>
</figure>

An agent produced a 600-line diff in ten minutes. It compiled. The existing tests passed. It also missed the actual requirement, and nobody noticed until a reviewer tried to explain the change to someone else.

Did we save time, or did we just move the work into review?

AI coding tools have made writing code cheap. They have not made deciding what to build, or checking that it works, any cheaper. Those are the expensive parts now, and they are the parts the software development lifecycle (SDLC) was designed to protect. This post covers how people build with AI today, whether you still need the SDLC, and which artifacts are worth producing. For a walkthrough of one specific tool setup, see [Spec-Driven Delivery with OpenSpec and Claude Code](/blog/openspec-sdlc-workflow/).

## Three ways people build with AI today

Most AI-assisted work falls into one of three styles. They are not competing ideologies. Each one suits a different situation.

**Vibe coding** means describing what you want, letting the agent produce code, and iterating by prompting until it looks right. You accept the output based on whether it runs and feels correct. This is fast and fun, and it works well for prototypes, one-off scripts, personal tools, and learning a new stack. It becomes a problem when the code has to last. Nothing in the process records what the change was supposed to do, so the next person has only the code to work from.

**Spec-driven development (SDD)** puts intent first. You write the problem, the requirements, the acceptance criteria, and a design, and the agent implements against them. Tools such as spec-kit and OpenSpec give this a structure: artifacts live in the repository, changes are proposed before they are applied, and each change has a traceable history. The cost is up-front writing. The benefit is that the agent has a target, and a reviewer has something to check the code against.

**Plan-then-execute with tests** sits between the two. The agent proposes a plan, you approve it, and tests are written before the implementation. It suits medium-sized changes, refactors, and bug fixes where you can state the expected behaviour in a test.

A useful rule of thumb: **match the weight of the spec to the cost of being wrong and the expected lifetime of the code.** A script you will delete next week can be vibe coded. A payment flow maintained by five people for three years needs a spec.

<figure class="post-figure">
  <img src="/blog/vibe-coding-specs-and-the-sdlc/vibe-coding-spectrum.svg" alt="Spectrum of three styles. Vibe coding needs little up-front writing and is judged by whether it runs. Plan then execute with tests suits medium changes. Spec-driven development puts intent first and suits code that must last." width="960" height="480" loading="lazy" />
  <figcaption>The more the code must last, the more the spec should carry.</figcaption>
</figure>

## Do we still need the SDLC?

Yes. The phases are the same as before AI: define the problem, design a solution, build it, verify it, deliver it, and operate it. What changes is how heavy each phase needs to be, and where the risk sits. There are four reasons the phases still matter.

**Agents optimise for the prompt, not the goal.** If the prompt says "add retry logic to the client", the agent will add retry logic. Whether retries are safe for this endpoint, how many attempts are acceptable, and what should happen to a non-idempotent write are questions it may not ask. Requirements and acceptance criteria are how you tell it what the goal actually is.

**Generated code is cheap to produce and expensive to review.** A large, plausible diff with no spec and no tests is hard to trust. A reviewer has to reconstruct the intent from the code, which is the slowest possible way to do it. The SDLC artifacts give the reviewer something to compare the code against.

**Accountability does not move to the model.** When the change breaks production at 2 a.m., your team owns it, not the tool. You need evidence that the change was checked against defined requirements, and that the checks were meaningful.

**Future maintainers need the "why".** Code tells people what the system does. Design notes, decision records, and specs tell them why it does it that way. An agent asked to rewrite the module in six months will need that context too, and so will the engineer who inherits it.

The SDLC is still the right frame. It just does not need to be a stack of documents for every one-line fix.

## The artifacts

It helps to group the artifacts by what they answer. Not every change needs all of them.

### Intent and requirements (always)

- **Problem statement.** Why this change exists, who it is for, and what success looks like. Two or three paragraphs is usually enough. If you cannot write this, the change is not ready for an agent.
- **Specification.** Functional requirements, edge cases, and acceptance criteria written so that each one can be checked. In SDD this is the document the agent works from, so ambiguity here becomes wrong code later.
- **Non-functional requirements, when they apply.** Latency, throughput, availability, security, and compliance constraints. Write them down even if the answer is "same as today". An unstated requirement is one the agent cannot satisfy.

Here is a minimal spec template that works for most feature changes:

```markdown
# Spec: Retry failed payment status checks

## Problem
Status checks against the payment provider fail intermittently under load.
Users see "pending" for minutes when the provider is only briefly unavailable.

## Requirements
- R1: Status checks retry transient failures (5xx, timeouts) up to 3 times.
- R2: Retries use exponential backoff starting at 200 ms.
- R3: 4xx responses are not retried.

## Acceptance criteria
- AC1: Given a provider 503 followed by 200, the final status is returned without error.
- AC2: Given three consecutive 503s, the caller receives a `ProviderUnavailable` error.
- AC3: Given a 404, no retry is attempted.
- AC4: Retry count and final outcome are logged with the payment ID.

## Out of scope
- Changing the provider client library.
- Retrying write operations.
```

Notice that the acceptance criteria can each be turned into a test. That is the point.

### Design (for changes that touch structure)

- **Technical approach.** Which components change, how data flows, the key decisions, and the alternatives you rejected. The rejected alternatives matter as much as the chosen one, because they stop the agent (and the next reviewer) from re-proposing them.
- **Architecture Decision Records (ADRs).** One short record per significant decision: the context, the decision, and the consequences. They are cheap to write and very useful as context for agents.
- **API contracts and data model changes.** OpenAPI definitions, schema changes, and migration plans. These are good candidates for automated checks, since a tool can verify them without a human reading the code.
- **Task breakdown.** Small, ordered implementation steps. This is where SDD tools do much of their practical work. Small tasks also make review easier, because each step can be checked on its own.

### Verification (scaled to risk)

- **Unit tests.** Almost always needed. AI is good at generating these, but the review should focus on whether the assertions test the behaviour in the spec, not whether the tests mirror the implementation. A test that asserts whatever the code currently returns proves nothing.
- **Integration tests.** Needed whenever the change crosses a boundary: a database, a message queue, an external API, or another service. Many real bugs appear at these boundaries, and unit tests with mocks often hide them.
- **Contract tests.** Needed when other teams or services depend on an interface. They catch breaking changes before deployment.
- **Performance tests.** Needed only when there is a measurable target or a known risk, such as a hot path, a large data volume, or a load-sensitive endpoint. Define the target first, then test against it. Load-testing every CRUD endpoint is wasted effort.
- **Security checks.** Static analysis, dependency scanning, and authorization tests for anything touching authentication, personal data, or payments.
- **Acceptance tests.** End-to-end or behavioural tests mapped back to the acceptance criteria in the spec. This closes the loop between intent and evidence.

### Delivery and operations (for production changes)

- **Review evidence.** Who reviewed the change, what they checked, and what the agent was asked to do. A pull request template with a few specific prompts is usually enough.
- **Rollout and rollback plan.** Feature flags, migration order, and how to revert if something goes wrong.
- **Observability.** Metrics, logs, and alerts for the new behaviour. If you cannot see whether the change works in production, you have not finished it.
- **Runbook notes.** What on-call should do when this breaks.

## Matching artifacts to change size

| Change type | Minimum artifacts |
|---|---|
| Small bug fix or copy change | Clear issue description, regression test that fails before the fix, PR review |
| Feature in an existing service | Spec with acceptance criteria, task list, unit and integration tests, PR review |
| New service or cross-team change | Everything above, plus design notes, ADRs, contract tests, security review, rollout plan |
| Performance-sensitive path | Add non-functional targets and recorded performance results |

The bug fix row is worth stressing. A regression test that fails before the fix and passes after it is one of the highest-value artifacts you can produce, and agents write them well when asked.

## An illustration: where the spec catches the draft

Take the retry spec above. A plausible first draft from an agent might look like this: a loop with a fixed delay, a catch-all exception handler, and a retry on any error. This is an illustrative case, not a recorded run, but it is the kind of failure I'd expect.

Checking that draft against the spec turns up three problems:

1. **R3 is violated.** The catch-all retries 404s as well as 503s. Acceptance criterion AC3 would catch this if it has a test, so the draft could look green but still be wrong.
2. **R2 is violated.** The delay is a fixed 500 ms, not exponential backoff starting at 200 ms.
3. **AC4 is missing.** Nothing logs the retry count or the payment ID.

<figure class="post-figure">
  <img src="/blog/vibe-coding-specs-and-the-sdlc/draft-vs-spec.svg" alt="Table comparing an illustrative agent draft with three spec items. R3, no retry on 4xx, is violated because every error is retried including 404. R2, exponential backoff from 200 ms, is violated by a fixed 500 ms delay. AC4, logging of retry count and payment ID, is missing." width="960" height="480" loading="lazy" />
  <figcaption>An illustrative draft checked against the retry spec. Not a recorded run.</figcaption>
</figure>

Without the spec, the reviewer would have to know these rules from memory. With it, the review is a checklist. Adding the acceptance tests first makes the failures visible, and rerunning the agent with those failing tests as context gives it a concrete target.

The lesson is not that agents are bad. It is that the agent's first output is a draft, and the spec is what tells you whether the draft is correct.

## Lock-in and tooling

It is tempting to pick the tool first and the process second. I would reverse that order. Tools change quickly, and the artifacts you keep will outlast them.

Open-source harnesses such as OpenCode can use several model providers, including local models, which reduces dependence on one vendor's tooling. OpenSpec and spec-kit keep their artifacts as plain markdown in the repository, so any agent that can read files can use them. Check the current documentation and licence terms before you rely on any of these, since the details change often.

Lock-in has five layers, and only some of them are easy to avoid:

1. **Harness.** The CLI or IDE agent you use. This is the easiest layer to swap.
2. **Model.** Switching models is simple in configuration, but behaviour differs. A spec that works well with one model may need adjusting for another.
3. **Billing and account.** Subscriptions tie you to a provider. API keys are more portable but cost more per use.
4. **Proprietary features.** Memory files, sub-agent formats, hooks, and caching behaviour can be tool-specific. Avoid building critical workflows on them if portability matters to you.
5. **Your specs.** This is the layer you control completely, and the one that matters most. Keep it in the repository as plain text.

<figure class="post-figure">
  <img src="/blog/vibe-coding-specs-and-the-sdlc/lock-in-layers.svg" alt="Five stacked layers of lock-in: harness, model, billing and account, proprietary features, and your specs. The harness is the easiest to swap. Your specs are the layer you control and should be kept as plain text in the repository." width="960" height="480" loading="lazy" />
  <figcaption>Harness is the easiest layer to change. Your specs are the one to keep.</figcaption>
</figure>

The honest framing is that you cannot eliminate lock-in. You can make it cheap to move. **The spec is the portable asset, not the tool.**

## A small experiment you can run

I would encourage you to test the claim about model differences rather than take my word for it. The experiment is simple:

1. Pick one spec for a small change in a real repository.
2. Run it through the same agent workflow with two different models.
3. Record, for each output: whether every acceptance criterion has a test, whether the tests assert behaviour or implementation details, whether the code stays within the spec's scope, and how many review rounds it took.

Keep the table small. The point is not a leaderboard. The point is to see where the outputs diverge, so you know which parts of your process depend on which model.

## Recommendations for tech leads

- **Start with tiers, not a full process.** Decide which change sizes need a spec, a design note, or both. Write that down so the decision is not made fresh on every pull request.
- **Make acceptance criteria a pull request requirement** for anything beyond a small fix. Reviewers can then check the code against the criteria, not against their memory.
- **Review tests for meaningful assertions.** Coverage numbers do not tell you whether the tests check the right behaviour. Ask whether a test would fail if the requirement were broken.
- **Keep specs and ADRs in the repository.** Agents and humans then share the same context, and the reasoning survives after the change is merged.
- **Measure the review time, not only the coding time.** AI usually reduces the time to first draft. If review time goes up, the team has moved the work rather than removed it.

## Closing

AI can speed up every phase of the SDLC. It does not make the phases optional. The spec and the acceptance tests are what make AI-generated code trustworthy, and they are also what let the next engineer understand the change.

Try one spec-driven change this week. Write the acceptance criteria before you prompt the agent, and count how many of them the first output misses. Then compare the review time with your last change of similar size. That comparison will tell you more about your process than any framework comparison will.

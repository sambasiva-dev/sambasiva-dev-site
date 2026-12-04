# Setup and maintenance guide

Notes for running, deploying, and writing content for this site.

## Requirements

- Node.js 22 or newer
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Astro.

## Configuration

- `src/data/site.ts`: name, role, summary, contact links, expertise, and skills.
- `astro.config.mjs`: `site` is the canonical URL (`https://www.sambasiva.dev`). `outDir` is `./docs`, so the build writes to `docs/`. The `postbuild` script copies `CNAME` into `docs/` so the custom domain persists.
- `CNAME`: the custom domain for GitHub Pages.
- `public/images/profile.jpg`: portrait photo for the home page. A square crop works best. The page shows a monogram until the file is added.

## Build and deploy

```bash
npm run build
```

The build writes the static site to `docs/`. Commit and push the result so GitHub Pages can serve it.

> **Check before relying on the workflow:** `.github/workflows/deploy.yml` uploads a `dist/` folder, but this project builds to `docs/`. Either change the workflow to upload `docs/`, or switch GitHub Pages to deploy from the `docs/` folder on the branch and remove the workflow.

## Add a blog post

Create a `.md` or `.mdx` file under `src/content/blog/`. Example:

```md
---
title: "A useful engineering lesson"
description: "What I learned, why it matters, and how to apply it."
pubDate: 2026-10-20
tags: ["Architecture", "Engineering"]
category: "Architecture"
draft: false
---

## Context

Explain the problem and constraints.

## Architecture

```mermaid
flowchart TD
  A[Client] --> B[API Gateway]
  B --> C[Service]
  C --> D[(Database)]
```

## Implementation

```java
public class Example {
    public String greet() {
        return "Hello, architecture!";
    }
}
```
```

Posts with `draft: true` are excluded from the public blog.

## Multi-language code tabs

Use the `CodeTabs` component in an `.mdx` post:

```mdx
import CodeTabs from '../../components/CodeTabs.astro';

<CodeTabs examples={[
  { label: 'Java', language: 'java', code: 'System.out.println("Hello");' },
  { label: 'TypeScript', language: 'ts', code: 'console.log("Hello");' },
  { label: 'Python', language: 'python', code: 'print("Hello")' }
]} />
```

Use a single-quoted JavaScript string for `code`, or template literals for multi-line snippets. Escape backticks inside template literals.

## Diagrams

Fenced Mermaid blocks are supported in Markdown and MDX. The article layout renders them in the browser. For syntax, see https://mermaid.js.org/.

## Developer tools

The `/tools/` page includes JSON formatting and minification, Base64 encoding and decoding, structural JSON comparison, XML formatting and minification, and XML comparison. Everything runs in the browser. XML comparison is whitespace-normalized, not a semantic XML diff.

The Tools area has a left sidebar and shows one utility at a time. Each utility has a bookmarkable URL, for example `/tools/json-formatter/`, `/tools/json-compare/`, and `/tools/jwt-inspector/`.

## Project layout

- `src/content/blog/`: Markdown and MDX posts
- `src/data/site.ts`: personal details and skills
- `src/pages/`: pages and routes
- `src/components/`: reusable UI components
- `public/`: static assets
- `docs/`: generated build output (do not edit by hand)

## Notes

- This is a static site. It needs no database or backend.

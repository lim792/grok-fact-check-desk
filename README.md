# Grok Fact Check Desk

Grok Fact Check Desk is a public static site of daily, source-linked fact-checks of viral claims. A Grok Bot routine (kept outside this repository’s code) picks a few claims that circulated on public posts on X, checks each one against reliable sources, and commits the results to `data/checks.json`. The site is plain HTML, CSS, and JavaScript. It needs no build step, no backend, and no API keys.

**Live site:** [https://lim792.github.io/grok-fact-check-desk/](https://lim792.github.io/grok-fact-check-desk/)

Until the first real checks are committed, `data/checks.json` is an empty array. In that case the site shows clearly labelled example items from `data/demo-checks.json`.

## How Grok is used

| Role | What happens |
| --- | --- |
| Daily checking | A Grok Bot daily routine uses live X search and web research to find circulating claims, check them against reliable sources, append items to `data/checks.json`, update `data/status.json`, and commit. |
| Site | The public pages were built with Grok Build. The browser only reads the committed JSON files. |

## Architecture

```mermaid
flowchart LR
  posts[Public posts on X] --> routine[Grok Bot daily routine]
  sources[Reliable web sources] --> routine
  routine --> checks[data/checks.json]
  routine --> status[data/status.json]
  checks --> site[Static site on GitHub Pages]
  status --> site
  demo[data/demo-checks.json] --> site
  reader[Reader] --> site
```

GitHub Pages serves the repository root from `main`. The routine prompt lives in [`prompts/fact-check-routine.md`](prompts/fact-check-routine.md). Schema notes live in [`data/README.md`](data/README.md). The shared light-mode design system is copied in [`docs/DESIGN.md`](docs/DESIGN.md).

## Methodology

Each published item is a check of a **claim**, not of the person who posted it. The claim is restated in one neutral sentence. The explanation is one to three plain sentences in British English. Every item cites at least two independent, reliable sources that were actually opened. Sources are never invented.

The routine looks at public posts from roughly the last 24 hours, prefers claims that can be checked with public evidence, and skips duplicates, private individuals, and anything defamatory or graphic.

### Verdicts

| Verdict | Meaning |
| --- | --- |
| True | Reliable sources support the claim as restated. |
| False | Reliable sources contradict the claim as restated. |
| Misleading | The claim has a kernel of truth, but it omits context, exaggerates, or draws a conclusion the evidence does not support. |
| Unproven | Available reliable evidence is not enough to support or contradict the claim. Missing evidence is not treated as proof that a claim is false. |

## Limitations and corrections

This desk is a small daily sample, not a complete record of everything said on X. Search can miss posts, sources can be updated after publication, and a short explanation cannot capture every nuance. Example items on the empty site are fictional and point only at `example.com`.

If a published check is wrong, incomplete, or unfairly worded, [open an issue](https://github.com/lim792/grok-fact-check-desk/issues) with the item `id`, what looks wrong, and a link to a reliable source. Corrections are made in the data files and published with the next commit.

## Run locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000/](http://localhost:8000/). A local server is required because the page loads JSON with `fetch`.

## Reuse the routine prompt

Copy [`prompts/fact-check-routine.md`](prompts/fact-check-routine.md) into a Grok Bot routine. Keep the same data contract if you want this site to keep working. The routine should commit every day, including days when no new item is added, so `data/status.json` still records that a check ran.

## Licence

This project is released under the [MIT Licence](LICENSE). Copyright lim792.

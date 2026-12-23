# Data files

This folder is the public record of Grok Fact Check Desk. A daily Grok Bot routine (outside this repository’s code) writes `checks.json` and `status.json`. The static site only reads these files.

## `checks.json`

An array of fact-check items. The repository starts with `[]`. Newest items should appear first, or the site will sort by `date` and `id`.

Each item must match this shape:

```json
{
  "id": "YYYY-MM-DD-n",
  "date": "YYYY-MM-DD",
  "claim": "One-sentence neutral restatement of the claim.",
  "claim_source_url": "https://x.com/example/status/123",
  "topic": "Science",
  "verdict": "False",
  "explanation": "One to three plain sentences in British English.",
  "sources": [
    { "title": "Source title", "url": "https://example.org/article" },
    { "title": "Another source title", "url": "https://example.net/report" }
  ]
}
```

| Field | Rules |
| --- | --- |
| `id` | `YYYY-MM-DD-n`, where `n` starts at 1 for that IST date. Must be unique. |
| `date` | Calendar date in India Standard Time (`YYYY-MM-DD`). |
| `claim` | One sentence. Neutral restatement of the claim, not a quote of abuse or a verdict. |
| `claim_source_url` | Link to the public X post or page where the claim circulated. |
| `topic` | One of: `Science`, `Health`, `Tech`, `World`, `Economy`, `Other`. |
| `verdict` | One of: `True`, `False`, `Misleading`, `Unproven`. |
| `explanation` | One to three plain sentences in British English. Say what the evidence shows. |
| `sources` | At least two independent, reliable sources. Each has a `title` and a working `url`. |

## `status.json`

```json
{
  "last_checked": null,
  "items_added": 0
}
```

- `last_checked`: ISO-8601 timestamp of the latest routine run, or `null` before the first run.
- `items_added`: number of new items appended in that latest run (`0` if none).

## `demo-checks.json`

Fictional sample items used only when `checks.json` is empty. Every claim starts with `Example:` and every URL points at `example.com`. These items must never be copied into `checks.json`.

## Editorial rules

1. **Check claims, not people.** Restate the assertion. Do not profile, mock, or score the poster.
2. **Use neutral wording.** No loaded adjectives, no sarcasm, no call to share or condemn.
3. **Never invent sources.** Cite only pages that were actually opened and that support the explanation. If a URL cannot be verified, do not include the item.
4. **Use Unproven when evidence is insufficient.** Absence of a reliable source is not proof that a claim is false.
5. **Skip claims about private individuals.** Public figures may be mentioned only as needed to identify a widely circulated public claim; the check is still of the claim.
6. **Skip anything defamatory or graphic.** Do not republish slurs, intimate images, gore, or allegations of crime against a named private person.
7. **Prefer primary and institutional sources** (peer-reviewed papers, official statistics, recognised health bodies, court records, reputable news organisations with named reporting). Two sources must be independent of each other and of the original post.
8. **Do not add an item** unless the claim is circulating publicly, the restatement is faithful, and the verdict follows from the cited sources.

## Verdicts

- **True**: reliable sources support the claim as restated.
- **False**: reliable sources contradict the claim as restated.
- **Misleading**: the claim has a kernel of truth but omits context, exaggerates, or draws an unsupported conclusion.
- **Unproven**: available reliable evidence is not enough to support or contradict the claim.

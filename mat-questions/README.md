# MAT question bank export

1,274 quant interview questions with worked solutions, exported by Michigan Algorithmic Traders
(MAT) as a data drop for this project.

## Layout

- `index.json` — metadata list of all questions (file, collection, name, topic, difficulty, firms, tags)
- `<collectionCode>-<slug>.json` — one file per question

## Schema (uniform)

```json
{
  "slug": "3-die-minimum",
  "collection": "Set A",
  "name": "3 Die Minimum",
  "topic": "Statistics",
  "difficulty": "9",
  "tags": ["expected-value", "dice"],
  "askedIn": ["Jane Street", "Citadel"],
  "question": "…full problem statement (markdown/LaTeX)…",
  "hints": ["…"],
  "solution": "…full worked solution (markdown/LaTeX/code)…",
  "verified": true
}
```

## Fields

| Field | Type | Notes |
|---|---|---|
| `slug` | string | stable id, unique within a collection |
| `collection` | string | `Set A` (190, probability/stats/brainteasers, full solutions) · `Set B` (60, numeric answers + firm tags) · `Set C` (478, largest set with hints + firm tags) · `Set D` (101, classic puzzles) · `Set E` (147, theory problems with key ideas) · `Set F` (51, hardest proof tier) · `Set G` (189) / `Set H` (58) — derived variants, answers machine-verified by Monte Carlo simulation (`verified: true`) |
| `name` | string | display title |
| `topic` | string \| null | source's own topic (Probability, Expectation, Combinatorics, Statistics, Game Theory, Options Pricing, Coding, Market Microstructure, …). Scales/taxonomies differ between collections — not normalized. |
| `difficulty` | string \| null | source's own label: numeric 1–10 in some collections, Easy/Medium/Hard (and one "Deadly") in others. Deliberately NOT converted — normalize in your UI if you need a single scale. |
| `tags` | string[] | topic subtags |
| `askedIn` | string[] \| null | firms where the question was reported asked in interviews (367 problems have at least one firm) |
| `question` | string | full statement. Math is LaTeX in `$…$` (inline) and `$$…$$` (display) — KaTeX auto-render handles it. Some statements use `**bold**` markdown and Part 1/Part 2 headers. |
| `hints` | string[] | may be empty |
| `solution` | string \| null | full worked solution; may contain LaTeX, fenced code blocks (```python), `**bold**`. `null` on 8 problems without a published solution. |
| `verified` | bool \| null | Set G/H only: final answer confirmed by an executed Monte Carlo simulation |

## Collections

| Collection | Problems | Contents |
|---|---|---|
| Set A | 190 | interview questions + full solutions |
| Set B | 60 | numeric answers + firm tags |
| Set C | 478 | largest set, hints + firm tags |
| Set D | 101 | classic puzzles |
| Set E | 147 | theory problems with key ideas |
| Set F | 51 | hardest proof tier |
| Set G | 189 | derived variants (sim-verified) |
| Set H | 58 | derived variants (sim-verified) |

## Integration notes

- Difficulty scales are per-collection and intentionally not normalized — map them in your UI layer.
- A few Set A solutions end with an unclosed ```python fence (source data quirk) — treat trailing
  unclosed fences as closed.
- Refreshed exports are available on request when the MAT bank updates.

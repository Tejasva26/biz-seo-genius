# Blog quality evaluation (10 points)

Run `npm run eval:blog`, then score each file in `eval-output/` with this sheet.
Set `EVAL_BUSINESS_NAME` to use your real business name.

Score every category from 0 to 10. Total = sum of (score x weight).

| Category | Weight | 9-10 | 5-6 | 0-3 | Score |
|---|---:|---|---|---|---:|
| Factual accuracy and trustworthiness | 15% | Every claim checks out; uncertainty is stated | A vague or overstated claim | Anything invented or wrong | |
| Search intent satisfaction | 15% | Answered in the first lines; follow-ups covered | Answer is buried or partial | Misses the question | |
| Subject-matter depth | 15% | Explains why, trade-offs and edge cases | Correct but surface level | Definitions only | |
| Practical usefulness | 15% | A reader can act today and check the result | Generic steps | Nothing actionable | |
| Industry and audience relevance | 10% | Fits this reader's budget, time and skill | Some generic passages | Could be about any business | |
| Local relevance | 10% | Location changes the advice | City name sprinkled in | Absent or invented | |
| SEO structure and metadata | 10% | Accurate title and meta, clear hierarchy | Minor length or heading problems | Stuffed or misleading | |
| Readability and originality | 5% | Reads like an edited human article | Repetitive patterns | Filler | |
| FAQs and CTA | 5% | New, specific answers; honest next step | Repeats the body | Invented or useless | |

**Hard fail (score the article 0):** an invented name, contact detail, price,
testimonial or statistic.

## Checks to make by hand

The automated guard is pattern-based plus one AI audit. It cannot verify facts.

- [ ] No company or person appears that you did not supply
- [ ] Platform instructions match the platform's current help pages
- [ ] Local statements are true for the location
- [ ] No sentence reads as broken (a sign that something was removed or trimmed)
- [ ] No two sections give the same advice

Publish only at 9.0 or above after fixing what you found. Record the scores of
several runs: one good article does not show consistency.

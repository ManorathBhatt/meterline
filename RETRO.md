# Retro

## 1. The hardest bug you hit, and how you found it

The hardest bug was double-counting batch savings after prompt caching. The
first engine passed the sum-of-levers invariant test, so it looked correct.
The invariant only proves that the lever numbers add up to the total; it does
not prove that each lever uses the right base.

I suspected the batch step when I read the spec line "apply batchDiscount to
the batchEligiblePct share of that bucket's remaining cost". The code was
computing batch savings from the full bucket cost, not from the cost left
after caching. For a line with 50% cacheable prefix and 50% batch-eligible
traffic, the old code gave $0.4375 in batch savings instead of $0.3745. The
difference is small on one line but grows with volume.

I tried adding a test that checks the exact batch number after caching. It
failed on the old code, which confirmed the bug. I changed
`batchSavingsForBucket` to take the remaining bucket cost after caching, and
kept the regression test. I also found a second design bug while reading the
same code: routing never saved anything because downgrade had already moved
the whole line to the cheapest qualifying model. I first split the saving by
share, then made the levers exclusive. Each line now picks one lever:
downgrade moves 100% of requests, while routing moves only the routable share
and keeps the rest on the current model. Both still sum to the same total.

## 2. A decision you reversed during the week, and what changed your mind

I reversed how routing and downgrade share a line. The first version followed
the spec literally: downgrade the whole line to the cheapest qualifying model,
then route the routable share to the cheapest qualifying model. That made
routing savings always zero, because the line was already on that model. My
second version split the saving by share, but that still treated routing as a
label on downgrade. A reviewer pointed out that the chart would look inflated.

I made the levers exclusive instead. Each line picks one lever. Downgrade
moves 100% of requests when `routablePct` is 0% or at least 50%. Routing
moves only `routablePct` and keeps the rest on the current model when
`routablePct` is above 0% and below 50%. Tests check that routing and
downgrade give different numbers and never both fire. I also changed the
catalog from older GPT-4o and Claude Sonnet 4 models to current December 2026
models after checking official pricing pages. The assignment asks for models
"as of your submission week", and the old catalog would have failed that
requirement.

## 3. How your intake prompt evolved

An early version asked for a bare JSON array of workload lines. A test input
like "We run a support bot on GPT-6.3 Astra, about 40k chats a month, long
system prompt, and a nightly job that tags 200k tickets" came back wrapped in
markdown fences with a sentence before it. The parser failed and the user had
to use the manual form.

I changed the prompt to ask for a JSON object `{ "lines": [...] }` and turned
on `response_format: { type: "json_object" }`. I also added a defensive step
that strips code fences before parsing. A second input broke the next
version: "60% of the input is a system prompt" came back as
`cacheablePrefixPct: 60` instead of `0.6`. The schema rejected it, which was
correct but unhelpful. I added an explicit rule to convert percentages to
0..1 and listed the allowed model IDs so the model stops inventing names like
"GPT-4o". The review panel now marks every extracted value as inferred so the
user can fix it before any cost is shown.

## 4. How you used AI coding tools

I used an AI coding assistant to scaffold the Next.js project, draft the first
cost engine, write docs, and review the UI. I did not trust it with pricing
numbers, the lever math, or the final decision about what to ship. I checked
every price against the official provider pages and wrote them into
`PRICING_SOURCES.md` with the date. I kept the cost engine pure and tested it
directly.

One time the AI was wrong and I caught it: the first engine applied the batch
discount to the full bucket cost after caching. It looked right because the
invariant test passed. I caught it by reading the spec's "remaining cost"
wording and writing a test for the exact batch number. The test failed, and I
fixed the engine. I also caught the routing redundancy the same way: a test
for "routing savings > 0 when routablePct > 0" would have failed on the first
version. The lesson is to test each lever's number, not just the total.

## 5. Self-rating from 1 to 10

- **Discipline: 7.** The engine, tests, form, results page, docs,
  screenshots, and demo video are in place. The temporary deployment is live,
  but a permanent deployment and real customer conversations still need to be
  finished before the deadline.
- **Code quality: 8.** The engine is pure and typed, the schema is shared
  between manual input and AI output, and the tests cover edge cases. The UI
  is one large client component and could be split further.
- **Design sense: 7.** The results page has clear headline numbers, a simple
  lever chart, and honest messaging for low savings. It is clean but not
  visually distinctive yet.
- **Problem-solving: 8.** I found and fixed a real double-counting bug and a
  routing design flaw, and I kept the AI out of the cost path.
- **Product thinking: 7.** The report answers the user's question, shows
  trade-offs per line, and asks for email only after showing value. The GTM
  and unit economics are reasoned but not yet validated with real users.

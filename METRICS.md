# Metrics

## North Star metric

**Qualified savings reports per week.** A qualified report is a completed
report that shows at least **$500 per month** in savings and includes at least
one workload line.

Why this metric: Meterline's tool is a lead-generation asset that most people
use a few times a year, not a daily habit. Daily active users would reward
noise. Qualified reports measure the moment the product delivers real value to
a real buyer. They also predict revenue: teams with $500+/month in savings are
the pool that can become committed-capacity customers.

## Three input metrics that drive it

1. **Report completion rate** — visitors who submit the form divided by
   visitors who open the form. This measures whether the form is easy enough
   to finish. The plain-English intake and the example workload should move
   this number.
2. **AI intake success rate** — valid AI parses divided by AI intake attempts.
   A low rate means the prompt or schema is failing, and users are falling
   back to the manual form. Track fallback reasons by error code.
3. **Share and email capture rate** — reports that are copied, shared, or
   emailed divided by completed reports. This is the growth loop. A report
   that is shared brings the next visitor.

## What to instrument first

- `report_completed` with baseline, optimized, monthly savings, savings
  percentage, number of lines, and whether AI intake was used.
- `ai_intake_result` with success or error code (`TIMEOUT`,
  `AI_SCHEMA_MISMATCH`, `RATE_LIMITED`, `DAILY_CAP_REACHED`, and so on).
- `share_link_copied` and `lead_submitted` with the savings bucket.
- `cta_clicked` for the Meterline call-to-action above $1,000/month and the
  price-drop signup below $50/month.
- Page load performance and the p95 latency of `/api/parse`.

Do not log raw workload descriptions or email addresses in analytics. Keep
PII in the leads table only.

## What number would make you change direction

If after 60 days **fewer than 10% of completed reports show $500+/month in
savings**, the model catalog or the target audience is wrong. Either users are
already efficient, or the tool is attracting the wrong visitors. In that case,
change the landing copy and target teams with larger bills, or add a usage
import so users do not have to guess token counts.

A second trigger: if **fewer than 2% of high-savings reports book a call**,
the lead handoff is broken. The report is interesting but not urgent. Change
the CTA, add a benchmark comparison, or offer a free review call with a
pre-filled report.

A third trigger: if **AI intake success rate stays below 80%**, turn AI intake
off by default and invest in the manual form and usage import instead. A
failing AI feature costs money and trust.

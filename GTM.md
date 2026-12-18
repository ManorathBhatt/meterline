# Go-to-Market

## Exact target user

The buyer is a **Head of Engineering or CTO at a Series A or Series B SaaS
company with 15–80 engineers**. The company has shipped an AI feature in the
last 6–12 months and now spends **$3,000–$30,000 per month** on LLM APIs. The
user who fills the form is often a senior backend engineer or an AI lead who
owns the API bill. They are not ML researchers. They picked one model at
launch and never revisited it.

## The moment they need this tool

The trigger is a bill review. The CFO or finance lead asks why the cloud bill
jumped, or the monthly invoice crosses a threshold the team did not plan for.
The engineering lead opens the provider dashboard, sees one model name on
almost every request, and asks: "Are we overpaying for simple classification
and summarisation?" They search for **"LLM API cost calculator"**, **"GPT
cost comparison"**, **"cheaper alternative to Claude for classification"**,
or **"prompt caching savings calculator"**. They want a number they can put in
a slide, not a sales call.

## Where they spend time online

- **Hacker News** (Show HN, comments on pricing and model launch threads)
- **Latent Space** newsletter and Discord
- **AI Engineer** conference Discord and Slack communities
- **MLOps Community** Slack
- **r/LocalLLaMA** and **r/MachineLearning** (for open-weight comparisons)
- **X lists** of AI infra founders and LLM ops engineers
- **Provider Discords** (OpenAI, Anthropic, Google AI developers)

## First 100 users in 30 days with no paid budget

1. **Week 1 — launch on Hacker News and Product Hunt.** Post a Show HN titled
   "I built a free LLM cost calculator that shows cheaper models that meet
   your quality bar". Include a real example report with a public URL and a
   screenshot of the lever chart. Answer every comment with the actual math.
   Target: 40 reports from HN and 20 from Product Hunt.
2. **Week 2 — write two teardown posts.** "What a 40k-chat support bot
   actually costs on six providers" and "The three levers most teams miss:
   caching, batch, and routing". Post them on the company blog, cross-post to
   Hacker News and Latent Space, and link the calculator at the end. Target:
   25 reports.
3. **Week 3 — direct outreach to 30 engineering leads.** Find companies that
   recently announced an AI feature on LinkedIn or Product Hunt. Send a short
   note with a pre-filled report link for a typical workload and offer to
   review their real numbers. Target: 15 reports and 3 conversations.
4. **Week 4 — partner with a newsletter.** Offer the AI Engineer newsletter a
   short guest section with a unique report link. Target: 20 reports.

Total: about 120 reports in 30 days. Track which channel produced each report
with a `?ref=` query parameter.

## One distribution channel only Meterline could use

**The Meterline invoice.** Every existing committed-capacity customer gets a
monthly savings summary. Add a line to that summary: "Share this free
calculator with another team." Because Meterline already sees the customer's
committed usage, it can show a real "you saved X% with committed capacity"
number next to the calculator link. No competitor can put a verified savings
report inside a customer's invoice. A second Meterline-only channel is the
routing gateway dashboard: show a "potential savings if you routed more
traffic" card that links to the calculator.

## What good week-1 numbers look like

- 150+ completed reports
- 25%+ of reports show more than $500/month in savings
- 8%+ of visitors copy or email the report link
- 10+ email captures
- 3+ calls booked with teams above $1,000/month in savings
- 1–2 inbound questions from people who want to know how the routing split is
  calculated

If week 1 gets fewer than 50 reports, the problem is distribution, not the
product. If it gets reports but no email captures, the problem is the report
page.

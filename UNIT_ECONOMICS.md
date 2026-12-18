# Unit Economics

All numbers are assumptions for a fictional company. The goal is to show the
math and the conditions that must hold.

## What a converted customer is worth

Meterline sells committed-use API capacity at a discount. Assume a converted
customer signs a **12-month contract of $60,000 per year** ($5,000 per month)
for API capacity. Assume Meterline's gross margin on that capacity is **25%**
(it buys wholesale capacity and resells at a discount, and pays for the
routing gateway and support). Gross profit per customer per year is therefore:

```text
$60,000 contract value * 25% gross margin = $15,000 gross profit / year
```

If usage grows 30% in year two, gross profit rises to about $19,500. Use
$15,000 for the base case.

## Customer acquisition cost by channel

| Channel | Cash cost | Reports per month | Cost per report | CAC per customer (at 0.5% report -> customer) |
|---|---|---|---|---|
| Hacker News / Product Hunt launch | $0 cash, ~20 founder hours | 60 | ~$17 (time at $50/h) | ~$3,400 |
| SEO teardown posts | $150 per article | 25 | $6 | ~$1,200 |
| Newsletter sponsorship | $500 per send | 50 | $10 | ~$2,000 |
| Direct outreach | $0 cash, ~10 founder hours | 15 | ~$33 (time) | ~$6,600 |

Blended CAC target: **$2,000–$3,000 per paying customer**. The organic
channels (SEO and newsletter) are the cheapest. Paid search is not in the plan
because a $8 click with a 20% form completion rate costs about $40 per report,
or $8,000 per customer, which is too high for a $15,000 gross profit.

## Conversion rates needed

Assume:

- 2% of reports with more than $1,000/month in savings book a call.
- 25% of calls become paying customers.

Then the report-to-customer rate is:

```text
2% call rate * 25% close rate = 0.5% of reports become customers
```

To get one customer, Meterline needs **200 reports**. At a blended CAC of
$2,500, the cost per report must be at most **$12.50**:

```text
$2,500 CAC / 200 reports = $12.50 per report
```

That is achievable with organic channels ($6–$17 per report) and hard with
paid ads. The plan should stay organic until the report-to-call rate is
proven.

## What would have to be true for $1M ARR in 18 months

At a $60,000 annual contract value, $1M ARR needs:

```text
$1,000,000 / $60,000 = 16.7 customers, round to 17 customers
```

At a 0.5% report-to-customer rate, 17 customers need:

```text
17 / 0.005 = 3,400 reports over 18 months
3,400 / 18 months = 189 reports per month
```

If 30% of visitors complete a report, that is about **630 visitors per
month**, or about **21 visitors per day**. That is a realistic target for a
free tool with a Hacker News launch, two SEO posts per month, and one
newsletter mention per month.

The conditions that must hold:

1. **ACV of at least $60,000.** Smaller teams with $500/month in savings will
   not sign a $60k contract. The tool must surface teams with $1,000+/month
   in savings and route them to sales.
2. **At least 15% of reports show more than $1,000/month in savings.** If most
   reports show small savings, the lead pool is too thin.
3. **2% of high-savings reports book a call and 25% close.** If the call rate
   is 1% or the close rate is 15%, the report volume needed doubles.
4. **Gross margin stays at 25% or better.** If Meterline discounts capacity
   too deeply, the $15,000 gross profit per customer shrinks and CAC must
   shrink with it.
5. **Annual churn stays under 10%.** At 20% churn, the lifetime value halves
   and the business needs twice as many customers.

## The math in one line

```text
$1M ARR = 17 customers * $60k
17 customers = 3,400 reports * 0.5% conversion
3,400 reports = 189 reports/month * 18 months
189 reports/month = ~630 visitors/month at 30% completion
CAC $2,500 = $12.50 per report * 200 reports per customer
```

The model works if organic channels keep cost per report under $12.50 and the
high-savings share of reports stays above 15%.

# Pricing proposal

**Draft for Christion's review. Figures are planning estimates, not quotes from vendors.**

## Cost floor (small launch)

Assumptions for a first paid cohort, not a scale forecast:

| Item | Monthly estimate | Notes |
| --- | ---: | --- |
| App hosting with persistent disk or small VPS | $12–$40 | SQLite needs a persistent disk. A platform that wipes disk on restart is not acceptable for customer data. |
| Domain, DNS, email sending | $5–$20 | Transactional mail for receipts and onboarding |
| Backups | $5–$15 | Nightly database copy |
| Payment processing | ~3% + $0.30 per charge | Stripe-style card fees, test mode until launch |
| Support time | 4–8 hours | Import questions, timezone mistakes, refund handling |
| Owner review / compliance reading | 2–4 hours | Policy and disclaimer checks |

A lean monthly operating floor is roughly **$40–$120** plus support time, before tax and before any paid acquisition.

## One-time purchase vs subscription

| Model | Proposed price | Why it can work | Main risk |
| --- | ---: | --- | --- |
| One-time | **$197** | Matches a focused research tool. Buyer owns the current version. Lower ongoing support expectation if updates are optional. | Revenue stops after the first cohort unless updates or a new version are sold. |
| Subscription | **$29 / month** or **$290 / year** | Covers hosting, backups, and support while the lab is used. Easier to fund CSV-import help. | Churn if the buyer only needed one research cycle. |
| Hybrid | **$149** one-time + optional **$12 / month** update/support | Lowers the first purchase and keeps a support path. | Two offers can confuse a first launch. |

## Recommendation

Launch with a **one-time $197** test-mode checkout, plus a clearly optional **$19 / month** support-and-updates plan after the first version is stable.

Reason: the MVP is a self-serve lab, not a data service. A one-time price matches “buy the workspace.” The optional monthly plan exists only if Christion wants to fund ongoing support. Do not advertise either price as an investment that pays for itself.

## What not to do

- Do not price against invented “average trader profits.”
- Do not offer performance-based fees.
- Do not turn on live Stripe charges until policies, refund handling, and hosting persistence are reviewed.

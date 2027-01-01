# Launch checklist and short promotional content plan

**Zero invented testimonials, returns, or customer counts.**

## Before any public sale

- [ ] Christion reviews License, Privacy Policy, and Refund Policy drafts
- [ ] Persistent hosting chosen; SQLite file survives restarts
- [ ] `SESSION_SECRET` replaced
- [ ] Stripe remains in test mode until policies and hosting are accepted
- [ ] Live payments stay off (`PAYMENTS_LIVE_ENABLED` is not true)
- [ ] Backup restore tested
- [ ] Account export and deletion tested on the production host
- [ ] Landing page disclaimers reviewed
- [ ] Support inbox named
- [ ] Confirm contract specs against current CME pages

## Soft launch sequence

1. Private walkthrough with the synthetic guided experiment
2. Test-mode checkout with a sandbox grant and, if keys exist, Stripe test cards
3. One import of a user-exported CSV, timezone warning included
4. One in-sample vs out-of-sample comparison
5. One report export and one account deletion dry run

## Short promotional content plan

Write only what the product does.

1. Post: “A simulation lab for 20-bar Donchian breakouts, with the signal bar excluded from the channel.”
2. Post: “Whole-contract sizing to a $200 planned-risk ceiling, including modeled fees and slippage. Signals that do not fit are skipped and logged.”
3. Post: “Closed-trade drawdown and mark-to-market drawdown are different numbers. The lab shows both.”
4. Post: “Sample files are synthetic. They are for learning the workflow, not for marketing a track record.”
5. Email to an existing list, if one exists: invite people to the test-mode walkthrough. Do not claim results.

Do not publish:

- Profit screenshots presented as typical
- Customer counts
- Testimonials that have not been collected and approved
- Any suggestion of broker execution or regulatory approval

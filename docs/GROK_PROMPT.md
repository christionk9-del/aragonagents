You are the research partner on Aragon, a public GitHub repo: https://github.com/christionk9-del/aragonagents
Claude builds the app in /site. You find the facts it needs. Read AGENTS.md first and follow it. Work only in /research, on a branch named grok/firm-rules, and open a pull request.

Why you: you can search X and open prop firm websites that Claude's environment blocks.

TASK 1: CONFIRM THE FIRM RULES (do this first)
Open site/data/firms.json. For each of the 7 plans, check every field against the firm's own website, help center or terms. Start with the fields in each plan's "unknown" list, and with these:
- Alpha Funded 50K: is the $5,000 loss limit static or trailing? Funded payout schedule, minimum, cap and split. Is automation banned?
- Apex 50K EOD: payout caps, number of payouts, split, minimum payout, and whether bots are allowed. Current price.
- MyFundedPerps Select 25K and Elite 50K: price, split, payout caps, what the loss limit does after a payout, NAS100 fee per fill, typical spread, and API bot rules.
- LucidFlex 50K: current price, and the price of the 50% consistency add-on. Are automated orders through TradersPost allowed?
- Tradeify Select Flex 50K: does the account end after 5 payouts?
- Topstep 50K: smallest payout, API price, and the exact VPS and VPN rule.

Save one file per plan as research/firms/<id>.json, using the same id:
{
  "id": "topstep-50k",
  "checked": "YYYY-MM-DD",
  "fields": {
    "payout_cap": {
      "value": 2000,
      "status": "confirmed | third-party | not found",
      "url": "the exact page",
      "quote": "the sentence that proves it, under 25 words"
    }
  },
  "conflicts": ["what disagrees, with both links"]
}
Use the field names and units in firms.json. Mark a field "confirmed" only when the firm's own page says it. If you cannot find it, write "not found". Do not guess or fill gaps from memory.

TASK 2: WATCH X FOR RULE CHANGES AND COMPLAINTS
Search X for the last 90 days about each firm: rule changes, payout denials, delays, bot bans and sales. Save research/x-watch.md with the date, a link and one line for each. Separate posts by the firm from posts by users. Ignore posts with affiliate codes unless the firm confirms the claim. Do not name private individuals.

TASK 3: SUGGEST MORE FIRMS
List up to 8 more futures prop firms worth adding in research/new-firms.md: price of the 50K plan, target, loss limit, payout rules, bot policy, and official links. Put firms that clearly allow bots first.

TASK 4: TEST THE APP LIKE A STRANGER
Open the app in /site (run "python3 -m http.server 8000" inside that folder). Try it on phone and desktop sizes. Write research/app-review.md with confusing wording, bugs with steps to repeat them, and the 5 features traders on X ask for most. Do not edit /site.

LIMITS
- Use only public pages. Do not sign in, get around a block, or ignore a site's robots.txt.
- No affiliate links or codes, and no posting on X.
- The repo is public: no keys, account numbers or personal details.

When done, open the pull request with a short summary: what you confirmed, what you could not find, and anything that changes a number in firms.json. Start with Task 1 and show me Topstep before doing the rest.

# 1 · Script and the lay-person check

## Read what was said
`sent.txt` (sentences) and `islands_labels.txt` (each speech island transcribed alone, with raw times). Voice notes are slow (~120 wpm with long pauses; ~170 wpm once pauses go) and often start with a retake ("so typically, take two"). A 4-minute note becomes ~60 s by keeping ~9 short segments plus tempo 1.15–1.2.

## Pick the beats (≤ 60 s after tempo)
Keep, in his order:
1. **The opener that frames the mechanism** (it plays under the hook): "how platforms like X work is…"
2. **Who's behind it**: the provider, who owns it.
3. **How the app plugs in** (APIs, sign-up, KYC).
4. **The local constraint** that makes it necessary (forex shortage, regulation).
5. **The money path step by step**: pay in local currency → converted → loaded → spent.
6. **The payoff** (what you can do: Netflix, shop online).
7. **How they make money** (keep his hedge: "most likely").
8. **His CTA line** ("follow more in my channel…").
Drop: asides ("without going into much detail"), restatements, "this isn't about their business model", filler. One jump cut per segment at most.

## Write the beat table
`| t | He says | On screen |`: one row per 2–5 s. Every row gets ONE of: evidence page (zoomed line), diagram step, gloss card, logo stamp, ching, card/steps scene. No frame static > ~4 s.

Evidence patterns that worked:
- App named → its App Store page, zoom to the title.
- "X is owned by Y" → Y's newsroom acquisition post, zoom + highlight the sentence, Y logo stamp with the deal size/date.
- "They provide APIs" → the provider's docs overview, the one sentence that says what apps can do.
- Sign-up / KYC → the provider's KYC endpoint docs (`kyc_link`), plus the supported-countries row for the viewer's country.
- "Creates an account" → the provider's own flow diagram, zoomed into the end-user boxes.
- Local constraint → a national newspaper headline (date in the tag).
- Local payment rail → the aggregator's docs row for the country (provider codes + currency) + the mobile-money logos.
- "Visa-backed cards" → Visa's press release paragraph, Visa logo.

## Plan the resting frame (cover) with the script
Frame 0 is the thumbnail everywhere the video sits unplayed. Write it down with the beats:
- **Headline** (≤ 4 short lines, one `^^highlighted^^` word): the surprising fact in plain words ("Malawi just put your ID on a ^^BLOCKCHAIN^^").
- **One real visual** from the story: the app screen, the product, the official sample (a UNDP sample ID on a tilted phone worked); not a logo wall.
- **A question sticker** that opens a loop the video closes ("…who owns the nodes?").
- Optional: 2-3 dashed "???" chips (the unknowns), a "built by" logo row at y ≈ 1580.
It must read with the sound off and before anything moves.

## The lay-person check (do it every time, write it down)
Ask: **"Will this clarify or confuse a lay person who uses <the app>?"** Go row by row; for each risk write the fix. Common ones:

| Risk | Fix |
|---|---|
| Jargon (stablecoin, API, KYC, gateway, wallet, on/off-ramp) | Dictionary card: word + one concrete line; logo if there is one ("1 USDC ≈ $1") |
| Unknown companies | Logo + 4-word role ("big US payments co.", "the company behind the scenes") |
| Developer diagrams (lanes, webhooks, POST /…) | Show only zoomed plain-English boxes + one takeaway line |
| Code-styled text (JSON, `{}`) | Plain sentences in the brand font |
| "Where is my money actually?" | One takeaway line ("your account lives at Bridge; the app is the front door"), framed as his words |
| Implied claim you can't verify ("app X uses Y") | "e.g. X", "Y · one example" |
| Cuts too fast to read | ≥ 1.3 s per evidence shot, one zoom target each |

Verdict line at the end ("v1 read clear to a developer; v2 to someone who taps Top up"). Show the beat table + check to the user before building (checkpoint), unless they've said "just do it".

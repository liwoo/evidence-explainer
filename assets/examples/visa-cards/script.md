# v2 script: voice is unchanged (59.4 s cut); visuals rewritten for a lay Timon user

| t (s) | He says | On screen |
|---|---|---|
| 0–2.5 | "So how platforms like Timon work…" | HOOK over blurred Timon App Store page: NO FOREX / "so how are apps handing Malawians a Visa card?" |
| 2.5–3.6 | "…Timon work is that they" | Timon page full-screen, zoom to title, highlight |
| 3.6–4.3 | "subscribe to a" | Big-picture diagram starts: YOU (phone) → THE APP (Timon icon) |
| 4.3–6.6 | "stablecoin to Visa" | Dictionary card: STABLECOIN = a digital dollar, 1 USDC ≈ $1 (USDC logo, click) |
| 6.6–10.3 | "interface behind the scenes. An example of that is a service called" | Diagram: YOU → APP → ??? (behind the scenes) → VISA CARD (Visa logo, click) |
| 10.3–11.6 | "Bridge.xyz" | bridge.xyz full-screen + Bridge logo stamp (click) |
| 11.6–13.6 | "which is owned by Stripe" | Stripe newsroom, zoom to "completed its acquisition of Bridge", Stripe logo (click), "$1.1B · Feb 2025" |
| 13.6–17.0 | "They provide APIs to developers and companies like Timon" | Bridge docs zoom: "offer a Visa card to customers in multiple markets"; dictionary card: API = a plug that lets apps use Bridge |
| 17.0–23.0 | "…their own interface where you sign up… passed on to Bridge" | STEP 1 · SIGN UP: "your ID details" travels YOU → APP → BRIDGE |
| 23.0–25.0 | "…who would then use them" | Bridge supported countries: zoom on the MALAWI row |
| 25.0–28.0 | "as the KYC needed" | Bridge KYC docs zoom + dictionary card: KYC = Know Your Customer, your ID + selfie check |
| 28.0–30.9 | "to create a Visa account for you" | Bridge's own diagram, zoomed into "Bridge provisions the card account" → "User receives card details to spend anywhere Visa is accepted"; CHING ✓ Visa account created |
| 30.9–34.0 | "Now because Malawi is facing a forex shortage" | Nation Online headline, zoomed |
| 34.0–38.9 | "they will ask you to pay in Malawi Kwacha using a local payments gateway" | STEP 2 · PAY IN KWACHA: K travels YOU → APP, CHING ✓ K received; Airtel Money + TNM Mpamba logos (clicks) |
| 38.9–41.0 | "or an international one like pawaPay" | pawaPay docs zoom on Malawi rows (Airtel, TNM, MWK) + pawaPay logo (click) |
| 41.0–46.0 | "They would buy the stablecoin equivalent. They would load it into your wallet" | STEP 3 · KWACHA → DIGITAL DOLLARS: K → USDC (USDC logo, click), USDC travels APP → BRIDGE, CHING ✓ +USDC in your wallet |
| 46.0–50.3 | "And you could create virtual cards that are Visa backed" | Visa press release zoom on the stablecoin-linked cards paragraph + Visa logo (click) |
| 50.3–53.0 | "use to shop online, pay for Netflix" | STEP 4 · SPEND: virtual Visa card, Netflix logo (click), CHING ✓ Netflix approved |
| 53.0–56.0 | "How they make money? Most likely… exchange rates" | THE SPREAD in plain words: you pay Kwacha at their rate → they buy dollars cheaper → they keep the difference ("most likely") |
| 56.0–60.4 | "You can follow more in my channel…" | FOLLOW ~/liwucodes + logo recap (You → App → Bridge → Visa) |

## Lay-person check: would this clarify or confuse someone who uses Timon?

| Moment | Risk for a lay Timon user | Fix in v2 |
|---|---|---|
| "stablecoin to Visa interface" | Jargon. Nobody knows what a stablecoin is | Full-screen dictionary card: "a digital dollar · 1 USDC ≈ $1" with the USDC logo |
| "Bridge.xyz… owned by Stripe" | Two unknown companies | Logos + one line each: "Bridge: the company behind the scenes", "Stripe: big US payments company" |
| "APIs to developers" | Jargon | Dictionary card: "API = a plug that lets apps like Timon use Bridge" |
| "KYC" | Jargon, though users did the ID + selfie step | Dictionary card: "Know Your Customer: the ID + selfie check you did when signing up" |
| Bridge's swimlane diagram (webhooks, POST /wallets) | **Confusing**: developer diagram | Zoom only into two plain-English boxes ("Bridge provisions the card account", "User receives card details…"); never show the full diagram |
| "Visa account for you" | Where does my money actually sit? | Label: "your account lives at Bridge, and the app is the front door" (his framing) |
| "local payments gateway" | Abstract | Airtel Money + TNM Mpamba logos: the thing they actually pay with |
| "buy the stablecoin equivalent" | Why convert? | STEP 3 card: "your Kwacha → digital dollars", and the wallet balance tops up with a ching |
| v1's JSON styling `{ "you_pay": … }` | Reads as code and loses non-developers | Replaced with plain sentences |
| Timon + Bridge | Could read as "Timon uses Bridge" (unverified) | Middle node says "BRIDGE (one example)", app node says "e.g. Timon" |
| Too many fast cuts | Can't read the evidence | Every evidence shot ≥ 1.3 s with a zoom onto the one line that matters |

Verdict: v1 was clear to a developer; v2 should be clear to someone who just taps "Top up" in Timon. It keeps evidence, but every jargon word gets a 2-second plain-English gloss.

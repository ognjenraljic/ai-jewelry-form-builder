# Metal movement (26.11.2026)

Tab "Metal movement" in the client portal: chart of gold, silver and platinum prices and price alerts.

- **Chart**: 1D, 1W, 1M, 1Y, 5Y and Custom (two dates, from 2000-01-01), per gram or per troy oz, hover shows price and time, cards for the three metals with the change over the selected range, Start / Now / High / Low / Change. Code: `public/portal/metals.js`.
- **Design (redesign 26.11.2026)**: metal cards with symbol badge, price, % badge and sparkline; the chart is plotted by sample index (weekends and closed hours do not draw flat lines), y labels on the right with a pill for the last price, a dashed last-price line, and a hover tooltip with price, % from the start of the range and the date; KPI row Open / High / Low / Range / Change; alerts card with an On/Off switch, threshold buttons + custom %, metal toggles, progress to the next alert per metal and a table of recent alerts. Lesson: a missing `}` at the end of the chatbot CSS block nested every `.mm-*` rule inside a `max-width: 1180px` media query, so the first release looked unstyled on wide screens. After every CSS merge check the brace balance.
- **Data**: live (spot) price from gold-api.com (the same as "Live price" in Pricing); history from Yahoo Finance, COMEX futures GC=F, SI=F, PL=F (unofficial public endpoint, no key). History is cached in D1 (`metal_cache`, shared by all stores; TTL 2 min for 1D up to 12 h for 5Y, 1 h for custom) and every series is scaled so it ends on today's spot price (futures are ~1-2% above spot), so the numbers match the Pricing tab; percent changes are not affected. If Yahoo does not answer: the last cached data is shown, otherwise our own 5-minute samples (`metal_samples`), otherwise a clear message.
- **Alerts**: on by default at 5% for all three metals, per store. The cron every 5 minutes (`metalSweep` in `src/metals.js`) stores a spot sample and compares each store's baseline with the price; at a move of the chosen percent (0.5 to 50, up or down) it writes an alert (`metal_alerts`) and the new price becomes the baseline, so the next alert comes after another full percent. Saving settings, changing the percent, turning alerts back on or adding a metal resets that baseline to today's price. Alerts show in Notifications (counted as unread) and in the tab under Recent alerts, with a progress bar toward the next alert.
- **Routes**: `GET /api/portal/metals?range=1d|1w|1m|1y|5y|custom&from=&to=`, `GET|PUT /api/portal/metals/settings`, `POST /api/admin/metals/sweep[?at=ms]` (admin, for tests).
- **Config**: `MARKET_BASE` and `YAHOO_BASE` vars replace the two sources (tests use `scripts/mock-metals.mjs`). Migration `0042_metals.sql`.
- **Checks**: `node scripts/mock-metals.mjs 8898`, `MARKET_BASE` and `YAHOO_BASE` in `.dev.vars`, then `BASE=... node scripts/metals-check.mjs` (47).
- **Risk**: Yahoo's endpoint is unofficial. It can rate limit Cloudflare addresses or change without notice; that is why history is cached and there is a fallback. If it proves unreliable, swap the source in `history()` (only that function).

## Team alerts: text and LeadConnector app (4.12.2026)

Every metal alert (the same one that shows in Notifications) also goes to the store's team. Never to customers.

- **Text**: from the store's Quo number to the numbers in Metal movement → Price alerts → "Also text these numbers" (up to 5 US numbers). Works without A2P in GoHighLevel because it goes through Quo. One text per alert check; if two metals move in the same check, one text with two lines:
  > District Jewelers: Metal movement, Dec 3, 10:55 PM MST
  > Silver moved -5.08% · $45.76 to $43.43 per oz
  Time is in the store's time zone (Bookings). Without Quo the alert is still saved and the row says why no text went out. The store's own Quo number is skipped (Quo cannot text itself). No retries: the price has moved on.
- **LeadConnector app (GoHighLevel)**: checkbox "Notify the LeadConnector app" (on by default when GHL is connected). We create one internal contact per store, "Metal price alerts (JewelryLead)" (`metal-alerts@jewelrylead.com`, DND on, tag `jl internal`), write the text into the contact field **JL Metal Alert** (`{{contact.jl_metal_alert}}`, created automatically) and add the tag **`jl metal alert`** (removed first, so it fires every time). The contact id and field are cached in `clients.data.metals.ghlContact` / `ghlField`; a deleted contact is recreated.
- **GHL workflow to build once** (Automation → Workflows → Create → Start from scratch), name "JL Metal alert (team)":
  1. Trigger **Contact Tag** → Tag Added → `jl metal alert`. Settings: Allow re-entry ON.
  2. **Remove Contact Tag** `jl metal alert`.
  3. **Internal Notification** → type **In-App** → Users: everyone who should get it (they get a push in the LeadConnector app and the bell in GHL). Title: `Metal movement`. Body: `{{contact.jl_metal_alert}}`. Redirect page: none.
  4. No SMS step in GHL (texts already go out through Quo, so this would send them twice). No ack webhook.
  Publish.
- **Portal**: Price alerts card (numbers, checkbox, Send a test, last test result per number), Recent alerts column "Sent to team" (per number Sent / Delivered / Failed, reason on hover), Workflows tab section **Team workflows** with the "Metal price alerts" flow (Price moves → Text your team → LeadConnector app). Customer flows are under **Customer workflows**.
- **Data**: `clients.data.metals.notify = { sms: [E.164...], ghl: bool }`; every send is a row in `metal_alert_sends` (migration 0053), the Quo webhook marks delivered / failed. Routes: `PUT /api/portal/metals/settings` accepts `notify`, `POST /api/portal/metals/test`. The master Automations switch does not affect team alerts; turning Price alerts off stops them.
- **Check**: `scripts/metal-team-check.mjs` (25, with mock-metals, mock-quo, mock-ghl; header has the commands). If `wrangler dev` fails with "remote session could not be authenticated", use `wrangler dev --local` (only the AI binding is remote).

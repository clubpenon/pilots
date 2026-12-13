# Website ideas (clubpenon.org): dictated 2026-12-12

Notes for the next version of the main website (`clubpenon/web`). Not related to the pilots docs site.

## Landing page

- Full-screen photo of El Peñón: flyable day, cumulus, great XC look. The rock centered on mobile and desktop
  (separate crops per breakpoint), not over-zoomed. Makes you want to fly it.
- Top menu transparent over the photo: text only. Logo left, links right.
- Punchline on the grass at the foot of the rock. A strong line, not "Welcome to El Peñón".
- Load sequence: photo only → punchline fades in (~1 s) → menu fades in (~1 s) → a **Fly** button appears in the
  middle, on the rock. Respect prefers-reduced-motion.
- **Fly** → straight to the pass shop.

## Pass shop

- Cards, in order: 1 day, 2 days, 3 days, 7 days, 15 days, then longer passes.
- The 7-day pass (best seller) shows first with a star: clearly visible, not tiny, no "Best seller" label.
- Two pass families:
  1. Duration passes (week, month…): activated on first scan, expire N days later (current behavior).
  2. Day credits: buy N single days, use them whenever. Price per day decreases with quantity.
- Later: seasonal pricing (requires picking the visit dates).
- Pricing problem: today 1 day = 300 MXN, 7 days = 1,500, 15 days = 1,700, 1 month = 2,200, Annual Pass = 4,000 MXN.
  Flying once a week = 52 × 300 = 15,600 MXN; 30 days = 9,000 MXN. Day credits must not be so degressive that they
  beat duration passes or the Annual Pass (30 flexible days are worth more than a 1-month pass flown half the time).
  Options: N days ≈ N-day pass price; or past X days, point to the Annual Pass. Model it in a spreadsheet.
- 2-day weekend discount.

## Who each pass is for

- At checkout, for every pass: "Who is this for? Me / someone else".
- Someone already entered once is picked again with one click (no retyping).
- The buyer (guide, or Monica buying for Rudy) must clearly understand they enter the details of the pilot who will
  use that QR code.
- Each holder has their own email, different from the buyer's; one email = one holder.
- Buyer picks the holder's language (ES or EN only).
- Buyer's order page shows each holder's status: waiver signed, registration done, signed off, pass ready.

## Holder activation flow (email checklist)

Email: "<Buyer> bought you a Club Peñón entrance pass. To activate it:" + a table:

1. ❌ Sign the waiver
2. ❌ Pilot registration: pilot details + upload a photo of your license
3. ❌ (only without a license or P1–P3) Get signed off by an instructor/guide
4. 🔒 Download or print your pass (locked until the steps above are done)

- Each line links to its page. Finishing a step → redirect to the next one + a new email with the table updated (✅).
  The last email has the pass download link.
- Sign-off: the pilot picks an instructor from a list → the instructor gets an email → co-signs the pilot's waiver.
- Signatures fully digital: store the drawn signature and the signed text separately; rebuild a document on demand.
  No stored PDFs of signed waivers.
- Back-office queue to verify ID/license photos and approve them. Goal: on QR scan at the gate the pilot is known,
  verified, and all their data is there.

## At the gate (iPad)

- Everything doable in person: staff place the order (find an existing customer by name, or create one); the pilot
  signs on the iPad.
- Once the cashier validates the order, the QR shows on screen (and is emailed): QR + holder name + pass type +
  validity. Several passes → arrows to the next one. Pilots photograph it.
- Nice to have: AirDrop / Quick Share (unreliable). Evaluate Apple/Google Wallet passes instead.

## Existing work to build on

- `web/docs/development/phase-20-tickets-plan.md` (Holder ~70 fields, Ticket + QR, release of liability) and
  `phase-21-shop-emails-plan.md`; `apps/shop/templates/shop/checkout_attendees.html` already exists. Revise these.
- Is the live shop the Django app or still Shopify? (pilots fees page links clubpenon.org/products/season-passes)

## Open questions

- Day credits: N QR codes, or one QR with a balance?
- Does the buyer pay before holders complete their steps (pass locked until done)?
- Hero photo: source and licensing.

## Reminders

- Board of Directors (Consejo Directivo): review pass prices: 2-day weekend discount; day-credit curve vs.
  duration passes vs. Annual Pass.
- Ask Victor: is a checkbox enough for the waiver, or is a drawn signature required? Same for the instructor sign-off.

# Trainers and quick booking — design

## Intent
Visitors (parents, adult players) should see who trains them and be able to sign up in a couple of taps from a phone, without calling. Stage 3 of the project plan.

## Goals
- Quick booking without any form: choose gym and audience (children/adults), then call, WhatsApp, Viber or Telegram.
- Trainer cards (photo, name, specialization, experience, gyms) on the home page and, with a booking button, on the gym page. The button opens the booking dialog scoped to that trainer's gyms.
- Everything translated ro/ru/en. Everything editable in Sanity.

## Non-goals
- Any form, server endpoint, email or message storage. No personal data is collected, stored or sent to analytics.
- Separate trainer pages; reviews; online payment.

## Constraints
- Existing privacy rule: analytics events carry names of actions only (test "Booking analytics omit player and contact details" must keep passing).
- No prices anywhere. Home page layout must not shift (CLS 0) while trainers load.
- Messenger limits: WhatsApp (`wa.me`) and Telegram (`t.me/<username>`) accept prefilled text; Viber's chat link does not, so Viber just opens the chat.
- Assumption to confirm with the owner: each gym's phone number is also its WhatsApp/Viber number.

## Approaches
1. **Messenger deep links, no form (chosen):** zero backend, zero stored personal data, fastest for the visitor; limitation is no structured record of requests.
2. Form + serverless function forwarding to a Telegram bot: gives a record but needs a bot, secrets, spam protection and stores personal data.
3. Third-party form service: quick, but sends visitors' data to a third party and adds scripts that hurt load time.

## Design
- `src/lib/messengers.ts` (pure): phone normalization (+373 numbers in `+373…`, `373…`, `0…` forms), `whatsappUrl`, `viberUrl`, `telegramUrl`, localized prefilled text naming gym, audience and trainer.
- Booking dialog: pick audience chips; each gym block shows Call, WhatsApp, Viber, Telegram (only if the gym has a handle), Directions. Optional props scope it to given gyms and a trainer.
- Sanity: gym `telegram` (username, optional); trainer `order` (number, optional). The gym phone drives call/WhatsApp/Viber, falling back to the club phone.
- Trainer cards component used on home (replaces name list) and gym page; trainers without a gym show on home and open the full gym list.
- Analytics: `messenger_click` event with channel name only.

## Left to the builder
Visual styling (follow existing club-* classes), exact copy wording, ordering of buttons.

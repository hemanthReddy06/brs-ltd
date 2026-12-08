# BRS Connect UX refinement report

Date of review: 8 December 2026. The original audit at `docs/ux-audit/BRS_CONNECT_UX_UI_AUDIT.md` is unchanged and remains the baseline. New screenshots are in `docs/ux-audit/screenshots/refinement/`. Baseline screenshots were not overwritten.

This is an evidence-based re-score of the interactive proof of concept after the improvement sprint. The target band of 8.0–8.5 was an objective. It is not the score awarded.

## 1. Executive summary

The proof of concept is clearer to demonstrate and more useful as a workshop diary. Signed-in pages no longer pretend the customer is signed out while the session loads. Confirmation reads as one receipt. Service pages explain the difference between interim, full and major work, and they label that explanation as demonstration copy. The administrator diary shows the day as a time grid on a desk and as an agenda on a phone.

Overall UX/UI is **7.3 / 10**, up from 6.7. Customer application **7.4**. Administrator application **7.2**. That is a real gain. It is not a commercially finished brand, and it is not an 8.0.

The ceiling is still the missing approved content: there is no licensed workshop photograph, the wordmark is still provisional, and the service lists are illustrative until the workshop approves them. Those limits were kept on purpose. Inventing reviews, guarantees or a photograph of “the” workshop would have raised the apparent score and misled a client.

Client demonstration: **ready**. The session flash and the broken confirmation layout no longer block a signed-in walkthrough. Say out loud that the inclusions and the car drawing are demonstration material.

## 2. Original audit scores

Weights are unchanged: visual 15%, usability 15%, mobile-first 15%, booking or task completion 15%, information architecture 10%, consistency 10%, accessibility 5%, brand and trust 5%, desktop 5%, interaction 5%. Overall is the unweighted mean of the two application scores, rounded to one decimal.

| Surface | Original |
| --- | ---: |
| Overall UX/UI | 6.7 |
| Customer application | 6.9 |
| Administrator application | 6.5 |
| Customer mobile | 6.7 |
| Customer desktop | 6.9 |
| Administrator mobile | 5.8 |
| Administrator desktop | 6.6 |

## 3. Implemented improvements

Session state. Customer bookings and account, and the admin sign-in gate, now distinguish loading, signed-in and signed-out. A stored token that no longer resolves shows that the session ended. Skeletons replace the signed-out empty state while the session is in flight.

Confirmation. One visible headline, “You are booked in”. The reference is the next line, not a second title. The workshop address is stacked, and the postcode stays on one line.

Catalogue. Category chips wrap instead of being clipped in a horizontal scroller. Each service shows duration and that the price includes VAT. Detail pages add illustrative inclusions and exclusions, the VAT amount inside the price, and a comparison of interim, full and major services. The comparison is also on the catalogue. The copy lives only in the customer application and is not used for price or availability.

Homepage. The hero states one Manchester workshop, fixed VAT-inclusive prices, and the next action. The car drawing is captioned as a demonstration illustration, not a photograph of the workshop.

Booking. The existing four steps remain. The sticky summary keeps the total and the workshop time. The review step can edit services, vehicle and time. The phone field asks for a UK number and the validation schema requires a UK shape.

Workshop diary. Desktop is a shared time grid for the week. Appointments use their stored start and end. Overlapping visits sit side by side. The screen says those columns are not bays or mechanics. Today is marked. Mobile is an agenda for the selected day, with a day strip that lets the next day peek in, plus a written swipe cue. Cards show time, duration, customer, registration, service, booking status and payment status, and the slot shows how many vehicles are in against capacity.

Admin navigation and lists. Diary and Workshop are in the phone bar. More no longer duplicates Workshop. Today groups jobs that share a start time and shows capacity. Booking cards and the desktop work column show the service and duration. Closed workshop days hide empty time fields. A same-day closure is one British date.

Design system and accessibility touches. Headings use a tighter line height and balanced wrapping. Placeholder text is darker. The booking step heading takes focus when the step changes. Status chips keep a text label as well as a coloured dot. The phone tab bars use columns that can shrink, and the customer header can wrap, so 200% text on the homepage no longer widens the page. Opening hours stack in one column on a narrow screen.

Imagery. No third-party photograph was added. The drawing in `apps/customer-web/src/components/car-mark.tsx` is original demonstration art created for this proof of concept. There is no external licence to clear and nothing is hotlinked.

## 4. Findings resolved

| ID | What changed | Evidence |
| --- | --- | --- |
| UX-C01 | Bookings and account wait on a skeleton. A direct visit to `/bookings` while signed in showed the heading and a collapsed “Find a booking”, then the visit list. It did not show the signed-out empty state. | `customer-bookings-375-signed-in.png` |
| UX-C02 | Confirmation header is “Your visit”. The page headline is “You are booked in”. | `customer-confirmation-375-paid.png` |
| UX-C03 | Address lines break on the street and the city. “Manchester M32 0RL” stays together. | Same confirmation screenshot, and the review step |
| UX-C04, catalogue | Categories wrap onto a second row. At 375px and on the booking step the page `scrollWidth` equalled the viewport. | `customer-services-375-catalogue.png`, `customer-book-375-services.png` |
| UX-C05, as demo copy | Inclusions, exclusions, duration, VAT and a three-service comparison are on the service. They are labelled illustrative and not a quote. | `customer-service-375-interim.png`, `customer-service-375-comparison.png` |
| UX-C09 | An unusable token is cleared and the UI can say the session ended. | Session client change. Not re-photographed as an expired-token case in this pass. |
| UX-C10 | Phone validation requires a UK mobile or geographic shape, and the field shows an example. Checkout accepted `07700 900123`. | Payment flow for `BRS-93R37T` |
| UX-A01, UX-A07 | The diary is a time grid with customer, registration, service, status and payment. Overlaps share the time. | `admin-diary-1440-week.png` |
| UX-A02 | Booking cards show the service and duration, and the desktop table has a work column. | `admin-bookings-390-list.png` |
| UX-A03 | Today and the agenda show “2 of 2” for the 10:00 pair. | `admin-dashboard-390-today.png`, `admin-diary-390-agenda.png` |
| UX-A05 | Workshop is in the phone bar. More is Customers and Services. | Mobile diary and dashboard screenshots show the bar destinations Diary and the compact header |

## 5. Findings partially resolved

| ID | Remaining limit |
| --- | --- |
| UX-C04, dates | Booking dates and the admin day strip still scroll sideways. The next day peeks in, and the diary explains that. A native scrollbar is still visible under the booking dates, and “Thu 10 Dec” is clipped in the phone diary strip. |
| UX-C05, as a commitment | The lists are useful for a demonstration. They are not an approved job card. The workshop still has to write the real inclusions. |
| UX-C07 | The hero is more direct, and the drawing is honest about what it is. It is still a flat illustration and a provisional wordmark. |
| UX-C08 | Desktop says “Book a service”. The phone header still says “Book” so the control fits. |
| UX-A04 | Closure dates are formatted as British dates in the workshop screen, and a same-day range is one date. That screen was not re-photographed in this pass. The form is still long. |
| UX-A06 | Today’s statistics are one compact strip, and the diary is dense. The desktop dashboard is still a single column of cards, so a wide window has unused space beside the list. |

## 6. Findings deferred

| ID | Why it stays open |
| --- | --- |
| UX-C06 | Vehicle-specific prices and registration lookup are out of scope. The catalogue says the price does not change with the car. |
| Reviews, ratings, certifications, guarantees, years of experience, a photograph presented as the BRS workshop | Not invented. They would be false claims in a client demonstration. |
| Named bays, mechanic assignment, inventory, towing, recovery, cancellation, refunds | Out of scope. Diary lanes are visual only. |
| Production API, database, Stripe, external authentication | Reserved for later milestones. |

## 7. Before and after screenshots

Baseline files stay in `docs/ux-audit/screenshots/`. Refinement files:

| Screen | Refinement file | Compared with |
| --- | --- | --- |
| Customer homepage, phone | `refinement/customer-home-375-hero.png` | `customer-home-375-hero.png` |
| Customer homepage, desk | `refinement/customer-home-1440-hero.png` | `customer-home-1440-hero.png` |
| Catalogue | `refinement/customer-services-375-catalogue.png` | `customer-services-375-catalogue.png` |
| Service detail | `refinement/customer-service-375-interim.png` | No baseline detail shot |
| Service comparison | `refinement/customer-service-375-comparison.png` | No baseline |
| Service selection | `refinement/customer-book-375-services.png` | `customer-book-375-services.png` |
| Appointment time | `refinement/customer-book-375-time.png` | No baseline time shot |
| Checkout review | `refinement/customer-book-375-review.png` | No baseline review shot |
| Confirmation | `refinement/customer-confirmation-375-paid.png` | `customer-confirmation-375-paid.png` |
| My bookings | `refinement/customer-bookings-375-signed-in.png` | `customer-bookings-375-signed-in.png` |
| Admin today, phone | `refinement/admin-dashboard-390-today.png` | `admin-dashboard-390-today.png` |
| Admin today, desk | `refinement/admin-dashboard-1440-today.png` | No baseline desk dashboard |
| Diary, desk | `refinement/admin-diary-1440-week.png` | `admin-calendar-1440-week.png` |
| Diary, phone | `refinement/admin-diary-390-agenda.png` | `admin-calendar-390-week.png` |
| Booking list, phone | `refinement/admin-bookings-390-list.png` | `admin-bookings-390-list.png` |
| Manual booking | `refinement/admin-booking-new-1440.png` | No baseline |

Some desk captures from the browser tool are cropped on the right even when `documentElement.scrollWidth` equals `clientWidth`. Those crops are a capture limit, not page overflow. Measured widths with no page overflow: customer bookings at 320, checkout at 375, 430, 768 and 1024, homepage at 375 and 1440, admin new booking at 320, admin diary and bookings at 390, admin diary at 1440. Customer 390 was not measured as its own step. It sits between the clean 375 and 430 checkout measurements.

## 8. Updated screen-level ratings

The screen overall is the mean of visual, usability, mobile, desktop, accessibility and interaction, rounded to one decimal. Accessibility stays capped because a screen reader was not used and keyboard coverage was not a full walk.

### Customer

| Screen | Was | Visual | Use | Mobile | Desktop | A11y | Interaction | Now |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 7.0 | 7.4 | 7.6 | 7.4 | 7.3 | 6.8 | 7.2 | 7.3 |
| Services | 6.8 | 7.3 | 7.5 | 7.4 | 7.2 | 6.8 | 7.2 | 7.2 |
| Service detail | 6.7 | 7.3 | 7.6 | 7.4 | 7.2 | 6.8 | 7.0 | 7.2 |
| Book, services | 6.8 | 7.2 | 7.5 | 7.4 | 7.0 | 6.8 | 7.2 | 7.2 |
| Book, time | 6.7 | 7.1 | 7.5 | 7.2 | 6.8 | 6.6 | 7.0 | 7.0 |
| Book, review | 7.0 | 7.3 | 7.6 | 7.4 | 7.2 | 6.8 | 7.2 | 7.3 |
| Payment | 6.7 | 6.6 | 7.3 | 6.8 | 6.6 | 6.8 | 7.2 | 6.9 |
| Confirmation | 6.9 | 7.5 | 7.7 | 7.5 | 7.2 | 6.8 | 7.3 | 7.3 |
| My bookings | 6.5 | 7.3 | 7.6 | 7.4 | 7.2 | 6.8 | 7.4 | 7.3 |
| Account, signed in | 6.5 | 7.0 | 7.3 | 7.0 | 6.6 | 6.8 | 7.0 | 7.0 |

Account was checked for the loading state earlier in the sprint and was not re-photographed at the end. Vehicle selection was used in the booking and was not separately re-scored; it stays close to its previous 6.7. Payment was completed in the browser and was not restyled, so its score only moves with the successful decline-and-retry behaviour.

### Administrator

| Screen | Was | Visual | Use | Mobile | Desktop | A11y | Interaction | Now |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Today | 6.6 | 7.0 | 7.4 | 7.2 | 6.8 | 6.6 | 7.0 | 7.0 |
| Bookings | 6.7 | 7.1 | 7.4 | 7.3 | 7.0 | 6.6 | 7.0 | 7.1 |
| New booking | 6.3 | 6.6 | 6.8 | 6.4 | 6.6 | 6.4 | 6.4 | 6.5 |
| Diary | 6.0 | 7.4 | 7.6 | 7.3 | 7.4 | 6.7 | 7.2 | 7.3 |
| More | 6.1 | 6.4 | 6.8 | 6.6 | 6.0 | 6.4 | 6.4 | 6.4 |
| Workshop | 6.2 | 6.4 | 6.6 | 6.0 | 6.4 | 6.4 | 6.4 | 6.4 |

Sign-in, services, customers and booking detail were not redesigned in this pass and stay at their audit scores. Workshop’s date formatting is in the code. The long settings form is still the reason that screen does not move further.

## 9. Updated weighted scores

| Category | Weight | Customer was | Customer now | Admin was | Admin now |
| --- | ---: | ---: | ---: | ---: | ---: |
| Visual design and aesthetics | 15% | 6.8 | 7.2 | 6.4 | 7.2 |
| Usability and ease of navigation | 15% | 7.0 | 7.6 | 6.8 | 7.5 |
| Mobile-first experience | 15% | 6.7 | 7.4 | 5.8 | 7.2 |
| Booking or task completion | 15% | 7.2 | 7.6 | 6.6 | 7.4 |
| Information architecture | 10% | 7.4 | 7.6 | 6.4 | 7.2 |
| Design consistency | 10% | 7.6 | 7.7 | 7.4 | 7.6 |
| Accessibility | 5% | 6.4 | 6.8 | 6.3 | 6.7 |
| Brand identity and trust | 5% | 6.0 | 6.5 | 6.2 | 6.3 |
| Responsive desktop experience | 5% | 6.9 | 7.2 | 6.6 | 7.3 |
| Interaction quality | 5% | 6.5 | 7.2 | 6.4 | 7.1 |
| **Weighted application score** | | **6.9** | **7.4** | **6.5** | **7.2** |

Customer weighted total before rounding is 7.385. Administrator weighted total before rounding is 7.245. Overall mean is 7.3.

| Surface | Was | Now | Why it moved | What still holds it down |
| --- | ---: | ---: | --- | --- |
| Overall | 6.7 | 7.3 | Both applications are easier to scan, and the two worst defects (session flash, diary-as-a-list) are gone. | Brand content and a full accessibility audit are still open. 8.0 would overstate a prototype illustration and unapproved job lists. |
| Customer | 6.9 | 7.4 | Receipt, catalogue, session states, and a homepage that says the price promise in the first screen. | Drawing instead of photography. Inclusions are labelled demo copy. |
| Administrator | 6.5 | 7.2 | Time grid, phone agenda, job identity on cards, capacity on the shared times. | Dashboard is still a list. Manual booking and workshop settings are long forms. Diary names truncate in a seven-day grid. |
| Customer mobile | 6.7 | 7.4 | Wrapped categories, readable confirmation at phone width, sticky total, no session flash. | Date strip still shows a scrollbar. |
| Customer desktop | 6.9 | 7.2 | Hero and actions use a wide panel. The booking stays a focused column, which suits the task. | The page is not a marketing-site layout, and that is acceptable for this product. |
| Administrator mobile | 5.8 | 7.2 | Agenda, capacity, and Diary plus Workshop in the bar. Cards show the job. | The day label still clips, and settings are not a bottom sheet. |
| Administrator desktop | 6.6 | 7.3 | The week shows duration, who, which car, which work, and payment. Today is marked. Two 10:00 jobs sit side by side. | Names truncate. The today page does not use a second column. |

Competitor comparison stays where the original audit left it. No competitor checkout was completed, and Garage Hive and Shopmonkey were not logged into. This sprint does not claim parity with those products.

## 10. Functional regression results

Browser, 8 December 2026, shared demo at `http://localhost:4000`.

| Check | Result |
| --- | --- |
| Signed-in booking history on direct load | Passed. Upcoming visits appeared, including the new `BRS-93R37T` and the existing `BRS-R7VX7B`. No signed-out empty state. |
| Demo admin sign-in | Passed. The diary opened for the administrator sample. |
| Service selection and fixed price | Passed. Interim service £159.00, 1 hour, VAT included. |
| Appointment availability | Passed. Thursday 10 December offered times. Sunday and Christmas Day stayed closed. |
| Vehicle selection | Passed. Saved `BD21XKP` was selected. |
| UK phone on checkout | Passed with `07700 900123`. |
| Declined demonstration payment | Passed. The page said the payment was declined and the appointment was still held. |
| Payment retry | Passed. A following success confirmed `BRS-93R37T`. |
| Confirmation | Passed. Confirmed, £159.00 paid, address intact. |
| Customer to admin sync | Passed. Admin bookings at 390px included `BRS-93R37T`. |
| Guest checkout | Not clicked again in the browser. Covered by `client.test.ts`: “confirms a guest booking only after the simulated provider event”. |
| Historical price snapshot | Not edited in the browser this pass. Covered by `client.test.ts`: “keeps the booked price after the catalogue changes”. |
| Manual administrator booking and offline payment | The new-booking form opened and listed customers, services and prices. A booking was not submitted, and an offline payment was not recorded in the browser. Both are covered by `client.test.ts`: “lets an administrator book manually and record an offline payment without a provider”. |
| Catalogue price, capacity, hours, demo reset, logout, refresh persistence | Not re-clicked as UI journeys in this pass. Refresh persistence is the existing browser store. Logout and reset were not exercised again. |

Unit tests after the sprint: `pnpm test` — 2 files, 7 tests passed (Vitest 5.1.2, `packages/api-client`).

There is no Playwright suite in the repository. No end-to-end project was added.

## 11. Accessibility findings

Not a WCAG 2.2 conformance claim.

What was checked:

- The booking step heading is focused when the step changes, so the new step is announced to keyboard users who follow focus.
- Visible focus styling remains the shared brand outline.
- Service categories are a named group. Diary days use pressed state.
- Status uses a word, not colour alone.
- Placeholder contrast was darkened.
- Reduced motion is already respected in the shared theme.
- Homepage at 375px with the root font set to 32px (double the 16px default): after the header was allowed to wrap, the tab bar was stopped from stretching the page, and opening hours were stacked, `scrollWidth` equalled 375. The same doubled type at 1440px also fitted.
- Before that fix, doubled type widened the homepage to 492px because the header actions and the two-column hours row could not shrink.

What was not done:

- No axe run. Axe is not a project dependency and was not added.
- No screen reader pass.
- No full keyboard walk of dialogs, the diary grid, or admin forms.
- Doubled type was not repeated on every route. Confirmation, diary and workshop settings at 200% remain unchecked.
- Touch targets on primary buttons are at least 44px. The diary’s small appointment blocks on a desk are links, and their hit area is the block itself, which can be short for a 30-minute job.

## 12. Remaining design gaps

- The car is still a drawing. A client will see that, because the caption says so.
- Service inclusions need workshop approval before they can be spoken as the job.
- The week grid truncates names. The accessible name on the appointment is the full text. Visually, a receptionist still sees “James …” until they focus or open the job.
- The booking date strip still has a visible scrollbar.
- The desktop today page does not become a two-column operations board.
- Manual booking and workshop settings are still long forms on a phone.
- Payment is an honest demonstration. It is not a card checkout, and it should not be presented as one.

## 13. Client demo readiness

**Ready to demonstrate.**

Suggested path: homepage, services, interim service including the labelled comparison, book that service, pick a time, decline the demonstration payment, retry with success, show the receipt, then show the same reference in the admin diary and on Today.

Say these sentences during the demo:

- Prices are workshop prices and include VAT. They do not change with the car.
- The inclusion lists are examples for the demonstration. The workshop has to approve the real lists.
- The picture is a drawing for the demonstration, not a photograph of the workshop.
- The payment buttons simulate a result. Nothing is charged.
- Side-by-side diary blocks are overlapping visits, not named bays or mechanics.

## 14. Business content requiring approval

- The real inclusions and exclusions for every service, especially interim, full and major.
- Whether “workshop price, the car does not change the price” is the line the business wants to keep.
- The wordmark, the green, and any future photograph of the actual workshop.
- Opening hours, capacity, and the public address and phone number, which are still the provisional Manchester defaults.
- The UK phone rule. A number that is not a UK mobile or geographic number can no longer be saved.

## 15. Known POC limitations

- Data lives in the browser on one origin. Customer and admin share it only on that origin. A session is per tab.
- Password checks are the demonstration digest, not a memory-hard hash.
- Payment provider id is `demo`.
- Availability, VAT and prices are calculated in the mock service, which is what this proof of concept is allowed to do.
- One workshop is seeded. The model can hold more later.
- No Fastify, PostgreSQL, Prisma, Stripe, registration lookup, or new operational modules were added.

## Technical validation

Commands run on the tree after the sprint edits:

| Command | Result |
| --- | --- |
| `pnpm typecheck` | Passed. Shared types, UI, validation, API client, customer and admin. |
| `pnpm lint` (`eslint .`) | Passed. |
| `pnpm exec prettier --write` on the edited UI files | Passed. The last layout files were already formatted. |
| `pnpm test` | Passed. 7 tests, 2 files. |
| `pnpm build` | Passed after the final reflow edits. Vite 8.4.1. Customer JS 461.65 kB (gzip 137.46 kB). Admin JS 451.88 kB (gzip 134.18 kB). |

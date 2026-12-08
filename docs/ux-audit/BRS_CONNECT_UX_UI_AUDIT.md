# BRS Connect UX/UI audit

Observation date: 8 December 2026.

Auditor role: product design and UX evaluation. This document records what the running proof of concept actually shows, what public competitor pages say, and what should change before the experience is treated as commercially competitive. It does not implement those changes.

## 1. Executive summary

BRS Connect is a coherent, bookable proof of concept. A customer can see a VAT-inclusive price, choose work, pick a time the workshop still has, and reach a confirmation that states the reference, vehicle, workshop and total. An administrator can see the day, search bookings, and open hours, capacity and closures. The visual system is consistent: one typeface, one green, status in words as well as colour.

It is not yet a commercially competitive automotive product. The customer application is a well-designed responsive site with a few app-like patterns, not a native-quality booking product. Service pages explain the work in one sentence, while Kwik Fit, Halfords and ClickMechanic publish checklists and start from the vehicle. The administrator calendar is a list of registrations in day columns, not a workshop diary. Signed-in customer pages first paint the signed-out empty state.

Overall score, equal weight of the two applications: **6.7 / 10**. Customer application **6.9 / 10**. Administrator application **6.5 / 10**. Interpretation: acceptable, with noticeable gaps, at the top of that band for the customer app and in the middle of it for admin. A client can be shown the product. The session-loading flash should be fixed before a signed-in demonstration.

No issue found in this audit prevents a customer from booking or an administrator from seeing the day. There is no critical task failure.

## 2. Evaluation methodology

The demo was already running at `http://localhost:4000` (`pnpm dev`, shared origin). Customer routes were opened in a browser at 375px and 1440px. Administrator routes were opened at 390px and 1440px. Screens were read from the accessibility tree and from page text, then captured. Layout measurements used the rendered document: `clientWidth`, `scrollWidth`, control bounding boxes, and computed colours.

Contrast for specific pairs was calculated from the rendered colours using the WCAG relative-luminance formula. That is a manual check of those pairs, not an accessibility audit.

Routes that were not opened in this pass were inventoried from the router and page source. Their scores are marked as source-reviewed and are more conservative.

Competitor findings come from public pages fetched on 8 December 2026. Those booking flows were not completed. Workshop-management products were not signed in to. Their administration interfaces are indirect evidence from marketing pages.

Lighthouse was not run. No conversion rate was measured. Tap counts in the journey section are reconstructed from the implemented steps, not from a timed usability test.

Screen overall score = arithmetic mean of visual design, usability, mobile UX, desktop UX, accessibility and interaction quality, reported to one decimal.

Application score = the weighted model in section 4. Overall BRS Connect score = the unweighted mean of the customer and administrator application scores. The two audiences are scored separately because a mean of unrelated screens would hide which product is weaker.

## 3. Evidence coverage and limitations

| Evidence | Status |
| --- | --- |
| Customer home, services, booking step 1, bookings, account, confirmation | Directly observed, 8 December 2026 |
| Admin sign-in, today, bookings, calendar, workshop | Directly observed, 8 December 2026 |
| Service detail, booking steps 2–4, payment page, admin booking detail, new booking, services, customers, customer detail, More | Source-reviewed. Not screenshot in this pass |
| Widths 375, 390, 1440 | Measured in this audit |
| Widths 320, 768, 1024 on the homepage | Measured on this build on 7 December 2026. Not repeated today |
| Keyboard order, screen reader, reduced motion, text scaling | Not verified |
| Lighthouse or other performance lab | Not run |
| Competitor checkout and signed-in accounts | Not personally used |
| Garage Hive and Shopmonkey application UI | Not accessed. Marketing pages only |
| Uber, Airbnb, Stripe Dashboard, Shopify Admin, Linear | Not opened. Used only as published pattern references |

Screenshot limitation. Captures of 1440px layouts are cropped on the right by the screenshot tool. Measured `scrollWidth` equalled `clientWidth` at 1440 on the homepage, the admin calendar and the admin sign-in page. The sign-in form box ran from x=529 to x=911 inside a 1440px viewport. Cropped images are not evidence of overflow.

The customer session used for the bookings and account screenshots expired at 04:46 UTC on 8 December 2026 (12-hour demo session). Those screenshots were taken while it was still valid. Later checks correctly showed the signed-out state. A token was still stored after expiry.

Demo data includes a stored mobile number `4567890987654` on the sample customer. That is data in this browser, not a layout defect. The form accepts it, which is a validation gap.

## 4. Overall UX/UI scorecard

Weights requested for this audit, applied in full. No category was unavailable for BRS Connect, so weights were not normalised.

| Category | Weight | Customer | Admin |
| --- | ---: | ---: | ---: |
| Visual design and aesthetics | 15% | 6.8 | 6.4 |
| Usability and ease of navigation | 15% | 7.0 | 6.8 |
| Mobile-first experience | 15% | 6.7 | 5.8 |
| Booking or task completion | 15% | 7.2 | 6.6 |
| Information architecture | 10% | 7.4 | 6.4 |
| Design consistency | 10% | 7.6 | 7.4 |
| Accessibility | 5% | 6.4 | 6.3 |
| Brand identity and trust | 5% | 6.0 | 6.2 |
| Responsive desktop experience | 5% | 6.9 | 6.6 |
| Interaction quality | 5% | 6.5 | 6.4 |
| **Weighted application score** | | **6.9** | **6.5** |

| Surface | Score | Band |
| --- | ---: | --- |
| Overall BRS Connect | 6.7 | Acceptable, noticeable gaps |
| Customer application | 6.9 | Acceptable, top of the band |
| Administrator application | 6.5 | Acceptable |
| Customer mobile | 6.7 | Acceptable |
| Customer desktop | 6.9 | Acceptable |
| Administrator mobile | 5.8 | Average, significant refinement |
| Administrator desktop | 6.6 | Acceptable |

Customer justification. The booking path is understandable, prices are on the cards, and the confirmation reads like a receipt. The first impression is a green hero and a flat illustration, with a footer that says the wordmark is provisional. Category chips clip. Signed-in pages flash the signed-out state. Inclusion copy is too thin for the category.

Administrator justification. Today, search and status filters work. The desktop sidebar exposes customers and workshop. The calendar and the mobile day strip do not give a receptionist enough on one glance: time and registration, then a large empty column. Workshop settings are a long form reached through More on a phone.

These scores are not reduced because Stripe, email or a server are absent. The payment screen says it is a demonstration. That honesty is appropriate for this POC and is not scored as a broken checkout.

## 5. Customer application assessment

The customer application is trying to be a consumer booking product, and on the main path it succeeds more often than it fails. Home leads with the price promise. Services are cards with a price, a duration and a Book action. The booking flow leaves the tab bar, shows step progress, and keeps a sticky summary. Confirmation leads with the reference.

It still reads as a carefully made prototype. There is no photography of the workshop, no registration-led price, and no checklist a driver can compare with a national chain. The account page is a settings form. My bookings is a clean card list, then undermined by the loading flash.

### First impression

At 375px the homepage hero is “Book your car in. Know the price first.” with a white primary button and an outline secondary button. The header is a wordmark, a compact Book control and Demo. A bottom navigation covers Home, Services, Bookings and Account. At 1440px the same hero is an inset green panel, not an edge-to-edge campaign, and the category row becomes a grid. The headline at 1440px computed as 48px, weight 600, line-height 48px. That line-height is tight for a two-line headline.

The footer states that the wordmark is provisional. That is the right disclosure. It also tells the customer the brand is unfinished.

### Confidence and pricing

Every observed service card shows a VAT-inclusive price: Interim £159.00, Full £249.00. The catalogue intro says prices are fixed for the Manchester workshop and include VAT. The confirmation for BRS-R7VX7B shows Interim service £159.00 and Total paid £159.00, with “Paid. Price includes VAT.” An older expired booking for the same account shows £149.00, so a later catalogue price did not rewrite history. That is the correct product behaviour and it is visible.

“What’s included” opens the existing one-sentence description. Kwik Fit’s public servicing page lists included and excluded checks and publishes from-prices (interim from £186.95, full from £246.95, observed 8 December 2026). BRS is clearer that the figure is the figure. It is weaker on what the work contains.

### Discovery

Search, category chips and cards are present. The chip row scrolls inside the page. At 375px the Electrics chip is cut at the viewport edge and there is no fade or “more” cue. The page itself does not scroll sideways. Chips are a horizontal scroller that looks like clipping.

### Guest checkout and account

Booking step 1 does not ask for an account. Account, signed out, offers sign-in, registration and a sample customer, and says a guest can still book. My bookings explains that a guest can look up a reference and email. That split matches the product rule that registration is optional.

A returning customer’s name, email and saved vehicles are filled from the session in the booking source. The signed-in account screen showed James Whitfield, the email, the stored mobile number and BD21XKP.

## 6. Administrator application assessment

Judge this app as a workshop desk, not as a consumer brand.

What works. Today shows the date, a count of appointments, payments waiting, money taken this week, and the day’s jobs. On 8 December 2026 the dashboard showed Tuesday 8 Dec, 2 appointments, £636.00 taken this week, and the two 10:00 jobs (Owen Clarke, wheel alignment; Helen Guest, interim service). Bookings has search across reference, name and registration, and a status filter. The desktop sidebar lists Today, Bookings, Calendar, Services, Customers and Workshop. Sign-in is a short form with a sample-administrator fill.

What does not work for a desk. The mobile dashboard is four large stacked cards before the jobs. The calendar at 1440px is seven day columns of pale chips reading `09:00` and a registration. Empty days are tall blank cards. A receptionist cannot see the service, the customer name or the duration without leaving the week. On a phone the week is a horizontal day strip; Friday is cut off in the same way as the customer chips. Two jobs at 10:00 are separate cards with no shared-capacity cue. Capacity is 2, so the data is valid. The interface does not explain the overlap.

Workshop settings contain the right fields: name, phone, address, vehicles at once, interval, unpaid hold, seven days of hours, and closures. The closure line in the page text was `2026-12-25 to 2026-12-25 · Christmas Day`. An administrator should see “Christmas Day, 25 December 2026”. On a phone this page sits behind More.

Information density is the main admin gap. The visual design is calm and consistent. A workshop day needs more facts per square inch than a consumer card.

## 7. Mobile-first assessment

Classification of the screens that were opened on a phone:

| Screen | Width | Classification |
| --- | ---: | --- |
| Customer home | 375 | Well-designed responsive site, with an app-like bottom bar |
| Customer services | 375 | Well-designed responsive site |
| Customer booking, services step | 375 | Closest to an app: progress, back, sticky action |
| Customer bookings | 375 | Well-designed responsive site |
| Customer account | 375 | Responsive settings form |
| Customer confirmation | 375 | Responsive receipt, with a wrapping postcode |
| Admin today | 390 | Responsive dashboard, sparse |
| Admin calendar | 390 | Responsive day picker, not a diary |
| Admin bookings | 390 | Responsive card list |
| Admin workshop | 390 | Long mobile form |
| Admin sign-in | observed at 1440; source is a single column | Responsive form |

None of the phone screens felt like a desktop application squeezed into a phone. None felt like a native application either. Native-quality, on this brief, would mean stable loading, a scroll cue on overflow rows, an address that does not break the postcode, and motion or sheet behaviour where a sheet is the natural control. The booking frame is the strongest mobile pattern: back, a four-part progress bar, a title, and a Continue bar whose button measured 44px tall and sat fully inside an 812px viewport (bottom at 800px).

Touch targets measured on the booking step: Add buttons 60×44, Continue 88×44. The customer bottom navigation was 64px tall on the earlier homepage measurement. Those meet a 44px target on the controls that were measured. The header Book control is a short label; its height met 44px in the 7 December measurement, its width was about 56px.

The confirmation address wraps the postcode as “M32” at the end of the line and “0RL” on the next line. That is a real phone defect. The sticky summary covers the next card at the fold, which is normal, and the last content has bottom padding in the frame so it can scroll clear.

Safe-area padding is in the shell source (`env(safe-area-inset-bottom)`). It was not tested on a device with a home indicator.

## 8. Desktop assessment

Customer desktop is the same page with a wider grid. At 1440px the hero is inset, the headline is 48px, and category tiles sit in a row. The booking source uses a two-column layout from the large breakpoint, with the summary in a sticky aside. That is an intentional desktop layout. It was not screenshot at the vehicle or checkout step in this pass. The homepage does not become a richer catalogue on a large screen: the same cards, more of them across.

Administrator desktop is the better of the two admin layouts. The sidebar is always visible, so Customers and Workshop are not buried. The week fits in the page width (`scrollWidth` 1440). The columns are still lists, and most of each column is empty. A desktop receptionist would be faster with a time grid, customer name and service on the chip, and a table for the booking list. The sign-in form is a 382px column centred on a 1440px page. That is appropriate for a sign-in. It is a lot of unused space, and it is not a defect.

A good phone layout did not automatically produce a good desk layout. The admin phone is acceptable for looking up a job. The admin desk is where the empty calendar hurts most, because that is where a diary is supposed to earn its width.

## 9. Screen-by-screen ratings

Overall for a screen is the mean of visual, usability, mobile, desktop, accessibility and interaction. Accessibility scores on untested screens assume the shared label and focus styles, and they are capped because keyboard and screen-reader behaviour were not walked. “Source” in the evidence column means the route and structure were read from the application and the visual system was seen on sibling screens.

### Customer

| Screen | Route | Visual | Use | Mobile | Desktop | A11y | Interaction | Overall | Priority |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Home | `/` | 7.2 | 7.4 | 7.0 | 7.0 | 6.8 | 6.8 | 7.0 | Polish |
| Services | `/services` | 7.0 | 7.2 | 6.6 | 6.8 | 6.6 | 6.8 | 6.8 | High |
| Service detail | `/services/:slug` | 6.8 | 7.0 | 6.6 | 7.0 | 6.5 | 6.5 | 6.7 | High |
| Book, services | `/book` | 7.0 | 7.3 | 6.7 | 6.8 | 6.6 | 6.6 | 6.8 | Polish |
| Book, vehicle | `/book` | 6.8 | 7.2 | 6.8 | 6.6 | 6.5 | 6.5 | 6.7 | Polish |
| Book, time | `/book` | 6.8 | 7.4 | 6.6 | 6.6 | 6.4 | 6.4 | 6.7 | High |
| Book, review | `/book` | 7.0 | 7.6 | 6.8 | 7.2 | 6.6 | 6.6 | 7.0 | Polish |
| Payment | `/book/pay/:reference` | 6.4 | 7.0 | 6.6 | 6.4 | 6.8 | 6.8 | 6.7 | Polish |
| Confirmation | `/book/confirmation/:reference` | 7.2 | 7.4 | 6.4 | 6.8 | 6.6 | 7.0 | 6.9 | Polish |
| My bookings | `/bookings` | 7.0 | 6.4 | 6.8 | 6.6 | 6.2 | 5.8 | 6.5 | P0 |
| Account, signed out | `/account` | 6.6 | 7.0 | 6.6 | 6.4 | 6.6 | 6.4 | 6.6 | Polish |
| Account, signed in | `/account` | 6.6 | 6.8 | 6.4 | 6.2 | 6.6 | 6.2 | 6.5 | High |

### Administrator

| Screen | Route | Visual | Use | Mobile | Desktop | A11y | Interaction | Overall | Priority |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Sign-in | gate, not a route | 6.8 | 7.2 | 6.6 | 6.6 | 6.8 | 6.6 | 6.8 | Polish |
| Today | `/admin/` | 6.4 | 7.0 | 6.2 | 6.6 | 6.6 | 6.6 | 6.6 | High |
| Bookings | `/admin/bookings` | 6.6 | 7.0 | 6.4 | 6.8 | 6.6 | 6.6 | 6.7 | Polish |
| Booking detail | `/admin/bookings/:id` | 6.4 | 7.0 | 6.2 | 6.8 | 6.4 | 6.6 | 6.6 | Polish |
| New booking | `/admin/bookings/new` | 6.2 | 6.6 | 6.0 | 6.4 | 6.4 | 6.2 | 6.3 | High |
| Calendar | `/admin/calendar` | 6.0 | 6.2 | 5.6 | 6.0 | 6.2 | 6.2 | 6.0 | High |
| Services | `/admin/services` | 6.4 | 6.8 | 6.2 | 6.6 | 6.4 | 6.2 | 6.4 | Polish |
| Customers | `/admin/customers` | 6.2 | 6.6 | 6.0 | 6.6 | 6.4 | 6.2 | 6.3 | Polish |
| Customer detail | `/admin/customers/:id` | 6.2 | 6.6 | 6.0 | 6.6 | 6.4 | 6.2 | 6.3 | Polish |
| Workshop | `/admin/workshop` | 6.2 | 6.4 | 5.8 | 6.4 | 6.4 | 6.2 | 6.2 | High |
| More | `/admin/more` | 6.0 | 6.4 | 6.2 | 5.8 | 6.4 | 6.0 | 6.1 | Medium |

### Inventory

Customer audience is a driver. Administrator audience is workshop staff.

| Screen | Route | Objective | Primary action | Secondary | States observed or in source |
| --- | --- | --- | --- | --- | --- |
| Home | `/` | Decide to book | Book a service | Browse, categories, call | Loaded catalogue. Next-visit card renders only with a resolved session and a future confirmed booking |
| Services | `/services` | Compare work | Book on a card | Search, chips, What’s included, Details | Loaded list. Empty search state is in the browser component |
| Service detail | `/services/:slug` | Judge one service | Book | Back to category | Source: price, VAT amount, duration |
| Book | `/book` | Build a visit | Continue | Back, Add, edit on review | Step 1 observed empty. Later steps in source: saved or new vehicle, date strip, slots, contact fields |
| Payment | `/book/pay/:reference` | Finish the hold | Simulate success | Simulate decline | Source. Confirmed bookings show View confirmation instead of the two actions |
| Confirmation | `/book/confirmation/:reference` | Keep the reference | View booking | Return home | Paid confirmation observed for BRS-R7VX7B |
| My bookings | `/bookings` | See visits | View details | Find by reference | Signed-in list observed, after a signed-out flash. Signed-out steady state observed after session expiry |
| Account | `/account` | Sign in or edit details | Sign in, or Save details | Register, add vehicle, sign out | Both states observed. Signed-in state flashed the form first |
| Unavailable | `*` | Recover from a bad URL | — | — | Source only |
| Admin sign-in | gate | Enter the workshop | Sign in | Fill sample administrator | Observed, email prefilled |
| Today | `/admin/` | See the day | New booking | Open a job | Observed with two jobs |
| Bookings | `/admin/bookings` | Find a job | Open a card | New, search, status | Observed list |
| Booking detail | `/admin/bookings/:id` | Update one job | Record payment, or complete | Cancel, back | Source: offline method, exceptions, status history |
| New booking | `/admin/bookings/new` | Create a visit by hand | Save | — | Source |
| Calendar | `/admin/calendar` | See the week | Select a day | Previous, Next | Phone and desktop observed |
| Services | `/admin/services` | Change the catalogue | Edit price or duration | Enable or disable | Source |
| Customers | `/admin/customers` | Find a person | Open a customer | Search | Source |
| Customer detail | `/admin/customers/:id` | See vehicles and history | Open a booking | — | Source |
| Workshop | `/admin/workshop` | Change hours and capacity | Save | Add or remove a closure | Top of the form observed. Closures and hours read from page text |
| More | `/admin/more` | Reach buried tools on a phone | Open customers, workshop or services | Customer app, sign out | Source. Desktop already shows those links in the sidebar |

### Five strongest

1. Home. The promise, the price and the next action are in the first screen. Overall 7.0.
2. Booking review. The source lets the customer edit services, vehicle and time before payment. Overall 7.0.
3. Confirmation. Reference, schedule, vehicle, workshop, line and total are in one receipt. Overall 6.9.
4. Admin sign-in. One form, a clear job statement, a sample fill. Overall 6.8.
5. Customer services step of booking. Add, price and a sticky continue. Overall 6.8.

### Five weakest

1. Admin calendar. Overall 6.0. A week of registration chips.
2. Admin More. Overall 6.1. A phone overflow page that duplicates Services.
3. Admin workshop. Overall 6.2. The right settings, in a long form, with an ISO date.
4. My bookings. Overall 6.5. The steady list is good. The loading state is the signed-out page.
5. Signed-in account. Overall 6.5. A settings form, and the same loading flash.

### Already close to the expected pattern

Confirmation content, VAT-inclusive catalogue prices, the booking progress frame, admin search and status filter, and status badges that include a word. These need polish, not a new structure.

### Needs a substantial redesign

The administrator calendar, and the customer service explanation (cards plus What’s included). The rest of the customer shell should be refined, not replaced.

## 10. Customer journey analysis

### Returning customer, observed

James Whitfield’s session was valid at the start of the visual pass. My bookings then showed:

- Upcoming: Wed 9 Dec, 11:00, BRS-R7VX7B, Interim service, BD21XKP, £159.00, Confirmed.
- Previous: Mon 14 Dec, 16:00, BRS-S9MD59, £149.00, Expired.

The confirmation page for BRS-R7VX7B showed the reference, Confirmed, the vehicle, the Manchester address, the line price and “Total paid £159.00”. The account page showed the profile and the saved vehicle.

The first accessibility snapshot of My bookings, before the session request finished, was the signed-out empty state: “Sign in to see your visits” and the lookup form. The screenshot a moment later was the list above. Account did the same: the first snapshot was the sign-in form, and the settled page was the profile. That flash is an abandonment and a trust problem. A customer who has just paid can think they were signed out.

### Guest, reconstructed from the implemented steps

A guest is not asked to register. From the homepage the path is:

1. Book a service.
2. Add at least one service. Continue.
3. Enter a registration. Make, model and year are on the form. Continue.
4. Choose a date, then a time. Continue.
5. Enter given name, family name, email and mobile. Continue.
6. On the payment screen, choose Simulate successful payment or Simulate declined payment.
7. Land on the confirmation.

That is one marketing screen, four steps on `/book`, a payment screen and a confirmation. About eight taps plus the vehicle and contact fields. A returning customer skips retyping the vehicle when one is saved, and the contact fields are initialised from the session. The source shows Edit on the review step for services, vehicle and appointment.

A guest who closes the confirmation still has the reference. My bookings tells them to use the reference and email. That recovery path is visible.

This guest path was not clicked through to a new payment during this audit. The step-1 screen was opened. The payment actions and the confirmation layout were confirmed in source and, for confirmation, on an existing paid booking. Do not treat the tap count as a measured usability result.

### Where people stall

- The signed-out flash on My bookings and Account.
- “What’s included” does not answer a driver who wants to know whether the air filter is in the interim service. Full service copy says “where fitted”, which is honest and still vague.
- The payment screen is clearly a demonstration. For this POC that is correct. In a client demo it needs to be introduced as a simulation so nobody thinks the button charges a card.
- Competitors start with registration and postcode and then show a vehicle-specific price. BRS starts with the service and a workshop price. That is a shorter story for a single workshop and a weaker story for a driver who expects the price to know the car. It is a competitive gap, and it matches the current single-workshop catalogue. It is not a broken step.

A non-technical customer can finish the guest path without help, provided they understand that the payment buttons are a simulation. The labels say so.

### Competitor journeys, from public pages only

| Product | Published start | Then | Payment, as published |
| --- | --- | --- | --- |
| BookMyGarage | Registration and postcode | Compare garages on price, reviews, distance, availability | No upfront payment. Pay the garage. Some mobile technicians may ask for payment upfront |
| FixMyCar (whocanfixmycar.com) | Registration and location | Compare garages, then book | Not stated on the fetched homepage |
| Halfords | Registration and postcode | Vehicle-specific services, date and time, checkout | Checkout is named. Card behaviour was not opened |
| Kwik Fit | Registration | Centre-specific from-prices, then book | Not completed |
| ClickMechanic | Car and location | Fixed price, then date, time and address | Mechanic comes to the customer. Collection and delivery is also described. That model is outside BRS scope |

BRS asks for the service before the vehicle and takes payment to confirm the hold. BookMyGarage’s published model is the opposite on payment. Comparing “who has the smoother checkout” would be unfair until both checkouts are actually used. The fair comparison is the public start: competitors identify the car first and show social proof. BRS identifies the work first and shows one workshop price.

## 11. Administrator journey analysis

Observed or read from the screens that exist. Mutations such as saving a new price were not submitted in this audit, so completion is “the control is on the screen”, not “the save was timed”.

| Task | Path | Interactions | Finding |
| --- | --- | --- | --- |
| Review today’s appointments | Today, or Calendar with Tuesday selected | One screen after sign-in | The jobs are there. The calendar chip does not name the service |
| Find a booking | Bookings, search or status | One field | Search placeholder names reference, name and registration. Service name is not on the card |
| Create a manual booking | Bookings, New | One extra tap, then a form | Discoverable. The form itself was not opened |
| Find a customer | Desktop: Customers in the sidebar. Phone: More, then Customers | Two taps on a phone | Buried on mobile |
| Review vehicles | Customer detail | One more tap | Source only |
| Record an offline payment | Booking detail, method, Record payment | On the detail page | Source. Not submitted |
| Update a price | Services | Open the service | Source. Not submitted |
| Change hours | Workshop, Opening hours, Save hours | Phone: More first | The form is long. Closed, Opens and Closes are on every day |
| Change capacity | Workshop, Vehicles at once, Save capacity | Same page | The three capacity fields are separate from hours, which is the right split |

Unnecessary friction: More on the phone, ISO closure dates, calendar chips that omit the job, and booking cards that omit the service. None of these block the task. They make a busy morning slower.

Error prevention that is present in source: cancel asks for confirmation and explains that a succeeded payment stays recorded. Offline payment is a method on the booking, not a fake card payment. That matches the product rule.

## 12. Direct competitor research

All of the following were fetched as public pages on 8 December 2026. None of the booking flows were completed in a browser. No competitor screenshots were saved. Do not read marketing claims (review counts, “from” prices, guarantees) as tested product behaviour. They are what the site says.

### BookMyGarage

- URL: https://bookmygarage.com/
- Audience: UK drivers comparing MOT, service and repair deals.
- Model: marketplace. The page says you book there, the garage does the work, and you pay the garage. No booking fee. No card to book, with a stated exception for some mobile technicians.
- Journey: registration and postcode, then compare price, reviews, distance and availability, then book. An account is described as managing bookings, changing or cancelling, MOT history, reminders and up to 100 vehicles.
- Strengths: the job starts with the car; price, reviews and availability are promised on one comparison; the pay-the-garage rule is explicit.
- Weaknesses, from the marketing page alone: the comparison is a different product from a single workshop. Collection and delivery is advertised and is out of scope for BRS. The quality of the actual booking UI was not seen.
- Mobile and desktop: not personally tested. The page is a responsive marketing site with a registration field.
- Evidence: source-supported. Trustpilot line on the page: 4.8/5 from 10,486 reviews. Not independently checked.

Relevance: high for the customer decision, low as a business-model twin. BRS is one Manchester workshop that confirms a visit by payment.

### FixMyCar

- URL: https://www.whocanfixmycar.com/ (the FixMyCar brand on that domain).
- Audience: UK drivers comparing local garages, mobile mechanics and dealerships.
- Model: marketplace. The page says the service is free for drivers and that the network is over 15,000 garages. Garages are offered a subscription.
- Journey: registration and location, compare on price, proximity and reviews, book.
- Strengths: three-step story, car first.
- Weaknesses: the booking UI, prices and payment rule were not on the fetched homepage in enough detail to score. A separate car-service price average was not re-fetched in this pass and is not used.
- Evidence: source-supported homepage. Checkout not verified.

Relevance: same as BookMyGarage. Useful as a discovery pattern, not as an admin product and not as a single-workshop checkout.

### Halfords

- URL: https://www.halfords.com/car-servicing/
- Audience: UK drivers using Halfords garages, plus mobile servicing in selected areas.
- Model: national chain. Interim, full and major services. The page says registration and postcode show services and prices for that vehicle and location, then a date and time, then checkout.
- Strengths: vehicle-specific price before the date; a short three-step explanation; published difference between interim, full and major.
- Weaknesses: mobile servicing and a breakdown-cover offer are chain programmes BRS should not copy. The live price grid and the checkout were not opened.
- Evidence: source-supported marketing page.

Relevance: high for the booking sequence a UK driver already knows. The chain scale is not a fair visual comparison.

### Kwik Fit

- URL: https://www.kwik-fit.com/servicing
- Audience: UK drivers booking a Kwik Fit centre.
- Model: own centres. Registration search, then centre-specific prices. The page says prices include VAT where applicable and vary by oil, engine and centre.
- Published from-prices on that page: MOT from £52.00, interim from £186.95, full from £246.95, EV service from £230.95.
- Strengths: inclusion and exclusion tables; a plain VAT note; the price is allowed to depend on the car; next-day appointments are claimed.
- Weaknesses: the page is long and catalogue-like. The booking UI after the registration search was not opened. A 12-month parts guarantee is a claim, not a tested policy.
- Evidence: source-supported. The checklist table was in the fetched page.

Relevance: high for service explanation and price honesty. Kwik Fit is not a single independent workshop.

### ClickMechanic

- URL: https://www.clickmechanic.com/car-servicing
- Audience: UK drivers who want a mechanic at an address, or collection and delivery.
- Model: mobile mechanic and collection. The page says the mechanic comes to a chosen address. Collection and delivery is described as included when the car is drivable.
- Strengths: fixed price after car and location; date, time and place; published include and exclude lists for interim, full and major.
- Weaknesses for this comparison: coming to the customer, and collecting the car, are outside BRS scope. Those strengths must not be copied as features.
- The page states “212000+ Customer Reviews” and a 1-year parts and repairs warranty. Not independently checked. An average-price paragraph on the same page is marketing copy and is not used as a price benchmark.
- Evidence: source-supported. Booking UI not used.

Relevance: moderate, and only for fixed-price explanation and the date-time step. The service model is different.

### Garage Hive

- URL: https://garagehive.co.uk/
- Audience: UK and Irish garage owners.
- Model: workshop management system. The marketing page describes a live diary, jobsheets, inventory, online booking, vehicle health checks, estimates, customer authorisation by SMS or email, reminders, MOT history and accounting integrations.
- Strengths, as claimed: diary and bookings on one home screen; online booking tied to the schedule; authorisation that is not just a status badge.
- Weaknesses: the application was not opened. Inventory, technician workflows and accounting are outside the BRS product scope and must not be scored as missing features.
- Evidence: indirect. Marketing page and testimonials only.

Relevance: high as the kind of desk BRS admin will be compared with, once the comparison is limited to diary, booking and settings.

### Shopmonkey

- URL: https://www.shopmonkey.io/product/workflow
- Audience: auto repair shops. The contact details on the page are US.
- Model: shop workflow. The page describes drag-and-drop jobs, a calendar that respects capacity, estimates and invoices, universal search, and a mobile app. Inventory and payments are separate product pages and were not fetched.
- Strengths, as claimed: status of every job at a glance; search; scheduling that tries to prevent double booking.
- Weaknesses: not a UK MOT product on the evidence fetched. The application was not opened. A third-party article about UK features was not used.
- Evidence: indirect. One product marketing page.

Relevance: moderate, for calendar density and search. Do not treat it as a tested UK workshop system.

## 13. Competitive benchmarking matrices

Scores below are only given where a public page supports a judgment. N/A means the interface was not available to test. Inferred scores are labelled and are not used as if the product had been used.

### Customer-facing

| Criterion | BRS Connect | BookMyGarage | FixMyCar | Halfords | Kwik Fit | ClickMechanic |
| --- | --- | --- | --- | --- | --- | --- |
| Evidence | Used | Homepage fetched | Homepage fetched | Servicing page fetched | Servicing page fetched | Servicing page fetched |
| Visual quality | 6.8 observed | Marketing site looks commercial. Booking UI N/A | N/A | N/A beyond the article page | Article page is dense and traditional. Booking UI N/A | Marketing page is commercial. Booking UI N/A |
| Service discovery | Service first, then vehicle | Car and place first | Car and place first | Car and place first | Registration first | Car and place first |
| Pricing transparency | Workshop price on the card, VAT stated, snapshot on the booking | Vehicle-specific comparison claimed. Not seen | Claimed. Not seen | Vehicle-specific claimed. Not seen | From-prices and a VAT note, with the real price after the vehicle | Fixed price after the vehicle, claimed |
| Inclusion detail | One sentence | Not on the fetched homepage | Not on the fetched homepage | Interim, full and major described | Checklists | Include and exclude lists |
| Booking simplicity | Four steps plus a labelled simulation | Three published steps. UI N/A | Three published steps. UI N/A | Three published steps. UI N/A | Not completed | Three published steps. UI N/A |
| Checkout | Demonstration, honestly labelled | Pay the garage, as published | Not verified | Checkout named, not opened | Not opened | Not opened |
| Trust content | Provisional wordmark, no reviews | Reviews are part of the product story | Reviews are part of the story | Guarantee claimed | Guarantee and DVSA claim | Review count and warranty claimed |
| Mobile, personally tested | 6.7 | N/A | N/A | N/A | N/A | N/A |
| Desktop, personally tested | 6.9 | N/A | N/A | N/A | N/A | N/A |

Where BRS is stronger. One workshop, one price, VAT in the sentence, and a confirmation that matches the quote. The customer is not asked to compare garages they will never visit. The payment simulation does not pretend to be a card form.

Where BRS is comparable. A short numbered path. A date and a time. Optional account. Guest recovery by reference.

Where BRS falls behind. The car is not the first question. The work is not specified as a checklist. There is no independent proof (reviews, a guarantee the business has actually decided, photography). National sites have a finished brand.

Patterns worth adapting. Registration-led explanation where the business can support it. Include and exclude lists written by the workshop. A persistent order summary. Status in words.

Patterns to avoid. Marketplace comparison UI. Collection and delivery. Mobile-mechanic addresses. Star ratings the business does not have. Copying Kwik Fit’s long article page onto a phone.

### Workshop administration

| Criterion | BRS Connect | Garage Hive | Shopmonkey |
| --- | --- | --- | --- |
| Evidence | Used | Marketing page | Workflow marketing page |
| Dashboard | Today counts and the day’s jobs. Sparse on a phone | “Home screen” and live diary claimed. Not seen | At-a-glance workflow claimed. Not seen |
| Calendar | Day columns of time and registration | Live diary claimed. Not seen | Scheduling and capacity claimed. Not seen |
| Booking management | Search, status, detail, offline payment in source | Jobsheets and authorisation claimed | Work orders, estimates, invoices claimed |
| Density | Low | Unknown | Marketing implies denser cards. Not seen |
| Mobile admin | 5.8 observed | “Any device” claimed. Not seen | Mobile app claimed. Not seen |
| Out of BRS scope | Not scored | Inventory, accounting, technician clocking | Inventory, technician assignment |

Where BRS is stronger, on the evidence available. The scope is honest. Offline payment is a workshop method. The customer and the workshop share one booking record on this demo origin, which was visible: BRS-R7VX7B appeared in the admin list and on the customer confirmation.

Where BRS is comparable. A diary, a booking list, customers, and settings for hours and capacity exist. Search exists.

Where BRS falls behind the claimed products. The week view does not show the job. There is no drag-and-drop, no estimate approval, and no universal search across the whole workshop. The first two are future product decisions. The calendar content is a design gap now.

Do not score BRS at zero for inventory or mechanic assignment. Those are excluded by the product scope.

## 14. Industry standards assessment

Requirements, platform guidance and preferences are separated on purpose.

### Nielsen’s heuristics

| Heuristic | Assessment |
| --- | --- |
| Visibility of system status | Strong on booking progress, payment result and status badges. Weak while the session is loading, because the status shown is “signed out” |
| Match with the real world | Prices in pounds, VAT in words, workshop hours, UK address. Closure dates in ISO form do not match workshop language. “Vehicles at once” is clear |
| User control | Back, edit on review, guest lookup. Customer cancellation is out of scope and is not scored as a missing control |
| Consistency | One type system, one button style, one badge. Customer and admin are the same family, which is consistent and also makes admin feel like a quieter customer app |
| Error prevention | Booking will not continue without a service, a vehicle and a time. Cancel confirms. Phone format is loose |
| Recognition rather than recall | Prices stay on screen. The calendar asks staff to remember which registration is which job |
| Flexibility | Sample sign-in fills. No shortcuts, no saved admin filters |
| Aesthetic and minimalist design | Customer is minimal in a useful way, then too minimal on inclusions. Admin is minimal past the point of usefulness |
| Error recovery | Declined demonstration payment keeps the hold and says so, in source. Expired session does not say the session ended |
| Help | Demo menu exists. There is no contextual help on capacity or on what a service includes |

### WCAG 2.2 Level AA

This is not a conformance claim.

Measured pairs, customer theme, 8 December 2026:

| Pair | Ratio | Note |
| --- | ---: | --- |
| Ink `#17211c` on paper `#f5f6f4` | 15.24:1 | Passes normal text |
| Ink-soft `#3e4b44` on that paper | 8.44:1 | Passes normal text |
| White on brand `#1c4a38` | 10.07:1 | Passes |
| Hero subtitle, white at 80% over brand, 16px | 7.12:1 | Passes the 4.5:1 text threshold for this pair |
| Copper `#8a4b2f` on paper | 6.19:1 | Passes the pairs calculated. Copper used as a small accent was not sampled on every screen |

Focus-visible is a 2px brand outline in the shared theme. It was not tabbed in the browser. Skip to content is on customer pages. Form fields that were opened have visible labels. Status badges include a word, not colour alone. Heading order on the homepage and the confirmation is logical. The signed-in account uses the person’s name as the h1.

Not verified: full keyboard path, focus in the dialog, screen-reader names for icon-only controls, 320px text at 200% zoom, reduced motion, target size on every icon, and contrast of disabled and placeholder text. Placeholder grey on the search field was not measured and is a likely risk.

### Apple HIG, Material Design 3, mobile practice

These are platform guidance and practice, not legal requirements. BRS is a website.

What already matches common mobile practice: bottom navigation on small screens, a sticky primary action in the booking flow, 44px-tall buttons where measured, safe-area padding in source, one primary button per band.

What does not match a native-quality bar: no shared transition between steps, horizontal scrollers without an edge cue, a confirmation title repeated in the header and the page, and an account screen that is a stack of fields rather than grouped settings with summaries.

Material guidance on status and emphasis is largely met by the filled brand button and the quiet secondary button. The admin week view does not meet the density a productivity layout needs. That is a product-design miss, not a Material violation.

### E-commerce and booking practice

Show the price early, allow edits before commit, confirm with a reference, and do not use colour as the only status. BRS does these. A competitive checkout also shows what is included, the place, the time and the total on the last step before pay. The review step in source is structured that way. The payment step then correctly refuses to look like a card form.

## 15. Accessibility assessment

### Verified

- Skip link on customer shell pages.
- Named controls on the screens that were read: Book, Back, Continue, search label, booking reference, email, status filter, day buttons.
- Status text plus a coloured badge on bookings, confirmation and the admin list.
- Contrast of the pairs in section 14.
- Add and Continue at least 44px tall on the booking step.
- Homepage heading order: h1, then section h2s, then service h3s.
- Confirmation postcode wrap is a reading problem for everyone, and worse for people zooming.

### Potential, not verified

- Placeholder contrast on search fields.
- Focus order through the sticky bar and the dialog.
- Whether the category scroller is a named region.
- The session flash, which exposes the wrong state to assistive technology as well as to the eye.
- Reduced motion. No `prefers-reduced-motion` check was made.
- Text scaling to 200 percent. Not tested. The 48px headline with a 48px line-height is a risk when text is enlarged.

### Not a conformance result

Automated tools were not run. A passing contrast sample is not Level AA conformance.

## 16. Design system assessment

Shared theme in `packages/ui/src/theme.css`:

- Type: Outfit, then system sans.
- Ink `#17211c`, ink-soft `#3e4b44`, brand `#1c4a38`, brand-strong `#143628`, brand-soft `#e4f0ea`, copper `#8a4b2f`.
- Default paper `#f3f0e8` and card `#fffcf7`. The customer app overrides paper to `#f5f6f4` and card to white. Admin stays on the warmer paper. That split was visible: customer screens are cooler, admin screens are cream.
- Status colours exist for warning, danger, info and success. Success reuses the brand green. Completed uses the info blue, which was visible on the bookings list.
- Focus-visible is shared.
- Radius is a small rounded rectangle, about the same on cards, fields and buttons. Shadows are light.
- Icons are Lucide, in a soft green tile. They are consistent and generic.

Components in use: button, text field, card, dialog, status badge, empty state, query gate, alert. The customer service browser is local to the customer app, which is the right place for it.

Gaps in the system, not in a single screen:

- No documented type scale beyond Tailwind sizes. The hero jumps from 36px-class on the phone to 48px on desktop with line-height equal to size.
- No scroll-edge treatment for chip rows.
- No compact data chip for the calendar. Admin reuses the consumer card.
- Loading has a skeleton component, and the session pages do not use it. They use the empty state instead.
- Customer and admin share so much chrome that the workshop app does not feel like a tool.

## 17. Interaction quality assessment

Observed:

- Catalogue and admin lists settle into real content. There is a delay, which suits a demo of a service call.
- Buttons on the payment page disable both actions while one is busy, in source. That prevents a double submit.
- Selected day on the calendar is a filled brand chip. Unselected days are white. The selected state is obvious.
- Status badges have a dot and a word.
- The booking Continue control is present before a service is chosen. The source blocks the step with “Choose at least one service.” The disabled-versus-enabled appearance of Continue was not measured on a filled step.
- Dialogs exist for What’s included and for admin cancel. Focus trap behaviour was not tested.
- There are no page transitions. Step changes are instant. That is acceptable. Combined with the loading flash, the product feels less settled than the visuals suggest.

Not observed in this pass: toasts, skeleton screens on the customer session pages, hover on desktop, and the declined-payment alert. The decline copy is in source: the appointment stays held. No layout-shift measurement was taken. No Lighthouse score exists. Do not invent one.

The interaction that most damages perceived reliability is the session flash. The second is the expired session, which returns the customer to a signed-out page and leaves the dead token in place, with no sentence that the session ended.

## 18. Strengths

1. The price is on the service before the customer commits, and the confirmation repeats that price with VAT in words.
2. Historical bookings keep their own price. £159.00 and £149.00 were both visible for the same account.
3. The booking frame is the right mobile structure: back, progress, one task, sticky continue.
4. Guest checkout is a first-class path, and the lookup by reference is on the bookings page.
5. Status is never colour alone on the screens that were opened.
6. Admin search and the status filter are on the booking list, not hidden.
7. Workshop hours on the homepage respected Europe/London. At 10:18 India time on 8 December the Manchester clock was still before 09:00, and the page said “Opens today at 09:00”.
8. The payment screen does not ask for a card number.
9. Customer and admin share one visual language and one booking record.
10. The customer paper and the admin paper are already slightly different, which is the right instinct.

## 19. Weaknesses

1. Signed-in customer routes paint “Sign in” while the session request is in flight.
2. An expired session looks the same as never having signed in.
3. Service inclusion is a sentence. Competitors publish lists.
4. The admin calendar shows a registration, not a job.
5. Horizontal scrollers clip the next item and do not hint that they scroll.
6. The confirmation repeats “Booking confirmed” and breaks “M32 0RL” across two lines.
7. The brand is a provisional wordmark and a flat illustration. The footer admits it.
8. Admin mobile hides customers and workshop behind More, and uses consumer-sized cards for operational data.
9. The account page is a form, not a summary a customer can scan.
10. Phone numbers are not held to a UK shape. The sample profile shows a 13-digit value.

## 20. Design gap analysis

Severity is about task harm and product quality. A visual preference is not Critical. Nothing in this list is Critical.

| ID | Screen | Description | Evidence | Standard or competitor | User impact | Business impact | Severity | Direction | Effort | Confidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UX-C01 | My bookings, Account | While the session request runs, the signed-out empty state is shown, then replaced | Direct. First snapshot versus settled screenshot | Nielsen, visibility of status | Customer thinks they are signed out | Demo looks broken | High | Show a skeleton until the session result is known | Small. UI state | High |
| UX-C02 | Confirmation | “Booking confirmed” appears in the header and as the page title | Direct. `customer-confirmation-375-paid.png` | One title per view | Noisy, slightly unfinished | Minor | Low | Keep the receipt headline. Drop the duplicate frame title | Small. UI | High |
| UX-C03 | Confirmation | Postcode wraps to “M32” / “0RL” | Direct, same screenshot | Readable address | Harder to read the place | Minor trust | Medium | Keep the postcode on one line | Small. UI | High |
| UX-C04 | Services, booking, admin calendar | The next chip or day is sliced off with no scroll cue | Direct. Services and calendar screenshots | Scroll affordance | User may not know more categories or days exist | Missed services, missed days | Medium | Edge fade or a partial next item with padding that is obviously a scroller | Small. UI | High |
| UX-C05 | Services, service detail | Inclusion is one catalogue sentence | Direct on cards. Kwik Fit and ClickMechanic pages | Published checklists | Driver cannot compare the work | Price looks less justified | High | Workshop-written include and exclude lists, stored with the service | Medium. Content plus UI | High |
| UX-C06 | Home, services | Price does not depend on the vehicle | Direct. Competitor pages start with registration | Halfords, Kwik Fit, BookMyGarage | Driver who expects a car-specific price may not trust £159 | Competitive, not a broken quote | High as a competitive gap. Not a defect against the current fixed catalogue | Keep fixed prices until the business wants vehicle pricing. Say “workshop price” even more plainly | Large if lookup is added. Not required for the POC | High |
| UX-C07 | Home | Provisional wordmark and flat illustration | Direct. Footer copy | Finished commercial first screen | Feels like a prototype | Client reads it as unfinished | Medium | A small approved mark and one real workshop photograph | Medium. Brand, then UI | High |
| UX-C08 | Header and cards | “Book” in the header and “Book” on every card | Direct | Distinct actions | Two different Book actions | Low | Low | Header action can say “Book a service” where it fits, as it already does on desktop | Small. UI | High |
| UX-C09 | Account, bookings | Expired session looks like a new visitor. The token remains | Direct after 04:46 UTC | Error recovery | Confusion | Support questions in a demo | Medium | Clear the dead token and say the session ended | Small. Client state | High |
| UX-C10 | Account | Mobile field accepts a non-UK number | Direct, stored sample value | Input assistance | Bad contact data | Workshop cannot phone the customer | Medium | UK phone shape and an example | Small. Validation | High |
| UX-A01 | Calendar | Week view is time plus registration in a tall empty column | Direct. Both calendar screenshots | Garage Hive diary claim. A usable diary shows the job | Staff must open each chip | Slower morning | High | Time grid or richer chips: name, service, status | Medium. UI | High |
| UX-A02 | Bookings list | Cards omit the service | Direct | Recognition rather than recall | Search cannot be checked against the work | Slower lookup | Medium | Add the service name to the card | Small. UI | High |
| UX-A03 | Today | Two 10:00 jobs are unrelated cards | Direct | Capacity should be visible | Overlap looks like a mistake | Staff may “fix” a valid double booking | Low | Group by time and show “2 of 2” | Small. UI | High |
| UX-A04 | Workshop | Closure shown as `2026-12-25 to 2026-12-25` | Page text, 8 December | Real-world language | Harder to scan | Mis-read dates | Medium | Format dates in Britain, hide a same-day end | Small. UI | High |
| UX-A05 | Admin mobile | Customers and workshop are under More. Services is in the bar and in More | Source for More. Shell observed | Frequent tasks on the primary nav | Extra taps at the desk-on-a-phone | Medium | Medium | Put Workshop next to Services, or a “settings” destination that is not a duplicate list | Small. UI | High |
| UX-A06 | Today, calendar | Large stat cards and empty columns | Direct | Operational density | More scrolling, less scanning | Desk feels slow | Medium | Compact stats, denser week | Medium. UI | High |
| UX-A07 | Admin desktop calendar | Seven columns fit, but each holds one or two facts | Measured fit. Visual density observed | Shopify and Linear density, as a pattern only | Wasted desk width | Medium | Medium | Same as UX-A01 | Medium. UI | High |

UX-C06 is deliberately not a recommendation to build vehicle lookup inside this POC. The current product is a single workshop with its own prices. The gap is competitive positioning and copy, until the business asks for vehicle-specific prices.

## 21. Prioritised recommendations

UI-only means presentation and client state. Architectural means the mock service or the domain, which this audit is not approving for implementation.

### P0 — before a signed-in client demo

| Recommendation | Screen | Problem | Change | Benefit | Effort | Dependency | Kind |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Skeleton instead of the signed-out state | Bookings, Account, Home next-visit | UX-C01 | Wait for the session result before choosing empty versus content | The demo does not flash “Sign in” | Small | None | UI state |
| Say when a session has ended | Account, Bookings | UX-C09 | Drop an expired token and use one sentence | Expired and never-signed-in are different | Small | Session client | UI state |

A guest demo can proceed without these. A demo that signs in as James will hit UX-C01.

### P1 — high impact on quality and confidence

| Recommendation | Screen | Problem | Change | Benefit | Effort | Kind |
| --- | --- | --- | --- | --- | --- | --- |
| Include and exclude lines | Service cards and detail | UX-C05 | Use workshop-written lists. Do not invent checks | Customers can judge the work | Medium, needs the workshop’s words | Content and UI |
| Richer calendar chips | Calendar, Today | UX-A01, UX-A02 | Name, service, status, and a capacity cue | The morning is readable | Medium | UI |
| Stop the postcode splitting, and remove the duplicate confirmation title | Confirmation | UX-C02, UX-C03 | One headline, postcode on one line | The receipt looks finished | Small | UI |
| Scroll cue on chip rows | Services, calendar | UX-C04 | Fade or inset the next item | Categories and days are discoverable | Small | UI |
| Service name on admin booking cards | Bookings | UX-A02 | One extra line | Search results can be checked | Small | UI |
| UK phone example and check | Account, checkout | UX-C10 | Validate the shape already collected | The workshop can call | Small | Validation |

### P2 — to compete with established booking sites

| Recommendation | Change | Benefit | Effort | Kind |
| --- | --- | --- | --- | --- |
| Customer brand pass | Mark, one photograph, tighter type scale, customer art direction that admin does not inherit | First impression matches the booking quality | Medium | UI and brand assets |
| Desktop week as a time grid | Hours down the side, jobs across the day | Desk density | Medium | UI |
| Workshop dates and a shorter hours editor | British dates. Show opens and closes only when the day is open | Faster settings | Small | UI |
| Account as a summary | Name, phone, vehicles, then edit | Less like an internal form | Small | UI |
| Plain “workshop price” line next to every figure | Sets expectation against vehicle-specific competitors | Fewer “is this for my car?” doubts | Small | UI copy |

Vehicle lookup, reviews and a guarantee are P2 only after the business supplies the rule or the proof. They are not UI inventions.

### P3 — later

Cancellation and refunds, reminders, MOT history, drag-and-drop scheduling, estimates, and anything from Garage Hive’s inventory or authorisation stack. The product scope already defers these. ClickMechanic’s “we come to you” model stays out of scope.

### Quick wins

UX-C01, UX-C02, UX-C03, UX-C04, UX-A02 and UX-A04. Each is a small, local change with a visible result. None of them requires a new architecture.

Do not redesign the homepage structure, the four-step booking frame, the confirmation receipt, or the admin sidebar. They are the parts that already hold the product together.

## 22. Target design direction

### Shared brand

Personality: straightforward, local, careful with money. The workshop tells you the price and the time, and then does that work. Colour stays the current green and ink. Copper stays a rare accent, not a second brand.

Type: Outfit can remain. Set a real scale and a line-height above 1.15 for headlines. Body at 16px. Labels at 14px only when contrast is known.

Spacing: keep the current 4px-based scale. Admin can use the tighter steps. Customer can keep the looser ones.

Customer and admin should share the mark, the green, the type and the status colours. They should not share layout density, navigation or photography.

### Customer

- Paper stays cool and cards stay white.
- One photograph of the Stretford workshop, used on the homepage and the confirmation. No stock garage clichés, and no illustration as the hero once a photo exists.
- Bottom navigation and the booking frame stay.
- Cards: price at the same optical size as the service name, duration and VAT as the secondary line, include/exclude as the body.
- One primary button per band. Header actions use the longer label when the width allows.
- Forms: one column, labels above, UK examples in the hint, errors under the field in words.
- Sticky continue stays. The summary stays available before pay.
- Status pills stay text plus colour.

### Administrator

- Warmer paper can stay, so the tool is visibly not the customer app.
- Sidebar stays on desktop. On the phone, Today, Bookings, Calendar and Workshop are the four primary destinations. Services and Customers can live one level down without also duplicating Services.
- Today becomes a compact strip of numbers and a list that already shows time, name, registration, service and status.
- The week becomes a grid. A job chip shows the service. Two jobs in one slot are visibly sharing capacity.
- Tables are acceptable on desktop. Cards remain correct on a phone, at a shorter height.
- Settings use British dates and progressive disclosure for closed days.
- No consumer hero, no illustration, no marketing footer.

### Accessibility direction

Keep the measured contrast. Add a visible scroll cue that is not the only indicator. Move focus to the step title when the booking step changes. Use the skeleton, not the empty state, while a session is unknown. Test the dialog and the booking flow with a keyboard before calling the product accessible. Do not claim WCAG conformance until that test exists.

## 23. Estimated improvement effort

| Outcome | What it includes | Effort | Confidence |
| --- | --- | --- | --- |
| Demo-safe signed-in path | P0 only | About a day | High |
| Noticeably better product, still this scope | P0 and P1, plus the small P2 copy and date fixes | About two to three weeks of design and UI | Medium |
| Commercially credible single-workshop booking site | P0–P2, including brand assets and real inclusion lists, without vehicle lookup | About four to six weeks | Medium |
| Level with Kwik Fit or BookMyGarage on price specificity and proof | Vehicle-specific pricing, a real guarantee policy, and reviews the business actually has | A product decision plus a further build. Not estimated as UI | Low until the business decides |
| 9 / 10 | All of the above, a tested accessibility pass, and a diary a receptionist prefers to a paper book | Not a responsible single number. A 9 is a leading product, and this scope does not include the marketplace or job-management features those scores usually assume | The ceiling of a polished fixed-price workshop site, after P2, is about 8.0 to 8.3. A 9 needs evidence this audit does not have a design-only path to |

These are effort judgments, not quotes. They assume one designer and one frontend engineer, and they assume the mock service boundary stays.

## 24. Client demo readiness

**Ready with minor fixes.**

The guest path, the catalogue, the confirmation and the admin day are demonstrable now. Before a demo that signs in as the sample customer, fix the session flash (UX-C01). Introduce the payment buttons as a simulation in the room, which the interface already says in writing. Do not apologise for the missing card form.

Do not present the calendar as workshop-management software. Present it as a week list. That is what it is.

## 25. References

Observed product, 8 December 2026, `http://localhost:4000` and `http://localhost:4000/admin/`. Browser timezone Asia/Kolkata. Workshop timezone Europe/London. Screenshots in `docs/ux-audit/screenshots/`.

Public pages fetched 8 December 2026:

- BookMyGarage, https://bookmygarage.com/
- FixMyCar, https://www.whocanfixmycar.com/
- Halfords car servicing, https://www.halfords.com/car-servicing/
- Kwik Fit servicing, https://www.kwik-fit.com/servicing
- ClickMechanic car servicing, https://www.clickmechanic.com/car-servicing
- Garage Hive, https://garagehive.co.uk/
- Shopmonkey workflow, https://www.shopmonkey.io/product/workflow

Standards and guidance, cited as published references, not re-tested in a lab:

- WCAG 2.2, https://www.w3.org/TR/WCAG22/
- Nielsen Norman Group, 10 usability heuristics, https://www.nngroup.com/articles/ten-usability-heuristics/
- Apple Human Interface Guidelines, https://developer.apple.com/design/human-interface-guidelines/
- Material Design 3, https://m3.material.io/

Product scope: `AGENTS.md` and `README.md` in this repository. Demo command: `pnpm dev`.

### Evidence labels used in this document

- Directly observed: browser measurements and screenshots on 8 December 2026.
- Source-supported: competitor marketing pages, or BRS source for a screen that was not opened.
- Inferred: tap counts and unopened step quality, always described as reconstructed.
- Not verified: keyboard, screen reader, Lighthouse, competitor checkout, Garage Hive and Shopmonkey applications, and the widths that were not repeated today.

### Screenshot index

| File | What it shows |
| --- | --- |
| `customer-home-375-hero.png` | Customer homepage hero at 375px |
| `customer-home-1440-hero.png` | Customer homepage at 1440px, capture cropped on the right |
| `customer-services-375-catalogue.png` | Catalogue, prices, clipped chips |
| `customer-book-375-services.png` | Booking step 1 and sticky continue |
| `customer-bookings-375-signed-in.png` | Signed-in booking cards |
| `customer-account-375-signed-in.png` | Signed-in profile and vehicle |
| `customer-confirmation-375-paid.png` | Paid confirmation, duplicate title, wrapped postcode |
| `admin-sign-in-1440-form.png` | Admin sign-in. Capture cropped; the form itself fits |
| `admin-dashboard-390-today.png` | Today at 390px |
| `admin-bookings-390-list.png` | Booking list, search and status |
| `admin-calendar-390-week.png` | Phone day strip |
| `admin-calendar-1440-week.png` | Desktop week columns |
| `admin-workshop-390-settings.png` | Workshop identity form |

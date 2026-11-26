# Wayline — Design Document

## 1. Architecture
Angular SPA → REST/JSON (`/api/**`) → Spring Boot → MySQL.
- **Frontend** (Angular 18, standalone components, signals): five routes (home, stays, stay detail, confirmation, manage). A single `ApiService` talks to the backend; the dev server proxies `/api` to port 8080, so no CORS configuration is needed.
- **Backend** (Spring Boot 3.3): controllers (HTTP only) → services (rules, transactions) → repositories (JPA). DTO records form the API contract; entities never leave the service layer.
- **Database** (MySQL 8): hotels, per-night inventory, bookings. Prices and availability are always computed on the backend, never trusted from the client.

## 2. Database design
| Table | Purpose | Key constraints |
|---|---|---|
| `hotel` | name, location, description, amenities (comma list), `price_per_night`, `total_rooms` | CHECK price > 0, rooms > 0 |
| `room_inventory` | one row per hotel per night: `booked_count` | UNIQUE (hotel_id, night), FK to hotel, CHECK booked_count >= 0 |
| `booking` | reference, guest, email, dates, nights, total, status, refund, timestamps, hotel name/location snapshot | UNIQUE reference, FK to hotel, CHECK check_out > check_in, index on email |

Relationships: hotel 1—N room_inventory; hotel 1—N booking. Inventory rows are created lazily the first time a night is booked. Hotel name/location are copied onto the booking so a voucher never changes after the fact.

## 3. API design
| Endpoint | Purpose |
|---|---|
| `GET /api/hotels?location&checkIn&checkOut` | Browse/search; with dates also returns rooms left and stay total |
| `GET /api/hotels/locations` | City suggestions for search |
| `GET /api/hotels/{id}[?checkIn&checkOut]` | Hotel details (+ availability) |
| `GET /api/hotels/{id}/quote?checkIn&checkOut` | Nights, total, rooms left, cancellation terms |
| `GET /api/hotels/{id}/alternatives?checkIn&checkOut` | Smart Dates suggestions |
| `POST /api/bookings` | Create booking (201) |
| `POST /api/bookings/{ref}/lookup` body `{email}` | Retrieve booking |
| `POST /api/bookings/{ref}/cancel` body `{email}` | Cancel booking |

Lookup/cancel use POST so the email never lands in URLs or logs. All errors share one JSON shape: `{timestamp, status, code, message, path, details[{field,message}]}` (validation, malformed input, not found, sold out, internal). A wrong email and an unknown reference return the same error so references cannot be probed.

## 4. Booking logic
- **Dates:** check-in not in the past (IST), check-out after check-in, max 30 nights (`DateRules`).
- **Pricing:** total = nights × price per night, 2 decimals (`PricingService`).
- **Availability:** a stay occupies the nights `[check-in, check-out)`; the check-out day is free for the next guest. Rooms left = total rooms − highest booked count on any night of the stay.
- **Overlapping stays (assumption):** two stays overlap if they share at least one night. Back-to-back stays (A checks out the day B checks in) do not conflict. A booking succeeds only if *every* night has capacity.
- **Cancellation:** releases one room on each night of the stay and records the refund. Not possible once check-in time (14:00) has passed, or twice.
- **Refund policy:** ≥48h before check-in 100%, 24–48h 50%, under 24h 0% (`RefundPolicy`).

## 5. Simultaneous bookings (two users, last room)
`create()` and `cancel()` run in one transaction that first takes `SELECT … FOR UPDATE` on the hotel row (pessimistic lock). Concurrent requests for the same hotel are serialised: the second one waits, then sees the updated `booked_count` and receives a 409 `SOLD_OUT`. This also makes lazy creation of inventory rows safe (no duplicate-row race). The UNIQUE key on (hotel_id, night) is a second safety net. *Alternatives considered:* optimistic locking (`@Version`) with retries — fewer locks but more code and failed requests under contention; a conditional `UPDATE … WHERE booked_count < total` per night — efficient but harder to read and to unit-test. Row-level locking per hotel is simple and correct at this scale; the trade-off is that bookings of the *same* hotel queue briefly.

## 6. Surprise feature — "Clear Terms"
**What:** the exact cancellation timeline (100% / 50% / 0% with dates and rupee amounts, current tier highlighted) appears before payment, on the voucher, and as "you will get ₹X back" before cancelling.
**Why:** public complaint sites about travel agencies repeatedly cite surprise cancellation charges, unclear refunds and conditions discovered only after paying. Showing terms up front removes that.
**How:** `RefundPolicy` is the single source of truth (dates + percentages + amounts); the quote and booking responses carry a `PolicyView`; `PolicyComponent` renders it everywhere. Unit-tested at every boundary.

**Bonus — "Smart Dates":** a sold-out search is a dead end. `AvailabilityService.alternatives` tries the same length of stay shifted ±1, ±2, ±3 days and returns up to three open windows with their totals; one tap switches the dates.

## 7. Design decisions and trade-offs
- Per-night inventory table instead of counting overlapping bookings: simple lock target and fast availability, at the cost of one extra table.
- `schema.sql`/`data.sql` with `ddl-auto=none` instead of Flyway: fewer moving parts, scripts are idempotent; Flyway would suit real migrations.
- A custom Angular calendar and no UI kit: full control of the range-selection experience and a distinctive look.
- No authentication: lookup by reference + email, as the brief specifies.

## 8. Testing
JUnit 5 + Mockito, no database needed: price/nights, date validation, every refund boundary, availability with overlapping stays and partial capacity, release on cancel, wrong-email and double-cancel handling.

## 9. Limitations and improvements
- No payment, auth, or admin panel (out of scope). One room category per hotel.
- Emails are not sent; the voucher is on screen/printable. Next: email confirmation + PDF voucher.
- No rate limiting on lookup (reference is random 8 chars from a 31-char alphabet, plus email must match).
- Flyway migrations, Testcontainers integration tests for the concurrency path, room categories, seasonal pricing, per-hotel cancellation policies.

## 10. AI assistance
Claude (Anthropic) was used for planning, a first draft of code/tests/docs and review. The author ran and verified the result and can explain every part.

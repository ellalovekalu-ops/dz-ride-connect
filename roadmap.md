# Roadmap

- [x] Inspect existing tables (profiles, vehicles, driver_assignments, bookings)
- [x] Approved DB changes 1–7 (sign-up role/phone, profile edit, booking fields, ride actions, related names, assignments, security)
- [x] Real sign-up / sign-in for riders, drivers, owners (+ password reset)
- [x] Rider dashboard + booking page on real data (history, status, cancel)
- [x] Driver dashboard on real data (requests for assigned vehicle type, accept/skip, start/complete, earnings)
- [x] Owner dashboard on real data (register/update vehicles, assign drivers, bookings & earnings)
- [x] Loading, error and empty states everywhere; remove sample data
- [x] Driver verification info + vehicle verification status (needs approval — new columns)
- [x] Vehicle photographs (needs approval — photo storage)
- [ ] End-to-end tests: register/login per role, vehicle registration, booking, driver accept + status changes, permissions
- [x] Report config the user must do (email sign-in settings, redirect URLs)

## Full build request (Nov 19)
- [ ] Real live map: GPS pickup, adjustable pin, destination, route, distance & time implemented; blocked on live verification at an authorised deployed origin (sandbox Maps checks unsupported)
- [ ] Driver private foreground GPS sharing implemented; stops on offline/page hide/trip end; blocked on real-device live verification
- [ ] Rider live tracking of assigned driver (name, photo, vehicle, plate, ETA, distance left, status)
- [ ] Driver navigation to pickup/destination implemented using real Google driving navigation; motorcycle-specific routing remains unverified/unimplemented
- [ ] Fares from real road distance; admin pricing per vehicle type (base, per km, minimum, waiting, extra charges, service fee, surge)
- [ ] Extra booking statuses (driver arrived, payment pending/successful/failed) + trip start OTP
- [ ] Paystack payments (server-side, webhook verified, kobo, no duplicates) — approved private payment storage added; checkout and verification remain unimplemented
- [ ] Commission split, configurable (proposed 30% DZ / 70% driver) — one settlement design
- [ ] Driver earnings + MY BANK ACCOUNT (Paystack subaccount, account verification); split settles to bank — no wallet withdrawals (user choice)
- [ ] Admin wallet, admin bank account, admin withdrawals, audit log
- [ ] In-app notifications for riders, drivers, admin
- [ ] Rider: receipts, rate drivers, complaints, support, SOS/emergency contacts, share trip
- [ ] Driver: photo, ID documents upload
- [ ] Owner: vehicle documents upload, contact admin
- [ ] Admin dashboard: users, verify drivers/vehicles/documents, suspend, bookings, payments, refunds, pricing, commission, complaints, safety, announcements, promo codes, analytics
- [ ] Nearby driver matching by real GPS distance
- [ ] End-to-end tests of all the above

- [ ] Grant first administrator access after signup (email supplied; role-table changes still need approval).

## Verification and blockers
- [x] 24 fare, vehicle, trip, polyline and GPS-privacy unit tests pass; latest app checks pass.
- [x] Public sign-in page checked on desktop and phone; no overflow or runtime errors.
- [x] GPS policies inspected: assigned active riders only, 45-second freshness, no signed-out access.
- [ ] Full remaining schema (admin roles, financial records, documents, notifications, support) needs a scoped proposal and approval before implementation.
- [x] Distance-only fares confirmed and applied: car ₦700/km, keke ₦450/km, motorcycle ₦300/km; no starting charge or minimum fare.
- [ ] Nine pre-existing database security warnings require a separate review; no new security warnings were introduced by GPS storage.

## Current payment request
- [ ] Enable real Paystack card/transfer checkout; currently intentionally disabled because checkout is unimplemented.
- [x] Link Paystack connection and inspect mode: live (public key not required for server-initialised redirect checkout).
- [x] Payment-record and driver payout-code storage approved and added; customer/driver reads are private and payment/account writes are trusted-server-only.
- [x] Apply confirmed per-km fares: car ₦700, keke ₦450, motorcycle ₦300; add concrete tests for each rate.
- [x] Confirm distance-only fares with no starting charge or minimum fare; update calculations, displays and tests.
- [ ] Automatic splits require existing Paystack driver subaccounts; the Paystack connector cannot create subaccounts or splits.

## Admin dashboard and fare controls
- [ ] Approve secure administrator role storage, shared per-km fare settings and fare-change history; no starting charge or minimum fare.
- [ ] Build administrator dashboard and navigation with securely checked access.
- [ ] Allow administrators to save car, keke and motorcycle per-km rates; apply saved rates to new bookings and all price displays without changing existing bookings.
- [ ] Verify administrator save/readback and non-administrator denial with real accounts.

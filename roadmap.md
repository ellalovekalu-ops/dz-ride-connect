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
- [ ] Real live map (Google Maps; coordinates and private GPS storage approved): customer GPS, pickup pin, destination, real route, distance & time
- [ ] Driver live location while online (stored securely, shown only to their assigned rider), stops when offline/trip ends
- [ ] Rider live tracking of assigned driver (name, photo, vehicle, plate, ETA, distance left, status)
- [ ] Driver navigation to pickup and destination (real routing; two-wheeler for motorcycles)
- [ ] Fares from real road distance; admin pricing per vehicle type (base, per km, minimum, waiting, extra charges, service fee, surge)
- [ ] Extra booking statuses (driver arrived, payment pending/successful/failed) + trip start OTP
- [ ] Paystack payments (server-side, webhook verified, kobo, no duplicates) — needs Paystack secret key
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

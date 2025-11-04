# Duza’s Barbershop (Frontend)

Black & white, modern, responsive barbershop site. Pure HTML/CSS/JS. No backend yet.

## Structure
- `index.html` – Home/Hero
- `services.html` – Services & booking (client-only)
- `courses.html` – Courses
- `team.html` – Team
- `products.html` – Products
- `about.html` – About + map placeholder
- `hours.html` – Business hours
- `updates.html` – Announcements + signup UI
- `profile.html` – Profile edit + avatar preview (client-only)
- `login.html`, `register.html` – Simulated auth
- `admin/dashboard.html` – Admin UI (requires admin role)
- `partials/header.html`, `partials/footer.html` – Shared includes
- `css/styles.css` – Global styles (black & white)
- `js/main.js` – Partials, parallax, auth, booking, services rendering
- `data/services.json` – Services, addons, business hours

## Partials
All pages include:
```html
<div data-include="header"></div>
...
<div data-include="footer"></div>
```
`js/main.js` fetches and injects `partials/header.html` and `partials/footer.html` at runtime.

## Parallax
Background (`images/backgroundImage.jpg`) is fixed and translated on scroll for a smooth 3D feel.

## Simulated Auth (localStorage)
- `DuzaAuth.login(email, role)` stores `{ email, role }` under `duza:user`.
- Demo admin: `admin@duza.local` → role `admin`.
- Admin link appears if `role === 'admin'`.
- TODO: Replace with Firebase Auth.

## Booking (client-only)
- Choose base service + add-ons; total updates live.
- On submit, data stored in `localStorage` (`duza:bookings`). Displays print dialog.
- TODO: Replace with Firestore write.

## Services Data
`data/services.json` powers the services list and booking base select.
- Edit this file to change prices/hours.

## Firebase Integration (TODO)
- Replace DuzaAuth with Firebase Auth in `js/main.js` (`// TODO` markers).
- Replace localStorage bookings with Firestore.
- Lock booking/profile routes with Firebase user state.

## Development
Open `index.html` in a browser. Because partials use `fetch`, a local server is recommended (e.g., `npx serve .`) to avoid CORS/file protocol issues.



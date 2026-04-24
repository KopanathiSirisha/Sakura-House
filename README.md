# Sakura House — Asian Restaurant Website

A complete, professional static website for an Asian food restaurant.
Built with pure HTML, CSS and vanilla JavaScript. No frameworks required.

## Pages

- `index.html` — Homepage with hero, featured dishes, cuisine categories, testimonials
- `pages/menu.html` — Full menu with filter by cuisine (Japanese, Chinese, Thai, Korean, Vietnamese, Indo-Chinese)
- `pages/reservations.html` — Table booking form with restaurant info
- `pages/order.html` — Online ordering with cart (persists via localStorage)
- `pages/about.html` — Story, team, values

## Features

- Dark mode / Light mode toggle (persists via localStorage)
- Fully responsive (mobile, tablet, desktop)
- Smooth scroll animations (Intersection Observer)
- Working cart with add/remove items
- Cuisine filter on menu and order pages
- Toast notifications
- Professional typography: Cormorant Garamond + DM Sans
- No emojis — clean professional aesthetic
- Real food photography via Unsplash

## How to Use

Simply open `index.html` in a browser. No build step required.

For production, deploy the entire folder to any static host (Netlify, Vercel, GitHub Pages).

## To Connect Firebase (Real-Time Features)

1. Create a project at https://firebase.google.com
2. Enable Firestore, Authentication, and Storage
3. Add the Firebase SDK to each HTML file before the closing </body> tag:

```html
<script type="module">
  import { initializeApp } from "https://www.gstatic.com/firebasejs/10.x.x/firebase-app.js";
  import { getFirestore } from "https://www.gstatic.com/firebasejs/10.x.x/firebase-firestore.js";

  const firebaseConfig = { /* your config */ };
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);
</script>
```

4. Replace the form submit handlers in `js/main.js` with actual Firestore writes.

## File Structure

```
asian-restaurant/
  index.html
  css/
    main.css
  js/
    main.js
  pages/
    menu.html
    reservations.html
    order.html
    about.html
  README.md
```

## Customization

- **Colors/Theme**: Edit CSS variables at the top of `css/main.css`
- **Restaurant name**: Search & replace "Sakura House"
- **Address/Phone**: Update in each HTML file's footer and reservations page
- **Menu items**: Edit the dish cards in `pages/menu.html` and `pages/order.html`
- **Images**: Replace Unsplash URLs with your own photos

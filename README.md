# RDV Interiors website

The homepage and service catalogue are static HTML, CSS, JavaScript and images in `public/`. Visitors can select services, enter their contact details, address and preferred time, then open a prefilled WhatsApp message to **+91 97943 17042**. The visitor must tap **Send** in WhatsApp. The site cannot verify whether the message was delivered, so it keeps the cart and form in the browser.

There is no database, account system, payment collection or automatic booking confirmation. The payment QR is a labelled, non-scannable demo. RDV confirms final scope, price and time manually.

## Run locally

Run `npm install` and `npm run dev`, then open `http://[::1]:3019`. The Next.js wrapper serves the static pages on the fixed port 3019. No environment variables or PostgreSQL are needed.

To test the static files alone, serve the `public` folder with any static web server. The services page is `services.html` and links use that path, so it also works without Next.js.

## Deploy

For static hosting, deploy the **contents of `public/`** as the site root. On Cloudflare Pages, set the build output directory to `public` and use no build step. If deploying the whole repository to Vercel, the Next.js wrapper serves the same pages. This is a commercial business site, so check the hosting provider's commercial-use plan rules.

The catalogue and cart work without a server. Home enquiries and service requests open WhatsApp with prefilled details. A request is received only when the visitor sends the message. RDV should respond to confirm availability and the final quote.

## Prices and assets

Cleaning prices come from the supplied RDV rate card. Other displayed prices are illustrative samples and need business confirmation. The ₹99 expert visit is included once in the estimate for rate-card cleaning services; visit fee and tax terms still need confirmation. Preferred times are requests, not reservations. Generated images are illustrative, not photographs of completed RDV work. Confirm permission to publish the PDF and images before public launch.

Run `node tests/cart-ui.cjs` to verify catalogue, cart, and WhatsApp message composition.

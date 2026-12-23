# Architecture and scope

The public website lives in `public/` and can run on static hosting. Next.js is only a local and optional deployment wrapper; it rewrites `/` to `index.html` and `/services` to `services.html`. The catalogue is `public/catalog.json`. Cart items are kept in browser local storage. No backend or database is required.

The homepage enquiry and service checkout compose URL-encoded WhatsApp messages for +91 97943 17042. The customer must tap Send in WhatsApp. The website neither receives a delivery acknowledgement nor stores personal details on a server. Closing WhatsApp without sending means RDV receives no request.

Cleaning prices are from the supplied PDF. Services without supplied rates have labelled sample prices. The ₹99 expert visit is included once in estimates containing rate-card cleaning services. Final prices, applicable charges and appointment times require human confirmation. Payment is only a non-scannable demo preview.

The service images and hero image are illustrative. There is no customer account, admin dashboard, payment gateway, automatic dispatch, stock, slot reservation, or analytics integration.

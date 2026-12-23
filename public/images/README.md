# Service images

The four `services-*.webp` contact sheets are generated illustrative imagery, not photographs of actual RDV employees or completed projects. They are converted from the matching PNG sheets with `node scripts/optimize-service-images.cjs`.

Each sheet contains a 3 × 3 grid of 512 × 341-ish pixel scenes. `public/services.js` maps service IDs to a sheet, column and row; the catalogue displays one cell per card. The homepage uses three cells directly in `public/style.css`. To replace images, preserve the 3 × 3 layout or update those mappings and styles. Decorative card images have empty alt text because the adjacent heading names the service.

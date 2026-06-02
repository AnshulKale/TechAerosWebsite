# TechAeros — Ideas & Planned Features

A quick-reference list of things to build later. Name + short description only.

---

## Features

**Store Product Transfer on Delete** ✅ Done
When deleting a store, pass a `transferToStoreId` in the request body to move all products to another store you own. If the store has products and no transferToStoreId is given, deletion is blocked with a helpful error.

**Purchase Verification on Download** ✅ Done
`generateDownloadUrl` now requires `productId` alongside `filePath`. Access is granted if the user owns the store (seller) OR has a completed order containing the product (buyer). Returns 403 otherwise.

**Product Slug Redirect on Rename** ✅ Done
`previousSlugs` array added to Product model. When a product is renamed, the old slug is archived there and a new slug is generated. `getProductBySlug` checks `previousSlugs` on 404 and returns `{ redirect: true, newSlug }` with status 301 — the frontend should redirect to `/products/:newSlug`.

**Thumbnail Picker UI** ✅ Done (backend)
`updateProductDetails` now sets `thumbnailUrl` directly from the request body value. The frontend can send any image URL as `thumbnailUrl` to set it as the thumbnail — no longer forced to always use the first image.

**Store Activation Flow** ✅ Backend done — Frontend pending
Stores start as `draft`. To activate: call `PATCH /api/stores/:id` with `{ status: "active", paypalEmail: "..." }`. The backend blocks activation if no PayPal email is present. Frontend still needs a guided wizard UI that walks the seller through this step.

---

## Planned

**Store Builder / Page Designer**
Let sellers customize their store page with a drag-and-drop editor (sections, banners, color themes, featured product grids). JSON-based layout saved on the store document. Use GrapesJS (better than craft.js for this use case).

**Redis View Batching**
Instead of hitting the database on every single product view, buffer view counts in Redis and flush to PostgreSQL + MongoDB in batches via a cron job. Standard write-behind pattern.

**RBAC Permission Refactor**
Current flat string array permissions won't scale. Migrate to a proper role-based system using the `casl` library — allows resource-level rules like "seller can only manage their own store's products."

---

*Last updated: 2026-05-21*

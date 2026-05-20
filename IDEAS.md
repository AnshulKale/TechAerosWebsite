# TechAeros — Ideas & Planned Features

A quick-reference list of things to build later. Name + short description only.

---

## Features

**Store Product Transfer on Delete**
When deleting a store, allow the user to pass a `transferToStoreId` to move all products to another store they own instead of blocking the deletion. Frontend needs a "pick a store" UI first.

**Store Builder / Page Designer**
Let sellers customize their store page with a drag-and-drop editor (sections, banners, color themes, featured product grids). JSON-based layout saved on the store document. Libraries to consider: `dnd-kit`, `craft.js`.

**Redis View Batching**
Instead of hitting the database on every single product view, buffer view counts in Redis and flush to PostgreSQL + MongoDB in batches via a cron job. Standard write-behind pattern.

**RBAC Permission Refactor**
Current flat string array permissions won't scale. Migrate to a proper role-based system using the `casl` library — allows resource-level rules like "seller can only manage their own store's products."

**Purchase Verification on Download**
`generateDownloadUrl` currently has no auth and no purchase check. After adding auth, also verify the requesting user has a completed Order containing the product before generating the pre-signed URL.

**Product Slug Redirect on Rename**
When a seller renames a product, the slug changes and old URLs break. Store old slugs in a `previousSlugs` array on the product and redirect from old → new slug.

**Thumbnail Picker UI**
Frontend UI that lets a seller click any uploaded image to set it as the product thumbnail. Backend fix is already noted in BUGS.md (BUG-001).

**Store Activation Flow**
Stores start as `draft`. Build the frontend flow that walks a seller through adding their PayPal email and then flipping the store to `active`. The backend enforcement is already in place.

---

*Last updated: 2026-05-20*

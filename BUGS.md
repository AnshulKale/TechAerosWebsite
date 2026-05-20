# TechAeros — Bug Log & Fix History

A running log of bugs found, their root cause, and how they were/should be fixed.
Useful for understanding what went wrong, why, and for future reference (interviews, docs, etc).

---

## BUG-001 — thumbnailUrl always forced to first image
**File:** `backend/src/controllers/product/crudController.js`  
**Status:** ⚠️ Known, not yet fixed  
**Severity:** Medium — sellers cannot choose a custom thumbnail

**What's wrong:**
```js
// Current (wrong)
if(thumbnailUrl !== undefined) product.thumbnailUrl = (req.body.images && req.body.images.length > 0) ? req.body.images[0] : product.thumbnailUrl;
```
The condition checks "was thumbnailUrl sent?" but then completely ignores the sent value and always uses the first image instead. So even if the frontend explicitly sends `thumbnailUrl: "my-custom-pic.jpg"`, it gets thrown away.

**Fix:**
```js
if(thumbnailUrl !== undefined) product.thumbnailUrl = thumbnailUrl;
```
**Also needed:** Frontend UI to let the user click an image to "set as thumbnail". That doesn't exist yet either.

---

## BUG-002 — deleteFromR2 missing `new` keyword
**File:** `backend/src/utils/productUtils.js` — line 22  
**Status:** ⚠️ Active bug — will crash at runtime  
**Severity:** High — all delete operations (deleteProduct, deleteProductImage, deleteProductFile) will throw a TypeError

**What's wrong:**
```js
// Current (wrong) — calling a class constructor without `new`
const deleteCommand = DeleteObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: key
});
```
`DeleteObjectCommand` is a class. Calling it without `new` returns undefined or throws "Class constructor cannot be invoked without 'new'".

**Fix:**
```js
const deleteCommand = new DeleteObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: key
});
```

---

## BUG-003 — productUtils.js uses default import for a named export
**File:** `backend/src/utils/productUtils.js` — line 3  
**Status:** ⚠️ Active bug — r2 will be undefined at runtime  
**Severity:** High — any R2 operation through productUtils will fail silently or crash

**What's wrong:**
```js
// Current (wrong) — r2 is a named export, not a default export
import r2 from '../config/r2.js';
```
`r2.js` exports `export const r2 = ...` (named export). Importing it without curly braces treats it as a default import, making `r2` undefined.

**Fix:**
```js
import { r2 } from '../config/r2.js';
```

---

## BUG-004 — MediaController.js wrong import path for productUtils
**File:** `backend/src/controllers/product/MediaController.js` — line 6  
**Status:** ⚠️ Active bug — module not found at runtime  
**Severity:** High — MediaController will fail to load entirely

**What's wrong:**
```js
// Current (wrong)
import { verifyProductOwnership, deleteFromR2 } from '../utils/productUtils.js';
```
MediaController is at `controllers/product/MediaController.js`. Going up one level (`../`) lands at `controllers/`, not `src/`. There is no `utils/` folder inside `controllers/`.

**Fix:**
```js
import { verifyProductOwnership, deleteFromR2 } from '../../utils/productUtils.js';
```

---

## BUG-005 — generateDownloadUrl is an unprotected public route
**File:** `backend/src/routes/productRoutes.js` — line 29  
**Status:** ⚠️ Known, not yet fixed  
**Severity:** High — anyone can generate a download link for any file if they know the path

**What's wrong:**
```js
// Current (no auth, no purchase check)
router.post('/download-url', generateDownloadUrl);
```
This route should verify: (1) the user is logged in, and (2) the user actually purchased the product that contains this file. Currently neither check exists.

**Fix (step 1):** Add auth middleware at minimum:
```js
router.post('/download-url', authMiddleware, protect, generateDownloadUrl);
```
**Fix (step 2 — future):** Add a purchase verification check inside `generateDownloadUrl` — confirm the requesting user has a completed Order containing this product before generating the URL.

---

## BUG-006 — Delete order: R2 deleted before MongoDB in image/file delete (original productController)
**File:** `backend/src/controllers/productController.js` (original, pre-split)  
**Status:** ✅ Fixed in split files (MediaController.js reverses the order)  
**Severity:** Medium — data integrity risk

**What was wrong:**
Original code deleted from R2 first, then updated MongoDB. If the MongoDB update failed, the file was gone from R2 but MongoDB still referenced it — a broken link shown to users.

**How it was fixed:**
The new `MediaController.js` correctly does MongoDB first, then R2. If R2 fails, the file is orphaned in storage (recoverable) rather than MongoDB pointing to a missing file (not recoverable gracefully).

---

## BUG-007 — View logging hits the database on every single product view
**File:** `backend/src/controllers/product/trackingController.js`  
**Status:** ⚠️ Known architectural issue, not yet fixed  
**Severity:** Medium — acceptable at current scale, bottleneck at high traffic

**What's wrong:**
Every product page view does a direct `INSERT` to PostgreSQL and an `updateOne` to MongoDB. At scale this becomes thousands of writes per minute.

**Planned fix:** 
Buffer views in Redis (in-memory store), then flush to PostgreSQL in batches via a cron job. A second cron syncs the totals back to MongoDB's `viewCount`. This is the standard industry pattern (write-behind / batching).

---

## BUG-008 — Role-based permissions won't scale
**File:** `backend/src/models/roleModel.js`, `backend/src/middleware/permissionMiddleware.js`  
**Status:** ⚠️ Known architectural issue, not yet fixed  
**Severity:** Low now, High later

**What's wrong:**
Permissions are stored as an array of strings on the role document (e.g. `["MANAGE_OWN_PRODUCTS", "VIEW_DASHBOARD"]`). The `hasPermission` middleware does a simple `.includes()` check. This means:
- No permission hierarchy (can't say "admins inherit seller permissions")
- No resource-level permissions (can't say "this seller can only manage THIS store")
- All permission names are magic strings — a typo like `"MANAGE_OWN_PRODUCT"` silently fails forever
- Adding new permissions means manually updating every role document in the database

**Planned fix:**
Move to a proper RBAC (Role-Based Access Control) system where permissions are their own documents with relationships, or use a battle-tested library like `casl` which lets you define abilities like `ability.can('manage', 'Product', { store: req.user.storeId })`.

---

## BUG-009 — updateProductDetails missing name/category slug regeneration
**File:** `backend/src/controllers/product/crudController.js`  
**Status:** ⚠️ Partial fix applied (name and category added to updates), slug not regenerated  
**Severity:** Low-Medium — seller can now edit name but slug stays stale

**What's wrong:**
If a seller updates the product name (e.g. "Iron Sword" → "Steel Sword"), the `name` field updates but `slug` still reads `iron-sword-1234567890`. The product URL stays wrong forever.

**Fix:**
When `name` is updated, also regenerate the slug:
```js
if(name !== undefined) {
    product.name = name;
    product.slug = name.toLowerCase().replace(/\s+/g, '-').slice(0, 50) + '-' + Date.now();
}
```
**Caution:** Changing the slug changes the product's URL. Any external links to the old URL will break. Consider storing a `previousSlugs` array and redirecting from old slugs to new ones.

---

## BUG-010 — getProductForEdit uses .lean() but ownership check may fail
**File:** `backend/src/controllers/product/crudController.js`  
**Status:** ⚠️ Potential issue to verify  
**Severity:** Low

**What to verify:**
`verifyProductOwnership` does `Store.findById(product.store)` where `product.store` is the store ID. With `.lean()`, Mongoose returns plain objects so `product.store` is a plain ObjectId. This should still work fine with `findById`, but worth confirming that `.equals()` in `verifyProductOwnership` handles a plain ObjectId correctly (it does — `.equals()` is on the ObjectId type, not the Mongoose document).

---

*Last updated: 2026-05-19*

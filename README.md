"# TechAeros Website" 
Known Bugs - Permissions in roleModel.js wont scale correctly so we will need to fix that later
Thumbnail logic in product controller is not correct now, would need to change it so any thumbnail can be set instead of the first image, and before saving, will need to perform operation on it to optimize it.
Views logic in productController does a call to db everytime it gets a view, quite a performance bottleneck
Option B — Accept a transferToStoreId in the request body
    If the user wants to move products to another store instead of deleting them, they pass in the target store's ID. You verify they own the target store too, then update all products in one shot.
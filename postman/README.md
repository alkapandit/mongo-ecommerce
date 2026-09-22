# Postman Collections

One Postman collection **per module**, matching `src/modules/*` 1:1, kept in
sync with the code: whenever a new route/service is added to a module, its
request is added to that module's collection file.

## Files

| File | Covers |
|---|---|
| `Auth.postman_collection.json` | `src/modules/auth` |
| `User.postman_collection.json` | `src/modules/users` |
| `Address.postman_collection.json` | `src/modules/address` |
| `Product.postman_collection.json` | `src/modules/products` |
| `Category.postman_collection.json` | `src/modules/category` |
| `Cart.postman_collection.json` | `src/modules/cart` |
| `Order.postman_collection.json` | `src/modules/orders` |
| `Banner.postman_collection.json` | `src/modules/banner` |
| `Wishlist.postman_collection.json` | `src/modules/wishlists` |
| `Discount.postman_collection.json` | `src/modules/discounts` |
| `E-Commerce-App-Local.postman_environment.json` | shared variables (`baseUrl`, `accessToken`, and the various `*Id`s) used by **all** of the collections above |

`notifications`, `payments`, and `reviews` don't have a collection file
yet — as of now every file in each of those modules (`routes`, `controller`,
`service`, `validation`, `types`) is still empty scaffolding with no working
code, so there's nothing real to call. One will be added for each as it's
actually implemented and mounted in `src/app.ts`.

## Import

In Postman: **Import** -> select all `*.postman_collection.json` files
plus the environment file (or drag the whole `postman/` folder in). Then
pick **"E-Commerce App - Local"** from the environment dropdown, top right —
this must be selected, since variables are shared *only* through this
environment, not between the separate collection files.

## Auth flow — important since these are now separate files

Each collection sets its own `Authorization: Bearer {{accessToken}}` at the
collection level, but `{{accessToken}}` itself lives in the **environment**,
not in any one collection. `Auth > Login`'s test script does
`pm.environment.set("accessToken", ...)` (not `pm.collectionVariables`) so
the token set there is visible from the Order/Cart/Product/etc. collections
too.

Run once per session, with the environment selected:

1. **Auth > Register** — creates a user, saves `{{userId}}`.
2. **Auth > Login** — saves `{{accessToken}}` / `{{refreshToken}}`.

Every request in every other collection already inherits that bearer token,
so nothing else to configure.

To test seller-only endpoints (`Order > Get Seller Orders`,
`Order > Update Order Status`), register a second account with
`"userType": "seller"` and log in as that user instead.

## Suggested run order (happy path, across collections)

1. `Auth > Register`, `Auth > Login`
2. `Category > Create Category` (saves `{{categoryId}}`)
3. `Product > Add Products` (saves `{{productId}}`)
4. `Address > Create Address` (saves `{{addressId}}`)
5. `Cart > Add Item To Cart` (saves `{{cartItemId}}`)
6. `Order > Place Order` (saves `{{orderId}}`)
7. `Order > Get My Orders`, `Get Order By Id`, `Cancel Order`, etc.
8. `Wishlist > Add To Wishlist` / `Get My Wishlist` / `Remove From Wishlist`
   (uses the same `{{productId}}`)
9. `Discount > Create Discount` (as an ADMIN account, saves `{{discountId}}`),
   then `Discount > Apply Coupon To My Cart` (as a buyer with items in cart)

Most "create" requests have a test script that saves the new document's id
into the environment automatically, so later requests — even in a different
collection file — work without manual copy-pasting.

## Known quirks carried over from the current API (not fixed here)

Called out in the relevant request's own description too:

- **`User > Get Profile` / `Update Profile`** read the target `userId` from
  the request **body**, not from the authenticated token
  (`user.controller.ts`). As written, any logged-in user can pass another
  user's id. Ask if you'd like this changed to use the JWT's own id.
- **`Cart`** routes use `:id` inconsistently: `GET /cart/:id` expects the
  **cart's own** `_id`, while `PUT /cart/update/:id` and
  `DELETE /cart/:id` expect a **cart item's** `_id`. The collection uses
  `{{cartId}}` vs `{{cartItemId}}` to keep these straight.
- **`Auth > Send Phone OTP`** calls a service function that's currently an
  empty stub — it returns success but does nothing.
- **`Banner > Create/Update/Delete`** require the logged-in user's role to
  be `ADMIN`. Nothing in the app currently signs a user up as `ADMIN` — set
  a test user's `role` to `"ADMIN"` directly in MongoDB to try these.
- **`Wishlist > Remove From Wishlist`** takes the **product's** id in the
  URL (`DELETE /wishlist/:productId`), not the wishlist item's own `_id` —
  pass the same `{{productId}}` you added, not `{{wishlistItemId}}`.
- **`Discount > Create/Update/Get All/Get By Id/Delete`** all require role
  `ADMIN`, same caveat as Banner above. **`Discount > Apply Coupon`** is the
  only buyer-facing endpoint — it computes the discount from the caller's
  own cart on the server and does **not** yet consume `usageLimit`
  (`order.service.ts` doesn't accept a `couponCode` at checkout yet, so
  there's nowhere for a real redemption to be finalized). Treat it as a
  preview/validate call for now, not a "redeem" call.

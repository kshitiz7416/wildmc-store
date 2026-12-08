WILDMC STORE - DEPLOYMENT GUIDE

FILES
- index.html: Store page and dialogs
- style.css: Design
- app.js: Supabase connection and store logic

DEPLOY TO NETLIFY
1. Extract WILDMC_Store.zip on your computer.
2. Open https://app.netlify.com/drop
3. Drag the extracted WILDMC_Store folder (the folder containing index.html) into the drop area.
4. Wait for Netlify to publish the site.
5. Open the generated site URL and test the product list.

IMPORTANT CHECKS BEFORE PUBLIC LAUNCH
- The Supabase URL and publishable key in app.js are public browser settings. Never add a service_role/secret key.
- Confirm that the store_admins row contains the intended admin UUID.
- Confirm the admin can sign in and see orders.
- Test a low-value order and verify it appears as submitted, not verified.
- Staff must compare the UPI reference with the actual payment received before marking an order verified.
- Manual game delivery is not automated by this site.
- This starter site does not yet include product editing, customer order lookup, Discord notifications, or automated Minecraft delivery.
- Do not treat a customer-entered UPI reference as proof of payment.

SECURITY NOTE
The SQL policies and function must be installed in the same Supabase project configured in app.js. Review Supabase table grants and RLS before public launch. The admin page checks store_admins and relies on RLS to restrict order reads/updates.

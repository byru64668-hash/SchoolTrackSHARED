SCHOOLTRACK EAPIHS — SUPABASE PACKAGE
====================================
This version uses Supabase Auth + PostgreSQL (not Firebase).

FILES
-----
index.html              Main app
app.js                  App features and Guest/Admin interface
style.css               Maroon and green styling
supabase-cloud.js       Supabase connection and database functions
supabase-config.js      Your Supabase Project URL and publishable/anon key
supabase-setup.sql      Database tables, RLS, and safe access policies
service-worker.js       Offline app shell
manifest.json           Installable app settings
click.mp3               Button sound
icon-512.png            App icon
TEST-CHECKLIST.txt      Basic test steps

SETUP ON YOUR PHONE
-------------------
1. Create a Supabase project.
2. In Project Settings > API, copy the Project URL and publishable key (or legacy anon key).
3. Open supabase-config.js and replace the two PASTE_ values. Do not put a service_role/secret key in this file.
4. In Supabase Dashboard > SQL Editor, create a query, paste all of supabase-setup.sql, and run it.
5. In Authentication > Sign In / Providers, enable Anonymous Sign-Ins. Keep Email provider enabled for Admin accounts.
6. In Authentication > Users, create the Admin user with email and password. Copy that user's UUID.
7. In SQL Editor, run this command after replacing the UUID:
   insert into public.admins (user_id, role) values ('PASTE-ADMIN-USER-UUID-HERE', 'admin');
8. Upload all package files to your GitHub repository root and enable GitHub Pages (HTTPS).
9. Open the published site. Tap Continue as Guest to enter without email/password. Admin uses Admin Sign In.

IMPORTANT SECURITY NOTES
------------------------
- Use only the Supabase publishable/anon key in the browser. NEVER use service_role or secret keys in app files.
- Guest mode uses Supabase Anonymous Auth so RLS can safely identify each guest.
- Guests can read inventory, submit requests, and read only their own requests.
- Only the user whose Auth UUID is in public.admins with role='admin' can modify inventory/shared data or review all requests.
- The Admin QR must open the Admin login screen; it must never bypass login.
- QR scanning requires HTTPS and camera permission. This package scans QR item IDs; it does not yet generate printable QR labels.
- The app's offline shell can open offline, but authentication and shared database sync require internet.

TROUBLESHOOTING
---------------
- Guest sign-in fails: check Anonymous Sign-Ins is enabled in Supabase Auth settings.
- Admin login works but says not registered: check the exact Auth user UUID exists in public.admins and role is admin.
- Inventory does not load: run supabase-setup.sql and check that RLS policies exist on all four tables.
- Camera does not start: use the HTTPS GitHub Pages URL and allow camera permission in Chrome.

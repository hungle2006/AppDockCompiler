# AppDock standalone application

This directory is the complete AppDock website for `anh-app-hub`. It replaces the previous firmware overlay that forwarded assets and APIs to an ephemeral deployment URL. Deploy this directory as the Vercel project root with `npm ci`, `npm run build`, and output directory `public`.

The recovered firmware static assets are retained verbatim. The firmware API now checks the local owner session instead of forwarding authentication to a deleted deployment. The existing Neon tables, Blob store and production environment variables remain in use; startup performs no database reset or migration.

The hub API supports published listings, owner-only draft management, reversible deletion, version history and authenticated direct Blob uploads. Google OAuth uses `https://anh-app-hub.vercel.app/api/google?action=callback` as its callback and restricts administrator access to the existing owner Google subject, or `ADMIN_GOOGLE_EMAIL` when an owner has not yet been recorded. Sessions use HttpOnly cookies, hashed server-side session tokens, and same-origin checks for mutations.

The public UI includes search, categories, favorites, notifications, light/dark themes and IndexedDB storage for standalone HTML applications. Downloaded HTML runs in a sandboxed iframe. Offline mode requires the shell to have been opened online and the individual HTML file to have been saved. External assets referenced by an uploaded HTML file are not bundled into offline storage.

Required production environment names: `DATABASE_URL`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_GOOGLE_EMAIL`, `BLOB_READ_WRITE_TOKEN`, `GITHUB_ACTIONS_TOKEN`. The compiler repository defaults to `hungle2006/AppDockCompiler`.

Validation: `npm test`, `npm run build`; responsive UI checks at widths 360, 390, 768 and 1440; guest permission checks against deployed APIs. Hardware USB flashing and completing the owner's Google account sign-in require their physical device/account.

## Install on phones and laptops

Open `/install` for Android, iPhone/iPad and desktop installation instructions. The shared install controller captures the browser install event before session/API requests finish, prompts only after a user clicks, and handles dismissal, unavailable prompts and installed mode. On iOS it shows Safari home-screen instructions. The existing manifest ID `/` remains stable. PNG icons cover 192px, 512px, maskable and Apple touch use. The service worker precaches the installation page and shell, excludes every API request, and retains the network requirement for account, downloads and firmware builds.

Release 5.1 validation: Chrome DevTools installability reports no errors; manifest parses without errors; home and install layouts at 320/360/390/768/1440px; simulated iPhone guide, keyboard tab navigation, dismissed/rejected install prompts, appinstalled event, offline launch with the installed start URL. Physical OS installation remains a user gesture on the target device.

# AppDock 6.0 UI release

This release replaces the separate page styles with a shared interface system. It covers the application library, favorites, offline collection, management dialogs, installation, firmware configuration, the administration editor, ESP Light USB setup and the HTML runner.

The implementation uses Phosphor regular SVG icons, self-hosted Manrope with Vietnamese glyphs, ink/orange contrast, shared spacing and control tokens, a consistent dark mode, and mobile navigation with keyboard focus management. Long introductory slogans were removed. Program descriptions, hardware warnings and USB details remain available in contextual disclosures.

## Validation

- Build and existing authentication tests pass.
- All four primary routes checked at 320, 375, 390, 768, 1024 and 1440px: no horizontal overflow, page errors or missing assets in the fixture browser run.
- Axe WCAG A/AA automated checks on the library, installation, firmware and setup routes in both themes.
- Focused checks cover application editing/version dialogs, the firmware administration editor, drawer focus trapping and Escape, visible keyboard focus above bottom navigation, landscape reflow and reduced motion.
- Browser manifest and installability checks; offline launch of the installation route and installed start URL; local fonts, icons and modules available from cache; API responses excluded from caching.

Browser fixture tests simulate guest/admin responses without mutating production data. Automated accessibility checks do not replace a full assistive-technology review. Completing the owner's Google sign-in, actual OS installation and physical USB/SIM800L/relay operations require the owner's account or hardware and are not claimed as tested by this visual release.

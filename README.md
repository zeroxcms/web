# 0xCMS website

Static English and Traditional Chinese pages for 0xCMS.

Deploy the directory as static assets (for example, with Cloudflare Pages).
The checked-in `_headers` file applies baseline browser security headers.

The site currently loads Tailwind's browser build and Three.js from third-party
CDNs. It contains no authenticated state, but a production hardening follow-up
should build CSS locally and self-host those version-pinned assets so the site
can enforce a strict `script-src 'self'` Content Security Policy.

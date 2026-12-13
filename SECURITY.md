# Security Policy

## Supported versions

Only the latest version on the `main` branch receives security fixes.

## Reporting a vulnerability

Please **do not report security vulnerabilities in public issues.**

Use GitHub's [private vulnerability reporting](https://github.com/AlehandRoa/Overphone/security/advisories/new).
Please include:

- A description of the issue and its possible impact
- Steps to reproduce (a minimal test page if possible)
- The affected browser and extension version

Reports are answered as soon as possible; once a fix ships you'll be credited if you wish.

## Scope

Overphone runs with broad permissions (`<all_urls>`, `declarativeNetRequest`, `cookies`), so these areas
matter most:

- Network rules (frame header removal, User-Agent) leaking beyond the phone's own iframes
- The host page being able to read messages from sites on the phone, or send them commands
- Code execution through data coming from an iframe (URL, color, cover art)
- Cookie settings (`SameSite`) not being restored after the phone closes

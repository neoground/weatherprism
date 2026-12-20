# Security and privacy

Security fixes target the latest stable WeatherPrism release. Upgrade before attempting to reproduce an issue on a disposable station. Earlier experimental versions are outside this policy.

## Report privately

Use **Security → Report a vulnerability** on the [repository security page](https://github.com/neoground/weatherprism/security) if available. If the control is missing, request a private reporting channel in a public issue without describing the vulnerability. Send details only after the maintainer confirms a private channel.

Include affected versions, installation type, likely impact and the smallest synthetic reproduction. Do not send credentials, real archives, exact locations, private URLs or full configuration files. Review screenshots and diagnostics before sharing.

## What visitors can read

Treat all files in the published tree as accessible to anyone who can reach the site. Hiding an instrument does not remove its JSON. Review recent and historical publication lists, optional telemetry, profile content and linked media. Location labels, time zone, image metadata and calculated astronomical events can reveal the station’s location.

For private stations restrict the entire site, including JSON and old files, with server authentication or LAN access controls. Use HTTPS. Keep database credentials and WeeWX configuration outside the web root. Install packages from a trusted source, compare release hashes and give the report user only the access it needs.

After reducing publication, inspect old files, mirrors and caches. A clean deployment can remove obsolete public paths. It cannot revoke downloaded copies, service worker caches or offline reports on other devices. Rotate any exposed credentials.

# PrivacyMirror

Pre-share review · by Mudassir Abbas

Open a document or paste text. Add names or phrases and press Review. Choose groups of matches to mask, inspect the preview, and export a new plain text file. The original file is untouched. Clear the workspace when finished.

Rules find common patterns, not all personal information. False positives are possible. For DOCX, only basic ZIP parts for the document body and creator metadata are read. Layout, tracked changes, headers, embedded content and images are not reliably interpreted. Review every export manually. Overlapping spans merge under the first matching category. Use trusted files up to 4 MB and 250k characters. No result persistence or remote service.

## Launch

Use Node.js 24 or newer. No package downloads are required. Extract the folder first. On Windows double-click **Start.cmd**, or run `node server.mjs` from this folder and open [the workspace](http://127.0.0.1:4317). Stop with Ctrl+C. Change the PORT environment variable when launching manually to pick another port.

## Verification and internals

Run `node --test test.mjs`. The suite checks the engine, a real HTTP round trip, local origin controls and storage behavior. The front end is in index.html, style.css and ui.js. The server calls run(input) in engine.mjs. See the sample object in test.mjs for a request. POST /api/run accepts JSON up to 8 MiB, with the X-Session value from the local page. Responses provide a title and project-specific fields.

Automatic result storage is off. Protect any files you export. This single-user tool listens on loopback. Do not expose it through a public tunnel or share the session token.

# SnapNotes Chrome Extension — Website-Assisted PKCE Authentication Guide

This document defines the exact cross-Chromium authentication handoff between the **SnapNotes extension** (`rahmankabbo/SnapNotes`, Manifest V3) and the **SnapNotes website** (`https://snap-notes-extension.vercel.app`).

Works identically across **Google Chrome, Microsoft Edge, Brave, and Arc** (never uses Chrome-only `chrome.identity.getAuthToken`).

---

## 1. Security & Privacy Guarantees

- **Zero tokens in URLs:** Only a short-lived (120s), single-use, SHA-256-hashed PKCE authorization `code` and CSRF `state` are passed back to the extension.
- **No study content uploaded:** All screenshots, notes, YouTube URLs, video titles, timestamps, and exports remain in the extension's existing local `IndexedDB` (`src/db.js`).
- **Isolated auth storage:** Extension authentication state is stored under a dedicated key (`snapnotes_auth_session`) in `chrome.storage.local` inside `background.js` — completely separate from notes/screenshots. Signing in or logging out **never** clears local notes.
- **Unique activation counting:** `POST /api/auth/extension-exchange` atomically calls `public.record_verified_activation(user_id)` once per verified account when the extension completes the exchange.

---

## 2. End-to-End PKCE Flow

```text
[Extension background.js]
  1. Generate random state (32 bytes) & PKCE code_verifier (43-128 chars)
  2. Compute code_challenge = base64url(SHA-256(code_verifier))
  3. Open https://snap-notes-extension.vercel.app/extension-auth
          ?state=<state>&code_challenge=<code_challenge>
          (&redirect_uri=https://<ext-id>.chromiumapp.org/callback  OR  &extension_id=<ext-id>)
        │
        ▼
[SnapNotes Website (/extension-auth)]
  4. User signs in via Email OTP or Google OAuth (or reuses existing session)
  5. Website calls POST /api/auth/extension-code (with Bearer JWT + codeChallenge + state)
  6. Server mints single-use 120s opaque code stored hashed in private.extension_auth_codes
  7. Website delivers ONLY { code, state } via:
       - chrome.identity.launchWebAuthFlow redirect_uri, OR
       - chrome.runtime.sendMessage(extensionId, { type: "SNAPNOTES_AUTH_CODE", code, state }), OR
       - Copyable 120s one-time pairing code fallback (for unpacked builds)
        │
        ▼
[Extension background.js]
  8. Verifies returned state === saved state
  9. Calls POST https://snap-notes-extension.vercel.app/api/auth/extension-exchange
       body: { code, codeVerifier, state }
 10. Server verifies SHA-256(code) + SHA-256(codeVerifier) === code_challenge + state,
     atomically consumes the code, records first_activated_at once, and returns
     { session, user, activation } over HTTPS POST JSON.
 11. Extension stores { session, user } in chrome.storage.local["snapnotes_auth_session"].
```

---

## 3. Minimal Extension Repo Changes Required (`rahmankabbo/SnapNotes`)

When updating the separate `rahmankabbo/SnapNotes` repository:

1. **`manifest.json`:**
   - Add `"https://snap-notes-extension.vercel.app/*"` to `host_permissions` (so `background.js` can POST to `/api/auth/extension-exchange`).
   - Optionally add `"identity"` to `permissions` for `chrome.identity.launchWebAuthFlow`, and/or add:
     ```json
     "externally_connectable": {
       "matches": ["https://snap-notes-extension.vercel.app/*"]
     }
     ```
2. **`background.js`:**
   - Implement `generatePkcePair()` using `crypto.subtle.digest('SHA-256', ...)`.
   - Listen to `chrome.runtime.onMessageExternal` (verify `sender.origin === "https://snap-notes-extension.vercel.app"`) or handle `chrome.identity.launchWebAuthFlow` callback.
   - Exchange `{ code, codeVerifier, state }` with `POST https://snap-notes-extension.vercel.app/api/auth/extension-exchange`.
   - Persist only `{ session, user }` to `chrome.storage.local.set({ snapnotes_auth_session: ... })`.
   - On logout, call `chrome.storage.local.remove("snapnotes_auth_session")` without touching `src/db.js` / IndexedDB.

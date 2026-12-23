# Setting up Google sign-in and Drive sync

Hello, Me has no server. Each person's journal lives in their browser
(IndexedDB) and, once they sign in, is copied to a **hidden app folder in their
own Google Drive** (`appDataFolder`). The app can only see that folder: not
the rest of their Drive.

To turn sync on for your copy of the app you need one thing: a Google OAuth
**client ID**. Without it the app still works fully on one device, and Settings → Account &
sync says sync isn't switched on.

> **The client ID is not a secret.** It is shipped inside the JavaScript that
> every visitor downloads, and Google expects that. What protects your users is
> the list of _Authorized JavaScript origins_: Google will only issue tokens to
> pages served from those origins. There is no client secret in this app, and
> you should never put one in a `VITE_` variable.

## 1. Create a Google Cloud project

1. Open <https://console.cloud.google.com/> and sign in.
2. In the project picker at the top, choose **New project**. Name it, for
   example, `hello-me`, and create it. Make sure it is selected.
3. Go to **APIs & Services → Library**, search for **Google Drive API** and
   click **Enable**.

## 2. Configure the OAuth consent screen

1. Go to **APIs & Services → OAuth consent screen** (in newer consoles:
   **Google Auth Platform → Branding / Audience / Data access**).
2. **User type: External**, then **Create**.
3. Fill in the app name (`Hello, Me`), a user support email and a developer
   contact email. A logo and links are optional while testing.
   - **Privacy policy link:** `https://<your-domain>/privacy.html` (the app
     ships one in `public/privacy.html`; edit the contact and hosting details
     if you run your own copy). Google requires it before you publish.
   - **Authorized domains:** your production domain, e.g. `<project>.vercel.app`.
4. **Scopes** (Data access): click **Add or remove scopes** and add:
   - `https://www.googleapis.com/auth/drive.appdata` (See, create, and delete
     its own configuration data in your Google Drive)
   - `openid`
   - `.../auth/userinfo.email` (`email`)
   - `.../auth/userinfo.profile` (`profile`)

   `drive.appdata` is a non-sensitive scope, so the app does not need Google's
   security assessment.

5. **Test users** (Audience): while the app is in _Testing_, only the Google
   accounts listed here can sign in. Add your own account and anyone else who
   is trying it out (up to 100).
6. When you are ready for anyone to use it, click **Publish app** (move it to
   _In production_). Tokens for test users in _Testing_ mode expire after 7
   days of consent, which is another reason to publish once it works.

## 3. Create the OAuth client ID

1. Go to **APIs & Services → Credentials → Create credentials → OAuth client
   ID** (or **Google Auth Platform → Clients → Create client**).
2. **Application type: Web application**. Name it `Hello, Me web`.
3. **Authorized JavaScript origins**, add each origin the app is served from
   (scheme + host + port, no path, no trailing slash):
   - `http://localhost:5173` (Vite dev server)
   - `http://localhost:4173` (optional: `npm run preview`)
   - `https://<project>.vercel.app` (your Vercel production domain)
   - any custom domain you add later, e.g. `https://hellome.example.com`
4. **Authorized redirect URIs**: leave empty. The app uses the Google Identity
   Services _token model_ (a popup), which does not redirect.
5. Click **Create** and copy the **Client ID** (it ends in
   `.apps.googleusercontent.com`). You do not need the client secret; ignore it.

Origin changes can take a few minutes to take effect. Vercel _preview_
deployments get a different URL for every branch, so sign-in will not work on
them unless you add that exact origin too.

## 4. Set `VITE_GOOGLE_CLIENT_ID` locally

Create `.env.local` in the project root (it is git-ignored; see `.env.example`):

```sh
VITE_GOOGLE_CLIENT_ID=1234567890-abcdefg.apps.googleusercontent.com
```

Restart `npm run dev` (Vite reads env files at startup) and open
<http://localhost:5173>. The header and Settings → Account & sync should now show **Sign in with Google**.

## 5. Set it in Vercel

1. Open your project on <https://vercel.com> → **Settings → Environment
   Variables**.
2. Add `VITE_GOOGLE_CLIENT_ID` with the same value, for **Production** (and
   Preview/Development if you use them).
3. Redeploy. `VITE_` variables are baked in at build time, so an existing
   deployment will not pick up the change until it is rebuilt.

## How it behaves

- Sign-in asks for the Drive app-folder permission plus your name, email and
  picture (shown in the account menu).
- The access token is kept in memory only. The browser remembers just that you
  signed in before and your email (as a sign-in hint), so on the next visit the
  app tries to reconnect silently; if Google needs you to click, you will see
  **Sign in with Google** again. Your journal stays on the device either way.
- **Sign out** revokes the token. It does not delete anything on the device or
  in Drive.
- Files in the hidden folder: `days-YYYY-MM.json` (one per month),
  `vision.json`, `letters.json`, `settings.json`, each
  `{ "version": 1, "records": [...] }`. Deleted entries stay as tombstones so
  deletions reach every device.
- People can see (and delete) the hidden data under **Google Drive → Settings
  → Manage apps → Hello, Me → Delete hidden app data**.

## Troubleshooting

| Symptom                                       | Fix                                                                                                                                                     |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Settings says sync isn't switched on          | `VITE_GOOGLE_CLIENT_ID` is empty in this build. Set it and restart / redeploy.                                                                          |
| Popup says `Error 400: origin_mismatch`       | The page's exact origin is not in Authorized JavaScript origins (check `http` vs `https`, port, `www`).                                                 |
| `Error 403: access_denied` / "not completed…" | The app is in Testing and this account is not a test user. Add it, or publish the app.                                                                  |
| Sign-in window blocked                        | Allow pop-ups for the site.                                                                                                                             |
| Signed in but "Couldn't sync"                 | Make sure the Google Drive API is enabled in the project, and that the `drive.appdata` box was ticked on the consent screen (sign out and in to retry). |

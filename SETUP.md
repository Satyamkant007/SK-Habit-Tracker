# SK Habit Tracker — installable PWA + Firebase sync

## What is included
- Android-friendly installable Progressive Web App (PWA)
- Daily checklist, custom habits, edit/delete, date history, streaks and 7-day overview
- Local device saving even before cloud is configured
- Google sign-in and per-user Firestore cloud backup after Firebase setup
- JSON export/import for optional manual backups

## Important: what I cannot do from this chat
I can prepare the app code, but I cannot create or configure a Firebase project inside your Google account, accept Google's account terms for you, or publish a live URL without your account completing those steps. The Firebase config below is intentionally a placeholder. Do not share your Google password or private service-account keys.

## One-time Firebase setup
1. Open https://console.firebase.google.com/ and sign in with the Google account you want to use.
2. Create a project named `SK Habit Tracker` (Google Analytics can be off).
3. In Build → Authentication → Get started → Sign-in method, enable **Google**.
4. In Authentication → Settings → Authorized domains, ensure the domain you host the app on is listed.
5. In Build → Firestore Database → Create database. Start in production mode.
6. Open Firestore → Rules, replace the rules with the contents of `firestore.rules`, and publish.
7. In Project settings → General → Your apps, add a Web app. Copy the Firebase config values.
8. Edit `firebase-config.js` and replace each `PASTE_...` placeholder with the matching config value. Keep the quotes.

Firebase web config is designed to be used in browser apps; the Firestore security rules above ensure each signed-in user can only read/write their own tracker document. Never put a Firebase Admin SDK private key in this project.

## Host it so Android can install it
A PWA must be served over HTTPS (or localhost); opening `index.html` directly as a file will not enable installation or service-worker caching.

Easy option: Firebase Hosting
1. Install Node.js and Firebase CLI on a computer.
2. From this folder run `npm install -g firebase-tools`
3. Run `firebase login` and then `firebase init hosting` (select your project, use current directory as public directory, configure as a single-page app: No).
4. Run `firebase deploy`.
5. Open the resulting `https://...web.app` URL in Chrome on Android.
6. Chrome menu → **Install app** or **Add to Home screen**.

You can also host the folder on any HTTPS static host. Add that host's domain to Firebase Authentication's authorized domains.

## First sign-in / migration
- First, open the hosted app on the device that has the existing SK Habit Tracker HTML data, if that data is present in the same browser profile. The new app uses a new local storage key, so it does not automatically import the old HTML app's local data.
- If you have an exported JSON backup from the earlier app, use **Import backup** in the new app.
- Sign in with Google. The app will upload the current local tracker to your own Firestore account.
- On another device, open the same hosted URL and sign in with the same Google account to load the cloud tracker.

## Notes
- The app saves immediately to the current browser's local storage. When signed in, it sends the updated tracker to Firestore after a short debounce.
- This is a personal tracker, not a medical or financial records app.
- Export a JSON backup occasionally as an additional safety measure.

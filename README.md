# Zenith

Zenith is a calm, mobile-first personal task system. It keeps Today focused, stores everything locally, and turns daily progress into a rising moon and goal-colored stars.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build` and preview it with `npm run preview`.

## Deploy and install

The project is ready for Vercel's default Vite deployment settings. Once deployed, open the HTTPS URL on your phone and use **Add to Home Screen**.

The service worker precaches the entire app for offline use and checks for updated deployments when the network is available. App updates do not overwrite task data because Zenith stores its single data record separately in the browser's local storage.

Keep the same Vercel domain to retain phone data. Use **Goals → App & data → Export backup** before changing domains, clearing browser storage, or moving phones.

# Continuity Atlas

The Continuity Atlas is a business impact analysis register in ISO 22301 and ISO 22317 terms: processes and everything they depend on, recovery time conflicts down the chain, declared against tested recovery, plan assurance, key-person risk, site and vendor concentration, the recovery sequence, impact escalation and a BIA report.

## Open it

Download `index.html` and open it in a browser. That is the whole atlas: one file of 628 KB with its code, styles and fonts inside, so it needs no install, no server and no internet connection. It opens on a sample register; start your own from the Data sheet or the forms.

## Where your data lives

In your browser only. Every edit is kept at once as unsaved changes, so closing the page loses nothing, and **Save revision** records a numbered revision with its change list, sealed with SHA-256 over the register and the seal before it. **Verify** on the Revisions sheet checks the chain, and any revision can be restored. The register itself is JSON: download it, or load one, from the Data sheet.

The page makes no network requests at all. Its Content Security Policy bars them, so a register you load cannot send anything anywhere either. Because the data lives in one browser on one computer, save the register to a file before you clear your browser's data or move to another machine. **Start again from the sample**, at the foot of the page, forgets what this browser keeps for this atlas.

Reports export as print-ready HTML (open it and print to PDF), and the registers and analyses as CSV and JSON.

## Build it from source

`index.html` is built from `src/` (46 files, React and TypeScript). With Node 20 or later:

```sh
npm install
npm run build      # type check, Vite build, then scripts/inline.mjs folds it into index.html
npm run dev        # the same atlas with live reload, at http://localhost:5173
```

`src/api.ts` is the browser backend: where the atlas would ask a server to load, save, seal or export, it does so in the browser. `src/store.ts` keeps the register in IndexedDB, or localStorage where IndexedDB is not available.

## Licence

MIT, see `LICENSE`. Third-party notices are in `THIRD-PARTY.md`.

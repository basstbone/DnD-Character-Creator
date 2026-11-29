# Open5e integration (SRD 5.2.1 project)

The manual and random generators share `Open5e.loadCharacterData()` from `public/scripts/open5e.js`. It fetches the Open5e V2 `srd-2024` source and enriches only entries matching validated local SRD character options. The original JSON remains the authoritative adapter for game mechanics. Network errors fall back to local data. The Rules Explorer page fetches spells, feats and equipment as read-only reference entries.

**Not yet implemented:** A verified Open5e-to-SRD-5.2.1 conversion for every class feature, subclass, spell slot, equipment choice, spell preparation, feat prerequisite, or level-up decision. The API filter is not proof of SRD 5.2.1 parity. This release is an integration foundation, not a complete rules engine.

## Testing
1. Serve `public/` through Live Server or the Express server (`cd server && npm install && npm start`, check the package script).
2. Load `create.html` and `random.html` online and offline. The dropdowns and calculations should continue to work.
3. Open browser developer tools Network tab and inspect requests to `api.open5e.com/v2`.
4. Open `rules.html`; if an API category is unsupported, the page displays a failure for that category.
5. Confirm only `srd-2024` document entries are displayed; independently check SRD 5.2.1 attribution and content.

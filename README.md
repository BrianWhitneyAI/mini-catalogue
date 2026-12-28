# Mini Catalogue

Track 3D printed D&D minis by creature type, challenge rating, and status (painted, printed, STL owned, not found).

## Run

```
npm install
npm start
```

Open http://localhost:5180.

## Images

A mini can have several images; the cover is the one shown in the catalogue. Add them in the add/edit form:

- Paste a copied image (on MyMiniFactory: right click, Copy Image, then Cmd+V in the form).
- Upload a file.
- Paste a MyMiniFactory object link and click "Get images" to add every picture from that listing. This needs an API key: copy `.env.example` to `.env`, set `MMF_API_KEY`, and restart.

## Data

Everything is stored in `data/` (`minis.json` and `images/`). It is gitignored, so back up that folder.

Creature names, types, and CRs in `src/monsters.json` come from the D&D System Reference Documents 5.1 and 5.2 by Wizards of the Coast LLC (CC-BY-4.0), via [Open5e](https://open5e.com).

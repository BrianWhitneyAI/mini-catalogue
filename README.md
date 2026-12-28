# Mini Catalogue

Track 3D printed D&D minis by creature type, challenge rating, and status (painted, printed, STL owned, not found).

It is a static web page with no server. Your catalogue is a JSON file you choose on your own device.

## Use

Open a catalogue file or start a new one, either empty or from a template. The 2024 and 2014 Monster Manual templates have a card for each creature in the book, without links or images. In Chrome and Edge on a computer, changes save straight to that file. Other browsers cannot do that, so use the Download button after making changes.

A mini can have several images; the cover is the one shown in the catalogue. In the add/edit form:

- Paste a MyMiniFactory object link and click "Get images" to add every picture from that listing. This needs a MyMiniFactory API key, entered with the API key button. The key is kept in your browser and only sent to MyMiniFactory. The images are linked, not copied.
- Enter the web address of any other picture. It is linked, not copied.
- Paste or upload your own pictures. These are shrunk and stored in the catalogue file.

## Develop

```
npm install
npm run dev
```

Pushes to `main` deploy to GitHub Pages.

## Credits

Creature names, types, and CRs in `src/monsters.json` come from the D&D System Reference Documents 5.1 and 5.2 by Wizards of the Coast LLC (CC-BY-4.0), via [Open5e](https://open5e.com). Those in `src/monsterManual2024.json` were compiled from the [AideDD](https://www.aidedd.org/monster/) and [Roll20](https://roll20.net/compendium/dnd5e/Rules:Monsters%20by%20Challenge%20Rating?expansion=34653) indexes, and those in `src/monsterManual2014.json` from the [Wizards of the Coast](https://media.wizards.com/2014/downloads/dnd/MM_MonstersCR.pdf) and [AideDD](https://www.aidedd.org/monster-dnd5/) indexes.

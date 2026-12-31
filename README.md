# Mini Catalogue

Track 3D printed D&D minis by creature type, challenge rating, and status.

**Use it at https://brianwhitneyai.github.io/mini-catalogue/**

It is a static web page with no server or account. Your catalogue is a JSON file on your own device, so keep a backup.

## Use

### Start or open a catalogue

Open a catalogue file, or start a new one from a template:

- **Empty**
- **2024 Monster Manual**: 503 creatures
- **2014 Monster Manual**: 436 creatures

Template creatures start as Not found, without links or images.

In Chrome and Edge on a computer, changes save straight to the file, and the start screen offers to continue with the last one. Other browsers cannot save to a file, so use the Download button after making changes.

### Browse

Search by name, filter by status, creature type, or CR, and sort by creature type, CR, or name. When sorted by creature type, each type has a + card for adding a mini to it. A type can be deleted once it has no minis.

### Add and edit minis

Choosing a creature from the name suggestions fills in its type and CR. You can also add your own creature types.

Set how many of a mini you need, and how many are printed and painted. The status follows those counts:

| Status    | Meaning                                           |
| --------- | ------------------------------------------------- |
| Painted   | The number needed are painted                     |
| Printed   | The number needed are printed                     |
| STL owned | You have the model, but have not printed them all |
| Not found | You still need to find a model                    |

Choosing a status, in the form or on the card, updates the counts to match.

### Delete several minis

Shift-click cards to select them, then click Delete or press the Delete key. "Select all" selects every card that matches the search and filters. Cards hidden by a search or filter change are deselected.

### Plan prints

Click "Print queue" to plan what to print, one build plate at a time. Add minis to a plate with a quantity for each, and use the arrows to change the print order. A plate warns you if it would print more than you need, counting the plates before it.

"Mark as completed" adds the quantities to each mini's printed count and moves the plate to Completed. Undo takes them off again and puts the plate first in the queue.

In Chrome and Edge on a computer, a plate can also point to its STL or sliced file. "Choose file" picks it, and "Show file" opens a file chooser in its folder. The catalogue only stores the file's name. Its location is kept in your browser, so choose the file again on another computer or browser.

Deleting a mini removes it from queued plates. Completed plates keep it as a record.

### Links and images

A mini can have several links and images. The cover is the image shown in the catalogue. To add images:

- **From MyMiniFactory:** paste an object link and click "Get images" to add every picture from that listing. This needs a MyMiniFactory API key, entered with the API key button. The key is kept in your browser and only sent to MyMiniFactory.
- **From another website:** enter the web address of the picture.
- **From your device:** paste or upload pictures. These are shrunk and stored in the catalogue file.

To remove several images at once, Shift-click their thumbnails in the form, then click Remove or press the Delete key.

Images from MyMiniFactory and other websites are linked, not copied, so they disappear if the site removes them.

## Develop

Built with React, TypeScript, and Vite. Needs Node.js 22.12 or later.

```
npm install
npm run dev
```

The app runs at http://localhost:5190. Run `npm run build` to type check and build, and `npm run format` to format the code.

Pushes to `main` deploy to GitHub Pages.

## Credits

Creature names, types, and CRs come from:

- `src/monsters.json` (name suggestions): the D&D System Reference Documents 5.1 and 5.2 by Wizards of the Coast LLC (CC-BY-4.0), via [Open5e](https://open5e.com)
- `src/monsterManual2024.json`: the [AideDD](https://www.aidedd.org/monster/) and [Roll20](https://roll20.net/compendium/dnd5e/Rules:Monsters%20by%20Challenge%20Rating?expansion=34653) indexes
- `src/monsterManual2014.json`: the [Wizards of the Coast](https://media.wizards.com/2014/downloads/dnd/MM_MonstersCR.pdf) and [AideDD](https://www.aidedd.org/monster-dnd5/) indexes

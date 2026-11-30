# Matthiew H. Photography

A static portfolio site: no build step, no dependencies.

```
photography-website/
├── index.html        page structure
├── serve.py          runs the site on your computer
├── css/style.css     design: colours, fonts, layout, animations
├── js/content.js     ALL the text and photo captions
├── js/main.js        gallery, filters, photo viewer, scroll animations, enquiry form
├── js/editor.js      the "Edit text" mode
└── images/
    ├── *.jpg         your full-resolution originals (not used by the site)
    └── web/
        ├── *.jpg     2400px copies, shown in the full-screen viewer
        ├── thumbs/   1100px copies, shown in the gallery grid
        └── hero.jpg  the opening image, with the white border trimmed
```

## Viewing it on your computer

```bash
python serve.py
```

Then open http://localhost:8080. (Opening `index.html` directly also works, but the server makes sure you always see your latest edits.)

## Editing the text

**On the page:** click **Edit text** in the bottom-right corner. Every piece of text gets a dotted outline; click one, type, press Enter. Press **Save** (or Ctrl+S).

- In Chrome or Edge, the first save asks where to save: pick `js/content.js` in this folder. Later saves go straight there.
- In other browsers, Save downloads `content.js`; move it into the `js` folder, replacing the old one.
- Wrap words in `*asterisks*` to show them in gold italics, like `Selected *work*`.
- Photo titles, places, dates and camera settings are editable too. Leave one empty to hide it.
- If you close the tab without saving, the next time you open the editor it offers **Restore unsaved edits**.

The Edit text button only appears when the site runs on your own computer. Visitors to the published site never see it.

**In a text editor:** open `js/content.js`. Change the words between the quotes, and keep the quotes and commas. If the page shows "The site text could not be loaded", a quote or comma has gone missing.

## Animations

Every time something scrolls into view (down or back up), it animates: photos develop like prints in a darkroom tray, headings slide up into view, the About photo opens like a shutter and the numbers count up. The opening photo drifts with the scroll, and a thin gold line under the header shows how far down the page you are.

People who have turned on "reduce motion" (Windows: Settings › Accessibility › Visual effects › Animation effects) see the page without these animations. To preview them anyway, add `?motion` to the address: http://localhost:8080/?motion

## Adding a photo

1. Export a JPEG at about 2400px on the long edge into `images/web/`, and a 1100px copy with the same name into `images/web/thumbs/`.
2. In `js/content.js`, add an entry to the `photos` list. The order of the list is the order in the gallery.

```js
{ "file": "MBH03000.jpg", "w": 6000, "h": 4000, "cat": "streets", "title": "Title", "place": "City",
  "date": "July 2026", "tech": "35mm · f/2.8 · 1/250s · ISO 400", "alt": "What the photo shows" },
```

`cat` is one of `people`, `places`, `streets`, `animals` (the names shown on the filter buttons are under `categories`). `w` and `h` only need the right proportions. `alt` describes the photo for screen readers.

## Putting it online

The site is published with GitHub Pages at **https://weihttam.github.io/nekolight.github.io/**, from the repository https://github.com/weihttam/nekolight.github.io.

To publish changes (after editing text, adding photos, and so on), run these in this folder:

```bash
git add -A
git commit -m "Update site"
git push
```

The live site updates about a minute later. Reload with Ctrl+F5 if you still see the old version.

Your full-resolution originals in `images/` and the backups in `images/uploads-*` are never uploaded (see `.gitignore`); only the resized copies in `images/web/` are.

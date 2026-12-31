# Interface studies

Five front-end studies by **Aryan Dahiya**. Each has its own palette, typeface and one interaction worth building the page around. Plain HTML, CSS and JavaScript, with no framework and no build step.

| Study | What it does |
| --- | --- |
| [Record label](record-label/) | A portal hero that opens and closes with scroll position, and a deck of sleeves you throw aside by mouse, touch or keyboard |
| [Hard edges](saas-landing/) | A Neo-Brutalist landing page for a content tool, with push buttons that sink into their shadows and a working dashboard mockup |
| [One night over Hanle](observatory/) | The sky above Hanle, Ladakh on 7 January 2027, calculated from 2,906 catalogue stars and turned by scrolling |
| [Stretch](type-foundry/) | A type specimen where every letter has its own width and weight, and the line always stays full |
| [The Long Steep](tea-house/) | A tea house page coloured by a light-absorption model of the tea as it brews |

![Record label](assets/record-label.webp)

## Run it

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server
```

To publish with GitHub Pages, go to **Settings → Pages** and deploy the `main` branch from the root folder.

## How the main parts work

- **Portal:** panels, image scale, overlay, title size and letter-spacing are all functions of one scroll value, so the hero plays the same in reverse.
- **Night sky:** sidereal time and the Sun's height come from standard low-precision formulas. Stars are placed with a south-facing stereographic projection. Planets are left out.
- **Stretch:** each letter's advance width is measured on a 5 × 5 grid of the design space and interpolated. One scale factor is then solved so the word fills the line.
- **Tea:** colour follows the Beer–Lambert law, with absorption for red, green and blue set per tea by eye.

All five work by keyboard, adapt to phones and respect reduced-motion settings.

## Content and credits

The label's artists, releases and dates, the teas and prices, and the content tool with its figures and quotes, are invented for these studies. The record-label images are 3D renders made for this project.

- Fonts: Syne, Sora, Anek Latin, Anek Devanagari, Anybody and Brygada 1918, all under the SIL Open Font License. A copy sits beside each font.
- Cabinet Grotesk and Satoshi load from [Fontshare](https://www.fontshare.com/), with Schibsted Grotesk and Hanken Grotesk (SIL Open Font License) as local stand-ins.
- Star positions and constellation lines: [d3-celestial](https://github.com/ofrohn/d3-celestial), BSD 3-Clause.

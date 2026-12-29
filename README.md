# Shev Desk Logo

Upload a logo and see it on a felt desk pad: burned into the felt, embossed on a leather tag or printed on a fabric tag. Everything is measured in centimetres. No build step, no server.

**Live: https://nikitashevchik.github.io/shevdesk-logo/**

![The configurator](docs/tool.jpg)

Made by [Shev Desk](https://www.shevdesk.com/business), desk pads from Minsk.

## What it does

- Reads PDF, SVG, PDF-compatible AI, PNG, JPG and WebP. The file stays in the browser.
- Removes a plain background and trims the margins. Multi-page PDFs get a page picker.
- Keeps only a part of the logo if you draw a box around it.
- Drag the logo anywhere, or type the distance to each edge. Arrow keys move it by 1 mm, with Shift by 1 cm.
- A tag near an edge wraps around it. Away from the edge it becomes a sewn patch.
- Dark or light pad, 20–200 × 20–100 cm.
- Saves a PNG sheet with sizes and close-ups for the factory.

The interface is in Russian. Colours are a preview: check burning and tags on a real sample.

## Box

Step 2 is the box for the pad, 42 × 10 × 10 cm.

- Download the dieline as AI or SVG, draw on it at 1:1 and load it back as AI, PDF, SVG or PNG. The sheet size has to stay the same. This is a preview: nothing is sent anywhere.
- Or draw right here: background, text, pictures, brush.
- The box turns in 3D while you edit. Saves a 3D picture and a flat PNG.

## Link parameters

| Param | Values |
|---|---|
| `color` | `dark`, `light` |
| `logo` | address of a logo file that allows CORS |
| `step` | `2` opens the box |
| `embed` | `1` for an iframe: hides the title and reports steps to the parent page |

## Embed

```html
<iframe src="https://nikitashevchik.github.io/shevdesk-logo/?embed=1" allow="clipboard-write; web-share"></iframe>
```

The parent page gets `postMessage({ shevdeskLogo: step })`. Steps: `upload`, `error`, `move`, `burn`, `leather`, `fabric`, `save`, `copy`, `order`, `box`, `box_template`, `box_upload`, `box_error`, `box_edit`, `box_save`. `order` also carries `text` with the sizes. `tilda.js` is the parent side for our own page.

## Run locally

```
python3 -m http.server 8766
```

Then open http://localhost:8766/.

## Licenses

Code: MIT, see LICENSE. Felt photos in `assets/` belong to Shev Desk and are not covered by it. `vendor/` is [PDF.js](https://github.com/mozilla/pdf.js) (Apache 2.0) with its fonts and decoders, licenses are next to the files. It also has [three.js](https://github.com/mrdoob/three.js) (MIT) and the Comfortaa font (OFL).

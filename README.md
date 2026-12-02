# REMIX: opening and main menu

Plain JavaScript and WebGL. No installs.

## Run in VS Code
1. File > Open Folder > `remix-intro`
2. Install the **Live Server** extension
3. Right-click `index.html` > **Open with Live Server**

## Flow
Click to begin > signal line > glass strips > wall spelling REMIX > zoom > menu > Let's go > artworks

## Customise (`js/config.js`)
- `menuTrack`: add your music as `audio/menu.mp3` (use music you have the right to publish)
- `artworks`: give each a `url`, for example `works/one/index.html`
- `shades`, `timeline`, `mouseDepth`

## Files
`js/glass.js` squares and drawing, `js/shaders.js` visuals, `js/audio.js` sound,
`js/main.js` timeline and menu.

## Artwork 01: Neural Falls (`works/neural-falls/`)
Built on a p5.js neural waterfall sketch supplied by the student. Scroll to descend; at the bottom the
particles gather into a ring and the page moves on. Loads p5.js from the internet (cdnjs), so it needs a connection.
Set `NEXT_URL` at the top of `sketch.js` to point at artwork 02 when it exists (it currently returns to the artworks screen).
If the original sketch came from OpenProcessing, credit its artist in your research.

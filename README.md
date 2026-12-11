# Rogy & Rinu — digital invitation

A static site with no build step: `index.html`, `style.css`, `script.js` and `assets/`.

## Deploy to Vercel
1. Push this folder to a GitHub repo, or run `npx vercel` inside it.
2. In Vercel, choose the **Other** framework preset. Leave the build command empty and keep the output directory as `.`.
3. The link-preview tags already point to https://rogy-rinu-wedding.vercel.app. If the domain changes, update the `og:` URLs in `index.html`.

## Run it locally
```
python tools/serve.py
```

## Music
`assets/audio/music.mp3` plays after the guest taps the seal, and loops.
To change the song, replace that file with another MP3 that has the same name.
(`tools/compose.py` generates the original waltz that the site used before, if you ever want it back.)

Photos by amen.weddings.

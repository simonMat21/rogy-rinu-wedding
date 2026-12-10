# Rogy & Rinu — digital invitation

A static site with no build step: `index.html`, `style.css`, `script.js` and `assets/`.

## Deploy to Vercel
1. Push this folder to a GitHub repo, or run `npx vercel` inside it.
2. In Vercel, choose the **Other** framework preset. Leave the build command empty and keep the output directory as `.`.
3. After the first deploy, open `index.html` and change `og:image` to the full URL
   (for example `https://rogy-rinu.vercel.app/assets/img/og.jpg`). WhatsApp needs a full URL to show the photo preview.

## Run it locally
```
python -m http.server 5173
```

## Music
`assets/audio/rogy-rinu-waltz.mp3` is an original waltz in D major (music box, harp, strings).
It is generated from code by `tools/compose.py`, so it uses no samples and has no copyright issues.
To change it, edit the melody in that file, then run:
```
python tools/compose.py waltz.wav
ffmpeg -i waltz.wav -b:a 128k assets/audio/rogy-rinu-waltz.mp3
```

Photos by amen.weddings.

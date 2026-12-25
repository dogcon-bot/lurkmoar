# Lurkmoar

Free automotive utility and DIY repair hub for [lurkmoar.com](https://lurkmoar.com).

Static site. No backend, no paid host. GitHub Pages is enough.

## What is on the site

- Tire and wheel size calculator with platform presets
- Repair walkthroughs with torque specs, part numbers, and checkable steps
- Factory torque lookup
- OEM and aftermarket part catalog
- Daily Bread strip and Grays Harbor garage notes

Walkthroughs, torque rows, parts, and the daily strip live in `data/*.json` so a later update is a data edit, not a rewrite.

## Local preview

JSON files load over HTTP. Opening `index.html` as a file will not work.

```bash
python3 -m http.server 8080
```

Then open `http://127.0.0.1:8080/`.

## GitHub Pages

1. Merge to `main`.
2. Repository Settings → Pages → Deploy from branch `main`, folder `/` (root).
3. Custom domain: `lurkmoar.com` (the `CNAME` file is already in the repo).
4. DNS: point the domain at GitHub Pages (A records for the apex, or CNAME for `www`).

`.nojekyll` keeps Pages from running Jekyll on the asset folders.

## Refresh the Daily Bread strip

Edit `data/news.json`:

- `daily_bread.title`
- `daily_bread.video_id` (the YouTube id)
- `daily_bread.url`
- `items` for Harbor notes

## Add a walkthrough

Copy a job in `data/repairs.json`. Keep `id` unique. Steps can include `torque` and `safety`. Progress is stored in the visitor’s browser under `lurkmoar.repair.<id>`.

## Specs

Numbers follow factory service manuals for the listed chassis. Year, ABS, engine code, and market can change a fastener. Confirm against the FSM for the car in the bay.

# Seeklyra

Find customers, companies and jobs faster and smarter.

Static website — no build step, no dependencies. It will not crash from package or build issues: plain HTML, CSS and JavaScript only.

## Structure

```
index.html
assets/
  css/style.css
  js/app.js
  js/hero-data.js
  img/favicon.svg
```

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000

## Deploy free

- **Vercel:** import this GitHub repo, framework preset "Other", no build command, output directory `.`
- **GitHub Pages:** Settings → Pages → deploy from branch `main`, folder `/ (root)`

## Notes

- Free plan: 10 results/day. Pro plan: ₹499/month, 200 results/day.
- Account, dashboard, profile strength, saved leads and usage currently save in the browser (localStorage). Connect a backend (for example Supabase) before taking real payments or storing real user CVs.
- Search results shown are genuine public listings for the demo categories. Connect a search API/backend for live search across all categories and places.

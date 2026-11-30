# PSYCHE·LAB — Psychological Personality Analyzer

A dark, futuristic **Big Five (OCEAN)** personality analyzer. Pure HTML, CSS and vanilla JavaScript: no build step, no dependencies, no backend. Everything runs in the browser.

## Features

- 50 statements, 10 per domain, 2 facets per domain, with reverse-keyed items and a seeded, trait-interleaved question order
- Keyboard-first flow (`1`–`5` answer, `←` back), autosave and resume
- Animated radar chart (hover tooltips, overlay of the previous report), per-trait cards with facet bars
- Approximate percentiles from an editable reference distribution
- Archetype alignment (11 profiles, nearest in z-score space)
- Response-quality checks: paired-statement consistency, agreement bias, identical streaks, response speed
- Local history (last 20 reports in `localStorage`), compare, delete
- Export: radar PNG, JSON report, print / save as PDF (light theme), copy text summary
- Accessible (ARIA radio group, focus management, reduced-motion support) and responsive

## Project structure

```
index.html     markup and method dialog
style.css      dark / futuristic theme, print styles
data.js        items, traits, norms, archetypes, narrative copy
engine.js      scoring, percentiles, quality checks (also runs in Node)
storage.js     localStorage wrapper
background.js  animated neural-network backdrop
charts.js      radar chart + PNG export
app.js         UI controller
favicon.svg
```

## Run locally

Open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 8080
# then visit http://localhost:8080
```

## Deploy to GitHub Pages

1. Create a repository and push these files to the **root** of the `main` branch.
2. In the repo: **Settings → Pages → Build and deployment → Source: Deploy from a branch**.
3. Choose **main** and **/ (root)**, then **Save**.
4. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

## Customize

- **Questions, facets, archetypes, copy:** edit `data.js`.
- **Norms:** `PSY.NORMS` in `data.js` holds mean/SD per domain on the 0–100 scale. The shipped values are rounded illustrative estimates, not clinical norms. Replace them with your own sample statistics.
- **Quality thresholds:** `quality()` in `engine.js`.
- **Colors and fonts:** CSS variables at the top of `style.css`. Fonts load from Google Fonts. To avoid that request, self-host them and update the `<link>` in `index.html`.
- **Test the engine in Node:**

  ```js
  require('./data.js'); require('./engine.js');
  const order = PSY.Engine.buildOrder(1234);
  ```

## Privacy

No analytics, cookies or server calls. Answers and reports stay in `localStorage` on the visitor's device ("Delete my data" clears them).

## Disclaimer

This is a self-report tool for reflection and education. The statements are original items written in the spirit of public-domain IPIP Big-Five markers and have not been independently validated. It is not a clinical or diagnostic instrument and must not be used for hiring, screening or medical decisions.

## License

MIT. See `LICENSE`.

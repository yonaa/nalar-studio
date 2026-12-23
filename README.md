# Nalar Studio

Build a chain from data to decision, see how sure each step is, and sign off before anything is acted on.

Introduction: https://yonaa.github.io/nalar-studio/

Demo: https://yonaa.github.io/nalar-studio/demo/

**All data is fictional.** The three organisations, their customers, products, visits and every number are invented and generated from fixed seeds.

## What it does

- **Projects:** six worked examples across three organisations. Each one ends in a plain sentence, a confidence figure and a status.
- **Canvas:** thirteen kinds of step (table, clean, filter, join, group, calculate, rank, score, forecast, link two numbers, what if, approval gate, output). Drag cards, link them, and every result updates at once. On a phone the canvas becomes a list.
- **Data library:** nine linked tables, 1,400+ rows, with column meanings, ranges, blanks and repeats.
- **Your own data:** add a CSV or TSV file (up to 5,000 rows, 2 MB). It stays in your browser and is never uploaded. Date columns get a month column, ready to forecast.
- **Organisations and files:** add your own organisation, save a project with its tables as a `.nalar.json` file, and open it in another browser. Files are checked before they are added.
- **Templates:** start a new project from any of the six worked examples.
- **Sign-off:** weak conclusions are held, close ones go to a named person. A sign-off lapses when the data or steps behind it change.
- **Report:** the conclusion, its chart, every step behind it and what lowers confidence.

## How confidence works

It starts at the share of filled, unrepeated cells and is multiplied at each step: rows that found a match, size of the smallest group, forecast error on the last three months, strength of a link, and so on. It is a simple score, not a statistical probability.

## Files

`src/data.js` tables and projects · `src/engine.js` all calculations · `src/app.js` interface · `src/*.css` style

```sh
./build.sh                                   # makes demo/index.html, one file, no dependencies
JSDOM_PATH=/path/to/jsdom node smoke.js      # 131 checks
```

Work is kept in the browser only (localStorage). Font: Libre Franklin, SIL Open Font License.

## Spacing

Comfort or Compact, in the same menu as the theme. Compact is the default with a mouse on a wide window; touch screens start on Comfort and phones always use it. Test: `node smoke-density.js`.

# MyFamilyTree

Static modular Family Tree web app built with pure HTML, CSS, and Vanilla JavaScript.

## Run
1. Serve this folder with any local static server.
2. Open `index.html` from that server.

Example (if you have Python):
`python -m http.server 5500`
Then open: `http://localhost:5500`

## Project Structure
- `index.html`: semantic layout + UI containers
- `styles.css`: responsive flowchart-like tree UI
- `app.js`: app bootstrap and event wiring
- `data/family.json`: family data source
- `components/`: modular JS logic
  - `state.js`: central state store
  - `dataService.js`: load/normalize/link helpers
  - `treeRenderer.js`: recursive tree render engine
  - `memberCard.js`: reusable member card component
  - `utils.js`: shared helpers

## Data Model Notes
Each member uses a flexible node schema:

```json
{
  "id": "unique-id",
  "name": "string",
  "relationship": "string",
  "description": "string",
  "image": "url",
  "contact": {
    "phone": "",
    "email": ""
  },
  "children": [],
  "parents": [],
  "spouses": []
}
```

`parents` and `spouses` are optional extensions to support upward links and multi-spouse scenarios.

## How To Update Members
- Edit `data/family.json` manually.
- Refresh the browser page to load changes.
- Keep links consistent:
  - If A is parent of B, ensure `A.children` includes `B.id` and `B.parents` includes `A.id`.
  - Spouse links should be mutual in both `spouses` arrays.

The app auto-normalizes links at load time.

## Features Included
- Flowchart-style recursive tree rendering with unlimited depth
- Upward and downward expand/collapse per node
- Card UI with image, name, relationship, description, and contact
- Search highlighting
- Click node to highlight lineage path to ancestors
- Mobile responsive layout

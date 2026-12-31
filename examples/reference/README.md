# reference

The reference of Pinto21 as a web site, written in Pinto21 with the `web` package.

    p21c build main.p21 -o build/reference
    ./build/reference

Then open <http://127.0.0.1:8080>. Run it from this folder: it reads `data/`, `views/` and `public/`.

| Variable | Starts as | |
|---|---|---|
| `HOST` | `127.0.0.1` | `0.0.0.0` to accept other machines |
| `PORT` | `8080` | |
| `REFERENCE` | `data/reference.json` | the guide to show |

`data/reference.json` is a copy of the file that `p21doc build docs/reference` writes in the language
repository. To show a new version of the guide, copy it again, or point `REFERENCE` at it, and restart.

| Folder | What it does |
|---|---|
| `content` | reads the guide |
| `markup` | Markdown to HTML, and the colours of the code |
| `finder` | the search |
| `pages` | builds every page when the program starts, and answers requests |
| `views`, `public` | templates, styles, scripts and logo |

The pages work without JavaScript; it adds the quick search (`/` or Ctrl+K), the copy buttons and the
light and dark switch. Nothing is loaded from other sites.

Tests: `sh tests/run.sh`. Needs Pinto21 1.8.

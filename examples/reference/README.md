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

The guide is not written here. `p21doc` makes it, in the language repository, from the texts of the
chapters and from the compiled packages. The site looks at the file every second and shows a new
version without a restart; if the new file has a mistake, the last good version stays.

Beside the language, the site shows the documentation of packages: any package with a
`docs/module.json`, the file `p21doc build <package>` writes. It reads the ones installed in
`~/.p21/modules`, the newest version of each, or the folders in `MODULES`, separated by `:`.

In the language repository, `make guide` starts this site on the guide and the `modules` folder of that
repository, and builds each one again whenever its texts or its code change. `data/reference.json` is only a copy, for who
has this repository alone; `make docs` updates it.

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

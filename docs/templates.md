---
title: Templates
order: 4
---
Templates follow Mustache: they show data and have no logic. Data is a `json.Value`;
from a struct, `x.toObject()`.

| Tag | Result |
|---|---|
| `{{name}}` | the value, with HTML escaped |
| `{{{html}}}` or `{{& html}}` | the value as it is; only for HTML you trust |
| `{{#items}}...{{/items}}` | once per element; or once when the value is true or an object |
| `{{^items}}...{{/items}}` | when the value is false, empty or missing |
| `{{> menu}}` | another template, with the same data |
| `{{.}}` | the current value; `{{user.name}}` reads inside objects |
| `{{! note}}` | nothing |

## Views

The templates of a folder. The template `home` is the file `home.html`.

- `dir` — the folder.

## Templates

A folder of templates, each read once.

- `Reload` — reads the files again at every render, for development.
- `Layout` — a template around every page, which appears in its `{{{content}}}`. Empty for none.

```p21
views.Layout = "base"
c.HTML(200, views.Render("home", data))
```

## Templates.Render

The page as text, inside the layout. Errors have the kind `template`.

- `name` — the template.
- `data` — the data, also available in the layout.

## Templates.Fragment

The same without the layout, for parts of a page or e-mails.

- `name` — the template.
- `data` — the data.

## Compile

Reads a template from text instead of a file.

- `text` — the template.

```p21
greeting := web.Compile("Hello, {{name}}")
@views.RenderNodes(greeting, data)
```

## Node

A piece of a compiled template.

## Templates.RenderNodes

Renders a template from `Compile`. The folder provides those named in `{{> }}`.

- `nodes` — the compiled template.
- `data` — the data.

## Escape

Escapes the characters with a meaning in HTML.

- `s` — the text.

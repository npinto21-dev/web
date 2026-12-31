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

### Example: A folder with one page

The file is `views/home.html`.

```p21
use p21.json
use p21@npinto21-dev/web@v0

func main() {
    views := web.Views("views")
    data := json.Object()
    data.Set("name", json.Str("Brigitte"))
    @views.Render("home", data)
}
```

```sh
mkdir views
printf '<h1>Hello, {{name}}</h1>' > views/home.html
p21c run main.p21
```

```output
<h1>Hello, Brigitte</h1>
```

## Templates

A folder of templates, each read once.

- `Reload` — reads the files again at every render, for development.
- `Layout` — a template around every page, which appears in its `{{{content}}}`. Empty for none.

### Example: The same frame around every page

The page goes in the place of `{{{content}}}`. Set `Reload` while you write the templates, to see the changes without a restart.

```p21
use p21.json
use p21@npinto21-dev/web@v0

func main() {
    views := web.Views("views")
    views.Layout = "base"
    views.Reload = true
    data := json.Object()
    data.Set("title", json.Str("Shop"))
    @views.Render("home", data)
    @views.Render("about", data)
}
```

```sh
mkdir views
printf '<title>{{title}}</title>{{{content}}}' > views/base.html
printf '<p>pen, ink</p>' > views/home.html
printf '<p>since 1921</p>' > views/about.html
p21c run main.p21
```

```output
<title>Shop</title><p>pen, ink</p>
<title>Shop</title><p>since 1921</p>
```

## Templates.Render

The page as text, inside the layout. Errors have the kind `template`.

- `name` — the template.
- `data` — the data, also available in the layout.

### Example: A page with a list

`{{^items}}` is what appears when the list is empty.

```p21
use p21.json
use p21.server
use p21@npinto21-dev/web@v0

func main() {
    app := web.New()
    views := web.Views("views")
    app.Get("/", func(c: *server.Ctx) {
        items := json.Array()
        for (name in c.Query) { items.Push(json.Str(name)) }
        data := json.Object()
        data.Set("items", items)
        c.HTML(200, views.Render("list", data))
    })
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
mkdir views
printf '<ul>{{#items}}<li>{{.}}</li>{{/items}}</ul>{{^items}}nothing yet{{/items}}' > views/list.html
p21c run main.p21 &
curl -s -w '\n' 'localhost:8080/?pen=1&ink=1'
curl -s -w '\n' localhost:8080/
```

```output
<ul><li>pen</li><li>ink</li></ul>
<ul></ul>nothing yet
```

## Templates.Fragment

The same without the layout, for parts of a page or e-mails.

- `name` — the template.
- `data` — the data.

### Example: The text of an email

The layout has the menu of the site, which does not belong in an email.

```p21
use p21.json
use p21@npinto21-dev/web@v0

func main() {
    views := web.Views("views")
    views.Layout = "base"
    data := json.Object()
    data.Set("order", json.Int(7))
    @views.Render("sent", data)
    @views.Fragment("sent", data)
}
```

```sh
mkdir views
printf '<nav>menu</nav>{{{content}}}' > views/base.html
printf 'Order {{order}} is on its way.' > views/sent.html
p21c run main.p21
```

```output
<nav>menu</nav>Order 7 is on its way.
Order 7 is on its way.
```

## Compile

Reads a template from text instead of a file.

- `text` — the template.

### Example: A template inside the program

Read it once, and use it many times.

```p21
use p21.json
use p21@npinto21-dev/web@v0

func main() {
    views := web.Views("views")
    greeting := web.Compile("Hello, {{name}}!")
    for (name in ["Brigitte", "Nuno", "<b>Paulo</b>"]) {
        data := json.Object()
        data.Set("name", json.Str(name))
        @views.RenderNodes(greeting, data)
    }
}
```

```output
Hello, Brigitte!
Hello, Nuno!
Hello, &lt;b&gt;Paulo&lt;/b&gt;!
```

## Node

A piece of a compiled template.

### Example: Keeping several templates in a map

`Compile` gives the pieces of the template.

```p21
use p21.json
use p21@npinto21-dev/web@v0

func main() {
    views := web.Views("views")
    texts : map[string]web.Node[] = {"pt": web.Compile("Olá, {{name}}"), "en": web.Compile("Hello, {{name}}")}
    data := json.Object()
    data.Set("name", json.Str("Vicente"))
    @views.RenderNodes(texts["pt"], data)
    @views.RenderNodes(texts["en"], data)
}
```

```output
Olá, Vicente
Hello, Vicente
```

## Templates.RenderNodes

Renders a template from `Compile`. The folder provides those named in `{{> }}`.

- `nodes` — the compiled template.
- `data` — the data.

### Example: Using a file inside a text

`{{> sign}}` is read from the folder.

```p21
use p21.json
use p21@npinto21-dev/web@v0

func main() {
    views := web.Views("views")
    @views.RenderNodes(web.Compile("See you soon.\n{{> sign}}"), json.Object())
}
```

```sh
mkdir views
printf 'The shop' > views/sign.html
p21c run main.p21
```

```output
See you soon.
The shop
```

## Escape

Escapes the characters with a meaning in HTML.

- `s` — the text.

### Example: Showing what a visitor wrote

Templates do this by themselves. Use it only when you build HTML without one.

```p21
use p21@npinto21-dev/web@v0

func main() {
    comment := "<script>alert(1)</script>"
    @("<p>" + web.Escape(comment) + "</p>")
}
```

```output
<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>
```

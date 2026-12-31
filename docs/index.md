---
title: Getting started
order: 1
---
`web` adds to `p21.server` what a web application needs. Handlers keep receiving the
`server.Ctx` of the standard library.

Add the import, then run `p21c mod tidy .` to download the package and pin its
version in `p21.lock`.

```p21
use p21.server
use p21.json
use p21@npinto21-dev/web@v0

func main() {
    views := web.Views("views")
    app := web.New()
    app.Use(web.Logger(func(line: string) { @line }))
    app.Static("/public", "public")
    app.Get("/", func(c: *server.Ctx) {
        data := json.Object()
        data.Set("name", json.Str("Brigitte"))
        c.HTML(200, views.Render("home", data))
    })
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

## Validating a form or a JSON body

`p21.validate`, in the standard library, checks a request against the annotations of a type.

```p21
use p21.server
use p21.validate

type SignUp { Name: string @require @max(40), Email: string @require @email }

func sign_up(c: *server.Ctx) {
    b := validate.Bind(c, metaof(SignUp))
    if (not b.Ok()) {
        c.JSON(422, b.Problem())
        return
    }
    user := fromObject(SignUp, b.Value)
    c.Text(201, user.Name)
}
```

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

```sh
mkdir views public
printf '<h1>Hello, {{name}}</h1>' > views/home.html
echo 'h1 { color: brown }' > public/site.css
p21c run main.p21 &
curl -s -w '\n' localhost:8080/
curl -s localhost:8080/public/site.css
```

```output
<h1>Hello, Brigitte</h1>
h1 { color: brown }
```

The examples of this documentation are complete. To try one, save it as `main.p21` in an empty folder and run
`p21c mod tidy .` once. Then use the commands below it, or `p21c run main.p21` when there are none. A line that ends in `&` leaves the program running: wait for it to start before the next line, and
stop it with `kill %1`.

## Validating a form or a JSON body

`p21.validate`, in the standard library, checks a request against the annotations of a type.

```p21
use p21.server
use p21.validate
use p21@npinto21-dev/web@v0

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

func main() {
    app := web.New()
    app.Post("/users", sign_up)
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
curl -s -w ' %{http_code}\n' localhost:8080/users -d 'Name=Brigitte&Email=brigitte@example.com'
curl -s -w ' %{http_code}\n' localhost:8080/users -d 'Name=Nuno&Email=nuno'
```

```output
Brigitte 201
{"errors":{"Email":"Email must be an email address"}} 422
```

---
title: Application and routes
order: 2
---
## New

Creates an application.

### Example: The smallest application

One route, and the server.

```p21
use p21.server
use p21@npinto21-dev/web@v0

func main() {
    app := web.New()
    app.Get("/", func(c: *server.Ctx) { c.Text(200, "hello") })
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
curl -s -w '\n' localhost:8080/
```

```output
hello
```

## App

An application.

- `Srv` — the `server.Server` underneath, for its settings: `Workers`, `MaxBody`, `HTTP2`, `Log` and others.

### Example: Limiting the size of what is sent

The settings of the server are in `Srv`. Above the limit, the answer is 413.

```p21
use p21.server
use p21@npinto21-dev/web@v0

func main() {
    app := web.New()
    app.Srv.MaxBody = 10
    app.Post("/", func(c: *server.Ctx) { c.Text(200, "accepted") })
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
curl -s -w ' %{http_code}\n' -d 'short' localhost:8080/
curl -s -o /dev/null -w '%{http_code}\n' -d 'much longer than ten' localhost:8080/
```

```output
accepted 200
413
```

## App.Get, App.Post, App.Put, App.Patch, App.Delete

Register a route.

- `p` — the path. `:name` matches one segment, read with `c.Param("name")`.
- `h` — the handler.

### Example: A list of names

The list is kept in memory. A path that does not exist gives 404, and a method that is not there 405.

```p21
use p21.str
use p21.server
use p21@npinto21-dev/web@v0

names := ["Nuno"]

func main() {
    app := web.New()
    app.Get("/names", func(c: *server.Ctx) { c.Text(200, str.Join(names, ", ")) })
    app.Post("/names", func(c: *server.Ctx) {
        names.push(c.Form("name"))
        c.Text(201, $"number %1", len(names) - 1)
    })
    app.Put("/names/:n", func(c: *server.Ctx) {
        n, err := str.ToInt(c.Param("n"))
        if (err != null or n < 0 or n >= len(names)) {
            c.Text(404, "no such name")
            return
        }
        names[n] = c.Form("name")
        c.Text(200, "changed")
    })
    app.Patch("/names", func(c: *server.Ctx) {
        for (i, name in names) { names[i] = str.Upper(name) }
        c.Text(200, "in capitals")
    })
    app.Delete("/names", func(c: *server.Ctx) {
        names = []
        c.Text(200, "empty")
    })
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
call() { curl -s -w ' %{http_code}\n' "$@"; }
call localhost:8080/names
call localhost:8080/names -d 'name=Paulo'
call -X PUT localhost:8080/names/0 -d 'name=Brigitte'
call -X PUT localhost:8080/names/9 -d 'name=Manuel'
call -X PATCH localhost:8080/names
call localhost:8080/names
call -X DELETE localhost:8080/names
```

```output
Nuno 200
number 1 201
changed 200
no such name 404
in capitals 200
BRIGITTE, PAULO 200
empty 200
```

## App.Use

Adds a middleware to every request, also those without a route. They run in the order they were added.

- `mw` — receives the request and the function that continues. Without calling it, the request ends there.

### Example: A header in every answer

It also applies to pages that do not exist.

```p21
use p21.server
use p21@npinto21-dev/web@v0

func main() {
    app := web.New()
    app.Use(func(c: *server.Ctx, next: func()) {
        c.SetHeader("X-Frame-Options", "DENY")
        next()
    })
    app.Get("/", func(c: *server.Ctx) { c.Text(200, "hello") })
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
for path in / /nothing; do
    curl -s -i localhost:8080$path | tr -d '\r' | grep -iE '^(HTTP|x-frame)'
done
```

```output
HTTP/1.1 200 OK
x-frame-options: DENY
HTTP/1.1 404 Not Found
x-frame-options: DENY
```

## App.Static

Serves the files of a folder.

- `prefix` — the start of the path, such as `/public`.
- `dir` — the folder. Nothing outside it is served.

### Example: Serving a style sheet

Only what is inside the folder is served.

```p21
use p21.server
use p21@npinto21-dev/web@v0

func main() {
    app := web.New()
    app.Static("/public", "public")
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
mkdir public
echo 'body { color: brown }' > public/site.css
p21c run main.p21 &
curl -s localhost:8080/public/site.css
curl -s -o /dev/null -w '%{http_code}\n' --path-as-is localhost:8080/public/../main.p21
```

```output
body { color: brown }
404
```

## App.Group, Group.Group

Create a group of routes. A group inside another inherits its prefix and its middleware.

- `prefix` — the start of the path of every route in the group.

### Example: An API with versions

The inner group joins its prefix to the one outside.

```p21
use p21.server
use p21@npinto21-dev/web@v0

func main() {
    app := web.New()
    api := app.Group("/api")
    v1 := api.Group("/v1")
    v1.Get("/price", func(c: *server.Ctx) { c.Text(200, "3") })
    v2 := api.Group("/v2")
    v2.Get("/price", func(c: *server.Ctx) { c.Text(200, "3.00 EUR") })
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
curl -s -w '\n' localhost:8080/api/v1/price
curl -s -w '\n' localhost:8080/api/v2/price
```

```output
3
3.00 EUR
```

## Group

Routes with a common prefix and middleware.

### Example: Giving a group to a function

Each part of the application registers its own routes.

```p21
use p21.server
use p21@npinto21-dev/web@v0

func order_routes(g: *web.Group) {
    g.Get("/:id", func(c: *server.Ctx) { c.Text(200, "order " + c.Param("id")) })
}

func main() {
    app := web.New()
    orders := app.Group("/orders")
    order_routes(&orders)
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
curl -s -w '\n' localhost:8080/orders/7
```

```output
order 7
```

## Group.Use

Adds a middleware to the group. It applies to the routes registered afterwards, so add
it first; those of the application run before.

- `mw` — receives the request and the function that continues.

### Example: A key for one part of the site

The page outside the group stays open.

```p21
use p21.server
use p21@npinto21-dev/web@v0

func main() {
    app := web.New()
    app.Get("/", func(c: *server.Ctx) { c.Text(200, "open") })
    admin := app.Group("/admin")
    admin.Use(func(c: *server.Ctx, next: func()) {
        if (c.Header("x-key") == "42") { next() } else { c.Text(401, "a key is needed") }
    })
    admin.Get("/users", func(c: *server.Ctx) { c.Text(200, "Brigitte, Nuno") })
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
curl -s -w ' %{http_code}\n' localhost:8080/
curl -s -w ' %{http_code}\n' localhost:8080/admin/users
curl -s -w ' %{http_code}\n' -H 'x-key: 42' localhost:8080/admin/users
```

```output
open 200
a key is needed 401
Brigitte, Nuno 200
```

## Group.Get, Group.Post, Group.Put, Group.Patch, Group.Delete

Register a route in the group.

- `p` — the path after the prefix; empty for the prefix itself.
- `h` — the handler.

### Example: The same path, two methods

An empty path is the prefix itself.

```p21
use p21.server
use p21@npinto21-dev/web@v0

products := 0

func main() {
    app := web.New()
    cart := app.Group("/cart")
    cart.Get("", func(c: *server.Ctx) { c.Text(200, $"%products products") })
    cart.Post("", func(c: *server.Ctx) {
        products++
        c.Text(201, "added")
    })
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
curl -s -w ' %{http_code}\n' localhost:8080/cart
curl -s -w ' %{http_code}\n' -X POST localhost:8080/cart
curl -s -w ' %{http_code}\n' localhost:8080/cart
```

```output
0 products 200
added 201
1 products 200
```

## App.Listen

Opens the port and returns its number.

- `host` — the address: `127.0.0.1` for this machine only, `0.0.0.0` for every network.
- `port` — the port; 0 chooses a free one.

### Example: A program that asks itself

With the port 0, tests can run at the same time without fighting for one.

```p21
use p21.http
use p21.server
use p21@npinto21-dev/web@v0

func main() {
    app := web.New()
    app.Get("/", func(c: *server.Ctx) { c.Text(200, "hello") })
    port := app.Listen("127.0.0.1", 0)
    running := spawn(func() { app.Run() })
    @http.Get($"http://127.0.0.1:%port/").Body#string
    app.Stop()
    await(running)
}
```

```output
hello
```

## App.ListenTLS

The same, with HTTPS.

- `host` — the address.
- `port` — the port.
- `cert` — file with the certificate, in PEM.
- `key` — file with the private key, in PEM.

### Example: HTTPS on your own computer

The certificate is made here and nobody trusts it, so `curl` needs `--cacert`.

```p21
use p21.server
use p21@npinto21-dev/web@v0

func main() {
    app := web.New()
    app.Get("/", func(c: *server.Ctx) { c.Text(200, "encrypted") })
    app.ListenTLS("127.0.0.1", 8080, "cert.pem", "key.pem")
    app.Run()
}
```

```sh
openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 1 \
    -subj /CN=localhost -addext subjectAltName=DNS:localhost 2> openssl.log
p21c run main.p21 &
curl -s -w '\n' --cacert cert.pem https://localhost:8080/
```

```output
encrypted
```

## App.Run

Serves until `Stop`, SIGTERM or SIGINT, and ends the requests in progress.

### Example: Doing something at the end

`Run` returns after SIGTERM, when the requests in progress have ended.

```p21
use p21.server
use p21@npinto21-dev/web@v0

func main() {
    app := web.New()
    app.Get("/", func(c: *server.Ctx) { c.Text(200, "hello") })
    app.Listen("127.0.0.1", 8080)
    app.Run()
    @"goodbye"
}
```

```sh
p21c run main.p21 > app.log &
APP=$!
curl -s -w '\n' localhost:8080/
kill -TERM $APP
sleep 1
cat app.log
```

```output
hello
goodbye
```

## App.Stop

Stops the server.

### Example: Closing at the request of a visitor

The answer still arrives. Then `Run` ends, and the program too.

```p21
use p21.server
use p21@npinto21-dev/web@v0

func main() {
    app := web.New()
    app.Post("/stop", func(c: *server.Ctx) {
        c.Text(200, "closing")
        app.Stop()
    })
    app.Listen("127.0.0.1", 8080)
    app.Run()
    @"closed"
}
```

```sh
p21c run main.p21 > app.log &
curl -s -w '\n' -X POST localhost:8080/stop
sleep 1
cat app.log
```

```output
closing
closed
```

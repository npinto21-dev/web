---
title: Middleware and sessions
order: 3
---
## Logger

A middleware that writes one line per request, such as `GET /items 200 3ms`.

- `log` — receives the line.

### Example: The requests in the terminal

Give it any function that receives text. Here, `@` writes it.

```p21
use p21.server
use p21@npinto21-dev/web@v0

func main() {
    app := web.New()
    app.Use(web.Logger(func(line: string) { @line }))
    app.Get("/items", func(c: *server.Ctx) { c.Text(200, "pen, ink") })
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 > app.log &
curl -s -o /dev/null localhost:8080/items
curl -s -o /dev/null localhost:8080/nothing
sleep 1
grep GET app.log
```

```output
GET /items 200 ...ms
GET /nothing 404 ...ms
```

## CORS

A middleware that lets pages of another origin call the application, and answers the
preflight requests.

- `origin` — the origin, such as `https://app.example.com`, or `*` for any.

### Example: Seeing what the browser asks first

Before some requests, the browser sends an `OPTIONS` to ask for permission.

```p21
use p21.server
use p21@npinto21-dev/web@v0

func main() {
    app := web.New()
    app.Use(web.CORS("https://app.example.com"))
    app.Get("/", func(c: *server.Ctx) { c.Text(200, "hello") })
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
curl -s -i -X OPTIONS -H 'origin: https://app.example.com' localhost:8080/ | tr -d '\r' | grep -i '^access-control-allow-origin'
```

```output
access-control-allow-origin: https://app.example.com
```

## Login

Starts a session: a signed token in the cookie `p21s`, out of reach of the scripts of
the page, and only over HTTPS when the request came that way. Check the password before.

- `c` — the request.
- `secret` — signs the token. Use at least 32 random bytes, outside the code.
- `user` — the identifier of the user.
- `hours` — how long the session lasts.

### Example: Entering with a password

`curl` keeps the cookie in a file, as a browser would. In a real application the password is compared with a hash, and the secret comes from outside the code.

```p21
use p21.server
use p21@npinto21-dev/web@v0

const SECRET := "at least 32 random characters, please"

func main() {
    app := web.New()
    app.Post("/login", func(c: *server.Ctx) {
        if (c.Form("password") != "tea") {
            c.Text(403, "wrong password")
            return
        }
        web.Login(c, SECRET, c.Form("user"), 8)
        c.Redirect(303, "/")
    })
    app.Get("/", func(c: *server.Ctx) { c.Text(200, "[" + web.User(c, SECRET) + "]") })

    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
curl -s -w ' %{http_code}\n' -d 'user=brigitte&password=milk' localhost:8080/login
curl -s -w '%{http_code}\n' -c cookies.txt -d 'user=brigitte&password=tea' localhost:8080/login
curl -s -w '\n' -b cookies.txt localhost:8080/
```

```output
wrong password 403
303
[brigitte]
```

## Logout

Removes the cookie. The server keeps no sessions, so a copied token remains valid until
it expires; changing the secret ends all of them.

- `c` — the request.

### Example: Leaving

After `/logout`, the browser no longer has the cookie.

```p21
use p21.server
use p21@npinto21-dev/web@v0

const SECRET := "at least 32 random characters, please"

func main() {
    app := web.New()
    app.Post("/login", func(c: *server.Ctx) { web.Login(c, SECRET, "nuno", 8) })
    app.Post("/logout", func(c: *server.Ctx) { web.Logout(c) })
    app.Get("/", func(c: *server.Ctx) { c.Text(200, "[" + web.User(c, SECRET) + "]") })

    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
curl -s -c cookies.txt -X POST localhost:8080/login
curl -s -w '\n' -b cookies.txt localhost:8080/
curl -s -b cookies.txt -c cookies.txt -X POST localhost:8080/logout
curl -s -w '\n' -b cookies.txt localhost:8080/
```

```output
[nuno]
[]
```

## User

The user of the session, or an empty text without a valid one.

- `c` — the request.
- `secret` — the same as in `Login`.

### Example: A greeting for who is known

A cookie written by hand is not accepted: the signature is wrong.

```p21
use p21.server
use p21@npinto21-dev/web@v0

const SECRET := "at least 32 random characters, please"

func main() {
    app := web.New()
    app.Post("/login", func(c: *server.Ctx) { web.Login(c, SECRET, "guilherme", 8) })
    app.Get("/", func(c: *server.Ctx) {
        user := web.User(c, SECRET)
        if (user == "") { user = "stranger" }
        c.Text(200, "hello, " + user)
    })
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
curl -s -w '\n' localhost:8080/
curl -s -w '\n' -H 'cookie: p21s=guilherme' localhost:8080/
curl -s -c cookies.txt -X POST localhost:8080/login
curl -s -w '\n' -b cookies.txt localhost:8080/
```

```output
hello, stranger
hello, stranger
hello, guilherme
```

## Session

A middleware that requires a session. The user is in `c.Values["user"]`.

- `secret` — the same as in `Login`.
- `login` — where to send who has no session. Requests that accept JSON receive a 401, as do all when it is empty.

The cookie is `SameSite=Lax`, which stops forms of other sites in current browsers.
There is no separate CSRF token.

### Example: Pages only for who has entered

A browser is sent to `/login`. A program that asks for JSON receives 401.

```p21
use p21.server
use p21@npinto21-dev/web@v0

const SECRET := "at least 32 random characters, please"

func main() {
    app := web.New()
    app.Post("/login", func(c: *server.Ctx) { web.Login(c, SECRET, "brigitte", 8) })
    private := app.Group("/account")
    private.Use(web.Session(SECRET, "/login"))
    private.Get("", func(c: *server.Ctx) { c.Text(200, "the account of " + c.Values["user"]) })
    app.Listen("127.0.0.1", 8080)
    app.Run()
}
```

```sh
p21c run main.p21 &
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' localhost:8080/account
curl -s -o /dev/null -w '%{http_code}\n' -H 'accept: application/json' localhost:8080/account
curl -s -c cookies.txt -X POST localhost:8080/login
curl -s -w '\n' -b cookies.txt localhost:8080/account
```

```output
303 http://localhost:8080/login
401
the account of brigitte
```

---
title: Middleware and sessions
order: 3
---
## Logger

A middleware that writes one line per request, such as `GET /items 200 3ms`.

- `log` — receives the line.

## CORS

A middleware that lets pages of another origin call the application, and answers the
preflight requests.

- `origin` — the origin, such as `https://app.example.com`, or `*` for any.

```p21
app.Use(web.CORS("https://app.example.com"))
```

## Login

Starts a session: a signed token in the cookie `p21s`, out of reach of the scripts of
the page, and only over HTTPS when the request came that way. Check the password before.

- `c` — the request.
- `secret` — signs the token. Use at least 32 random bytes, outside the code.
- `user` — the identifier of the user.
- `hours` — how long the session lasts.

```p21
if (c.Form("password") == "") {
    c.Text(403, "wrong password")
    return
}
web.Login(c, secret, c.Form("user"), 8)
c.Redirect(303, "/")
```

## Logout

Removes the cookie. The server keeps no sessions, so a copied token remains valid until
it expires; changing the secret ends all of them.

- `c` — the request.

## User

The user of the session, or an empty text without a valid one.

- `c` — the request.
- `secret` — the same as in `Login`.

## Session

A middleware that requires a session. The user is in `c.Values["user"]`.

- `secret` — the same as in `Login`.
- `login` — where to send who has no session. Requests that accept JSON receive a 401, as do all when it is empty.

The cookie is `SameSite=Lax`, which stops forms of other sites in current browsers.
There is no separate CSRF token.

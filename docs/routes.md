---
title: Application and routes
order: 2
---
## New

Creates an application.

## App

An application.

- `Srv` — the `server.Server` underneath, for its settings: `Workers`, `MaxBody`, `HTTP2`, `Log` and others.

## App.Get, App.Post, App.Put, App.Patch, App.Delete

Register a route.

- `p` — the path. `:name` matches one segment, read with `c.Param("name")`.
- `h` — the handler.

```p21
app.Get("/items/:id", func(c: *server.Ctx) { c.Text(200, c.Param("id")) })
```

## App.Use

Adds a middleware to every request, also those without a route. They run in the order they were added.

- `mw` — receives the request and the function that continues. Without calling it, the request ends there.

```p21
app.Use(func(c: *server.Ctx, next: func()) {
    c.SetHeader("X-Frame-Options", "DENY")
    next()
})
```

## App.Static

Serves the files of a folder.

- `prefix` — the start of the path, such as `/public`.
- `dir` — the folder. Nothing outside it is served.

## App.Group, Group.Group

Create a group of routes. A group inside another inherits its prefix and its middleware.

- `prefix` — the start of the path of every route in the group.

```p21
admin := app.Group("/admin")
admin.Use(web.Session(secret, "/login"))
admin.Get("/users", home)
```

## Group

Routes with a common prefix and middleware.

## Group.Use

Adds a middleware to the group. It applies to the routes registered afterwards, so add
it first; those of the application run before.

- `mw` — receives the request and the function that continues.

## Group.Get, Group.Post, Group.Put, Group.Patch, Group.Delete

Register a route in the group.

- `p` — the path after the prefix; empty for the prefix itself.
- `h` — the handler.

## App.Listen

Opens the port and returns its number.

- `host` — the address: `127.0.0.1` for this machine only, `0.0.0.0` for every network.
- `port` — the port; 0 chooses a free one.

## App.ListenTLS

The same, with HTTPS.

- `host` — the address.
- `port` — the port.
- `cert` — file with the certificate, in PEM.
- `key` — file with the private key, in PEM.

## App.Run

Serves until `Stop`, SIGTERM or SIGINT, and ends the requests in progress.

## App.Stop

Stops the server.

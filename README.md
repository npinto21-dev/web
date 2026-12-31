# web

A small layer over `p21.server` for web applications in Pinto21: groups of routes with
their own middleware, sessions in a cookie, CORS, and HTML templates that escape by default.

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

`p21c mod tidy .` downloads the package and pins its version. For an API of a
microservice, with tokens and telemetry, see the package `micro`.

- [Getting started](docs/index.md)
- [Full reference](docs/reference.md)
- [Changelog](CHANGELOG.md)

`tests/run.sh` runs the tests.

## Example

The site of the language reference is made with this package. It is in the repository of Pinto21, in
`docs/site`, with templates, static files, search, caching and security headers.

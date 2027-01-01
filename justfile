# Task runner. Run `just` to list the recipes. The `ci-*` recipes are what GitHub Actions runs.

set windows-shell := ["powershell.exe", "-NoLogo", "-NoProfile", "-NonInteractive", "-Command"]

[private]
default:
    @just --list --unsorted

# install the @rbxts packages that the tests link into their projects
[group("dev")]
setup:
    npm ci --prefix tools/test-packages --no-audit --no-fund

# build rbxtsc into target/measure, without the slow link step of a release
[group("dev")]
build:
    cargo build --profile measure --bin rbxtsc

# run the tests, optionally filtered, e.g. `just test watch`. Needs cargo-nextest (https://nexte.st)
[group("dev")]
test *filter:
    cargo nextest run --workspace --cargo-profile measure {{ filter }}

# run roblox-ts's own tests with rbxtsc, at the commit we are level with or at another, e.g. `master`. Needs rojo and lune
[group("dev")]
test-roblox-ts ref="": build
    node tools/roblox-ts-tests.mjs {{ ref }}

# compare what small programs do with roblox-ts and JavaScript, e.g. `just compare --only switch`. Needs lune
[group("dev")]
compare *args: build
    node tools/compare/compare.mjs {{ args }}

# find dead links in the texts
[group("dev")]
links:
    node tools/links.mjs

# format the code
[group("dev")]
format:
    cargo fmt --all

# run every check of a pull request
[group("ci")]
ci: links ci-format ci-lint setup ci-test

[group("ci")]
ci-format:
    cargo fmt --all --check

[group("ci")]
ci-lint:
    cargo clippy --workspace --all-targets --profile measure --locked -- -D warnings

[group("ci")]
ci-test:
    cargo nextest run --workspace --cargo-profile measure --locked
    cargo test --workspace --profile measure --locked --doc

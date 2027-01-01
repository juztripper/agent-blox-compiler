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

# run roblox-ts's own tests with rbxtsc, at the commit we are level with or at another, e.g. `master`. Needs Rojo and Lune 0.8.8
[group("dev")]
test-roblox-ts ref="": build
    node tools/roblox-ts-tests.mjs {{ ref }}

# compare what small programs do with roblox-ts and JavaScript, e.g. `just compare --only switch`. Needs Lune 0.10.5 or newer
[group("dev")]
compare *args: build
    node tools/compare/compare.mjs {{ args }}

# find dead links in the texts
[group("dev")]
links:
    node tools/links.mjs

# write the licenses of others that go with our programs, after a change of Cargo.lock
[group("dev")]
licenses:
    node tools/licenses.mjs

# format the code
[group("dev")]
format:
    cargo fmt --all

# the checks that need neither Rojo nor Lune. GitHub also runs `just test-roblox-ts` and `just compare`
[group("ci")]
ci: links ci-format ci-lint ci-licenses setup ci-test

[group("ci")]
ci-format:
    cargo fmt --all --check

[group("ci")]
ci-lint:
    cargo clippy --workspace --all-targets --profile measure --locked -- -D warnings

[group("ci")]
ci-licenses:
    node tools/licenses.mjs --check

[group("ci")]
ci-test:
    cargo nextest run --workspace --cargo-profile measure --locked
    cargo test --workspace --profile measure --locked --doc

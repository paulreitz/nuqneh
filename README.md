# Nuqneh!

[![pnpm](https://img.shields.io/badge/maintained%20with-pnpm-cc00ff.svg?style=for-the-badge&logo=pnpm)](https://pnpm.io/)

A command palette component for [SolidJS](https://www.solidjs.com/) - built from scratch rather than wrapping an existing fuzzy-matching library. Matching and ranking are both custom: a dynamic-programming scoring algorithm (word-boundary and contiguity bonuses layered on top of fuzzy subsequence matching) feeds a bounded priority queue for efficient top-K ranking, with usage history blended in for recency-aware sorting.

## What "Nuqneh!" means

"Nuqneh!" is a standard Klingon greeting that translate to "What do you want?".

## Screenshots

**Main page**

![nuqneh demo — main page](./images/nuqneh-index.png)

**Command palette open**

![nuqneh demo — command palette open](./images/nuqneh-search1.png)

**Command palette open with a query**

![nuqneh demo — command palette with a query typed in](./images/nuqneh-search2.png)

## Getting started

Requires [pnpm](https://pnpm.io/).

```bash
# install dependencies
pnpm install

# run the demo app locally
pnpm dev

# build the library for distribution
pnpm build

# run the test suite
pnpm test
```

`pnpm dev` launches the `dev/` demo app (the one pictured above) at `http://localhost:3000` — open it and press `Ctrl+K` (or click the search bar) to try the palette against 100,000 generated commands.

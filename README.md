# Handy Tools Hub

A collection of small tools in one web app, built with React, TypeScript, Tailwind CSS, shadcn/ui and React Router.

| Route                 | Tool                                                        |
| --------------------- | ----------------------------------------------------------- |
| `/simple-text-diff`   | [Simple Text Diff](apps/web/src/tools/simple-text-diff)           |
| `/password-generator` | [Password Generator](apps/web/src/tools/password-generator)       |
| `/xfa-extractor`      | [XFA PDF Extractor](apps/web/src/tools/xfa-extractor)             |

The password generator, simple text diff, and XFA extractor run entirely in the browser.

## Getting started

Requires Node.js 22.22 or newer.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests
npm run build    # type-check and build into apps/web/dist
```

## Structure

This is an npm workspaces monorepo. A backend (Express or NestJS) can be added later as `apps/api`.

```
apps/web/src/
├── components/ui/   shadcn/ui components
├── hooks/  lib/     shared code
├── layouts/         header, navigation, theme toggle
├── pages/           home and not-found
└── tools/
    ├── registry.ts  list of tools; drives routes, navigation and the home page
    └── <tool>/      page.tsx plus the tool's own components and logic
```

## Adding a tool

1. Create `apps/web/src/tools/<name>/page.tsx` with a default-exported component.
2. Add an entry to `apps/web/src/tools/registry.ts`.

## Deployment

The app uses browser-history routing, so the host must serve `index.html` for unknown paths. Otherwise, opening or refreshing a tool's URL returns a 404. The build assumes it's served from the root of a domain.

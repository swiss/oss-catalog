# OSS Catalog – Client

Web Client for OSS Catalog, based on [Astro](https://astro.build).

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                    | Action                                           |
|:---------------------------| :----------------------------------------------- |
| `pnpm install`             | Installs dependencies                            |
| `pnpm run dev`             | Starts local dev server at `localhost:4321`      |
| `pnpm run build`           | Build your production site to `./dist/`          |
| `pnpm run preview`         | Preview your build locally, before deploying     |
| `pnpm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `pnpm run astro -- --help` | Get help using the Astro CLI                     |

## CD Bund
The client's styling is based on the [Design System for the Swiss Confederation](https://github.com/swiss/designsystem) 🇨🇭.


## Organisations
The client application contains a filter that allows the software to be filtered by organisation. The organisations are loaded from `src/data/organisations.json`, which is copied from the [Public Code Editor](https://github.com/swiss/publiccode-editor/tree/cd-bund/src/app/data/README.md).

By default, a software card shows the Swiss flag for federal organisations and the cantonal flag for cantons and municipalities. To show an organisation's own flag or logo instead, add the image to `src/images` and map the organisation's URI to it in `src/utils/organisationLogos.ts`. Don't add it to `organisations.json`, the sync overwrites that file.

Prefer flags (without a shield): logos and coats of arms need the organisation's permission, see Art. 8 and 10 of the [Coat of Arms Protection Act](https://www.fedlex.admin.ch/eli/cc/2015/613/de).

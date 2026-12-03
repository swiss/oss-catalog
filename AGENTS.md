# AGENTS.md

## Product

- The Swiss Opensource Catalog is a web application that allows users to discover open source projects created by the Swiss Confederation or Cantons.
- it is based on the publiccode.yml standard: https://github.com/publiccodeyml/publiccode.yml

## UI / Design system

- All UI follows the Swiss Federal design system (CSS bundled as `client/public/cd-bund-*.css`).
- Before building a UI element, check whether the design system has a component for it and copy its markup/classes from the source: https://github.com/swiss/designsystem/tree/main/app/components/ch/components (the Storybook docs at https://swiss.github.io/designsystem/ are JS-rendered and can't be fetched).
- Use Tailwind only for layout glue the design system doesn't cover; don't restyle design-system components.

## Approach

- Think before acting. Read existing files before writing code.
- Be concise in output but thorough in reasoning.
- Prefer editing over rewriting whole files.
- Do not re-read files you have already read unless the file may have changed.
- Test your code before declaring done.
- No sycophantic openers or closing fluff.
- Keep solutions simple and direct. No over-engineering.
- If unsure: say so. Never guess or invent file paths.
- User instructions always override this file.

## Efficiency

- Read before writing. Understand the problem before coding.
- No redundant file reads. Read each file once.
- One focused coding pass. Avoid write-delete-rewrite cycles.
- Test once, fix if needed, verify once. No unnecessary iterations.
- Budget: 50 tool calls maximum. Work efficiently.

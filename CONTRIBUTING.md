# Contributing

Thank you for helping to improve the Open Source Software Catalogue.

## Add your software to the catalogue

Add a `publiccode.yml` to the root of your repository. You can create one with the [publiccode editor](https://www.opensource.admin.ch/de/editor). The catalogue picks up repositories of the organisations listed in [swiss/index](https://github.com/swiss/index/blob/main/README.md). If your organisation is missing there, add it to that list.

## Report a bug or suggest a feature

Open an [issue](https://github.com/swiss/oss-catalog/issues) and describe what you expected and what happened. To report a security issue, follow [SECURITY.md](SECURITY.md) instead.

## Contribute code

1. Fork the repository and create a branch from `main`.
2. Set up the project as described in the [README](README.md#usage).
3. Make your change. UI must follow the [Swiss Federal design system](https://github.com/swiss/designsystem).
4. Run the checks for the client:

   ```bash
   pnpm scope:client test
   pnpm scope:client typecheck
   ```

5. Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages, e.g. `feat: …` or `fix: …`.
6. Open a pull request against `main`.

## Code of conduct

This project follows our [Code of Conduct](CODE_OF_CONDUCT.md).

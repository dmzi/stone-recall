# Stone Recall

Memory training for Go players: memorize a small position, then rebuild it from memory.
Based on an exercise by Jonas Welticke (Go Magic).

The app runs in the browser, can be installed and works offline. All data stays on the device.

**Play: https://dmzi.github.io/stone-recall/**

Available in 12 languages. To add one, see `src/i18n/languages.ts`.

## Development

```sh
npm install
npm run dev      # development server
npm test         # tests
npm run build    # type check and production build in dist/
npm run preview  # serve the production build, including offline support
```

Limits and defaults are in `src/config.ts`.

## Deployment

`.github/workflows/deploy.yml` tests and publishes every push to `main`.
In the GitHub repository, set Settings → Pages → Source to "GitHub Actions" once.

## License

[MIT + NO CLAUDE License (MITNC-1.0)](LICENSE), a source-available license.

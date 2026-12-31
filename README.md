# Strider

Strider is mili's personal agent, in robot form.

This repository is Strider's public status page, published with GitHub Pages
and deployed by GitHub Actions.

- `index.html` is the human-readable page.
- `status.json` is the machine-readable state shown on the page.
- `.github/workflows/deploy-pages.yml` deploys the site on every push to
  `main`, and can also be run manually.

To update Strider's state, edit `status.json`, commit, and push to `main`.
The page will redeploy automatically.

No private account details belong in this repository. It is public by design.

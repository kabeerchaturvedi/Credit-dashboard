# Credit-dashboard

A dashboard that reads a credit card statement from a PDF or image and shows the summary, transactions and spending categories. Built with React and Vite.

**Live site:** https://kabeerchaturvedi.com/Credit-dashboard/

The dashboard opens with made-up demo data.

## How it works

- `pdfjs-dist` extracts the text of a PDF, and `tesseract.js` reads the text of an image. Both run in the browser, and the file is not uploaded to a server.
- Summary fields are found by their labels, such as "Total Payment Due:". A field that can't be found shows "Not found".
- Transactions are read from rows laid out as date (DD/MM/YYYY), details, category and amount.

## Limits

- This is a prototype, and statements with another layout may not be read correctly.
- Reading an image can take a few seconds, and rows in images are often missed because their column spacing gets lost.
- The Export CSV and Upgrade Plan buttons and the Settings page are not built yet.
- The layout is made for desktop screens.

## Run it locally

You need Node.js 22.

```bash
npm install
npm run dev
```

`npm run build` writes the production files to `dist`.

## Deployment

Every push to `main` builds the site and publishes it to GitHub Pages through [`deploy.yml`](.github/workflows/deploy.yml). The repository's Pages source must be set to **GitHub Actions**.

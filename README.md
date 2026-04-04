# React Receipt / Snapshot Reader Dashboard

This is a React + Vite application that extracts text from uploaded PDF or image files and groups the extracted lines into categories like `Zomato`, `Swiggy`, and `Offline merchants`.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Run the development server:

   ```bash
   npm run dev
   ```

3. Open the local URL shown by Vite in your browser.

## How it works

- Select a PDF or an image file.
- PDF text is extracted with `pdfjs-dist`.
- Image text is extracted with `tesseract.js`.
- Extracted lines are categorized by keyword matching.
- The dashboard shows summary counts and section details.

## Notes

- `tesseract.js` performs OCR in the browser, so image extraction may take a few seconds.
- This is a prototype; category matching is keyword-based and can be enhanced later.

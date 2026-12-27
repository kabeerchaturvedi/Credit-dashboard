import { useMemo, useState } from "react";
import { createWorker } from "tesseract.js";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.js", import.meta.url).toString();

// Made-up demo data.
const sampleTransactions = [
  {
    date: "01/01/2030",
    merchant: "DEMO GROCERY STORE, SAMPLE CITY",
    category: "GROCERIES",
    amount: "1,200.00 Dr",
  },
  {
    date: "02/01/2030",
    merchant: "EXAMPLE STREAMING, SAMPLE CITY",
    category: "ENTERTAINMENT",
    amount: "500.00 Dr",
  },
  {
    date: "03/01/2030",
    merchant: "PLACEHOLDER CAFE, SAMPLE CITY",
    category: "RESTAURANTS",
    amount: "300.00 Dr",
  },
  {
    date: "05/01/2030",
    merchant: "DEMO FUEL STATION, SAMPLE CITY",
    category: "FUEL",
    amount: "1,000.00 Dr",
  },
  {
    date: "06/01/2030",
    merchant: "DEMO FUEL CASHBACK",
    category: "CASHBACK",
    amount: "10.00 Cr",
  },
  {
    date: "08/01/2030",
    merchant: "EXAMPLE CLOTHING CO, TEST TOWN",
    category: "CLOTH STORES",
    amount: "2,000.00 Dr",
  },
  {
    date: "10/01/2030",
    merchant: "DEMO PAYMENT RECEIVED - REF 0000000000",
    category: "PAYMENT",
    amount: "10,000.00 Cr",
  },
  {
    date: "12/01/2030",
    merchant: "SAMPLE PIZZA PLACE, TEST TOWN",
    category: "RESTAURANTS",
    amount: "800.00 Dr",
  },
  {
    date: "14/01/2030",
    merchant: "PLACEHOLDER AIRLINES, TEST TOWN",
    category: "TRAVEL",
    amount: "5,000.00 Dr",
  },
  {
    date: "16/01/2030",
    merchant: "DEMO GROCERY STORE, SAMPLE CITY",
    category: "GROCERIES",
    amount: "900.00 Dr",
  },
  {
    date: "18/01/2030",
    merchant: "EXAMPLE FURNITURE, TEST TOWN",
    category: "HOME FURNISHING",
    amount: "3,000.00 Dr",
  },
  {
    date: "20/01/2030",
    merchant: "PLACEHOLDER CAFE, SAMPLE CITY",
    category: "RESTAURANTS",
    amount: "400.00 Dr",
  },
  {
    date: "22/01/2030",
    merchant: "EXAMPLE BOOKSHOP, SAMPLE CITY",
    category: "MISCELLANEOUS",
    amount: "600.00 Dr",
  },
  {
    date: "25/01/2030",
    merchant: "SAMPLE DINER, SAMPLE CITY",
    category: "RESTAURANTS",
    amount: "700.00 Dr",
  },
];

const SAMPLE_PAYMENT_SUMMARY = {
  totalPaymentDue: "16,390.00 Dr",
  minimumPaymentDue: "500.00 Dr",
  statementPeriod: "01/01/2030 - 31/01/2030",
  paymentDueDate: "20/02/2030",
  statementGenerationDate: "31/01/2030",
  creditCardNumber: "0000 00** **** 0000 (demo)",
  creditLimit: "100,000.00",
  availableCreditLimit: "83,610.00",
  availableCashLimit: "0.00",
  previousBalance: "10,000.00 Dr",
  payments: "10,000.00",
  credits: "10.00",
  purchase: "16,400.00",
  cashAdvance: "0.00",
  otherDebitCharges: "0.00",
};

const parseAmountValue = (value) => {
  if (!value) return null;
  const sign = /Cr/i.test(value) ? -1 : /Dr/i.test(value) ? 1 : 1;
  const cleaned = value.replace(/[^0-9.,-]/g, "").replace(/,/g, "");
  const number = parseFloat(cleaned);
  return Number.isFinite(number) ? number * sign : null;
};

const parseTransactionLines = (text) => {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\s{2,}/g, " | "))
    .filter(Boolean);

  return lines
    .map((line) => {
      const parts = line
        .split("|")
        .map((part) => part.trim())
        .filter(Boolean);
      if (parts.length < 3) return null;

      const dateMatch = parts[0].match(/\d{1,2}\/\d{1,2}\/\d{4}/);
      if (!dateMatch) return null;

      const amount = parts[parts.length - 1];
      const category = parts[parts.length - 2] || "";
      const merchant = parts.slice(1, parts.length - 2).join(" ");

      return {
        date: dateMatch[0],
        merchant: merchant || parts.slice(1, parts.length - 1).join(" "),
        category,
        amount,
      };
    })
    .filter(Boolean);
};

const findSummaryField = (lines, label) => {
  const match = lines.find((line) => new RegExp(label, "i").test(line));
  if (!match) return null;
  const value = match
    .split(/:\s*|\s{2,}/)
    .slice(1)
    .join(" ")
    .trim();
  return value || null;
};

const NOT_FOUND = "Not found";

const parseStatementSummary = (text) => {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return {
    totalPaymentDue: findSummaryField(lines, "Total Payment Due") || NOT_FOUND,
    minimumPaymentDue: findSummaryField(lines, "Minimum Payment Due") || NOT_FOUND,
    statementPeriod: findSummaryField(lines, "Statement Period") || NOT_FOUND,
    paymentDueDate: findSummaryField(lines, "Payment Due Date") || NOT_FOUND,
    statementGenerationDate:
      findSummaryField(lines, "Statement Generation Date") || NOT_FOUND,
    creditCardNumber: findSummaryField(lines, "Credit Card Number") || NOT_FOUND,
    creditLimit: findSummaryField(lines, "(?<!Available )Credit Limit") || NOT_FOUND,
    availableCreditLimit:
      findSummaryField(lines, "Available Credit Limit") || NOT_FOUND,
    availableCashLimit: findSummaryField(lines, "Available Cash Limit") || NOT_FOUND,
    previousBalance: findSummaryField(lines, "Previous Balance") || NOT_FOUND,
    payments: findSummaryField(lines, "Payments") || NOT_FOUND,
    credits: findSummaryField(lines, "Credits") || NOT_FOUND,
    purchase: findSummaryField(lines, "Purchase") || NOT_FOUND,
    cashAdvance: findSummaryField(lines, "Cash Advance") || NOT_FOUND,
    otherDebitCharges: findSummaryField(lines, "Other Debit") || NOT_FOUND,
  };
};

// Rebuild the visual lines of a page. Wide gaps become double spaces, which the
// transaction parser reads as column breaks.
const itemsToLines = (items) => {
  const rows = [];
  items
    .filter((item) => item.str.trim())
    .forEach((item) => {
      const [x, y] = [item.transform[4], item.transform[5]];
      let row = rows.find((candidate) => Math.abs(candidate.y - y) < 3);
      if (!row) {
        row = { y, cells: [] };
        rows.push(row);
      }
      row.cells.push({ x, end: x + item.width, text: item.str.trim(), size: item.height || 10 });
    });

  return rows
    .sort((a, b) => b.y - a.y)
    .map(({ cells }) =>
      cells
        .sort((a, b) => a.x - b.x)
        .reduce((line, cell, index) => {
          if (index === 0) return cell.text;
          const gap = cell.x - cells[index - 1].end;
          return `${line}${gap > cell.size ? "  " : " "}${cell.text}`;
        }, ""),
    );
};

const extractPdfText = async (file) => {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = "";

  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    fullText += `${itemsToLines(content.items).join("\n")}\n`;
  }

  return fullText.trim();
};

const extractImageText = async (file) => {
  const worker = await createWorker({ logger: () => {} });
  await worker.load();
  await worker.loadLanguage("eng");
  await worker.initialize("eng");

  const { data } = await worker.recognize(file);
  await worker.terminate();
  return data.text.trim();
};

function App() {
  const [file, setFile] = useState(null);
  const [extracting, setExtracting] = useState(false);
  const [rawText, setRawText] = useState("");
  const [paymentSummary, setPaymentSummary] = useState(SAMPLE_PAYMENT_SUMMARY);
  const [transactions, setTransactions] = useState(sampleTransactions);
  const [error, setError] = useState("");

  const transactionTotals = useMemo(() => {
    const summary = { debit: 0, credit: 0 };
    transactions.forEach((tx) => {
      const value = parseAmountValue(tx.amount);
      if (value == null) return;
      if (value >= 0) summary.debit += value;
      else summary.credit += -value;
    });
    return summary;
  }, [transactions]);

  const [activePage, setActivePage] = useState("Dashboard");

  const navItems = [
    { label: "Dashboard", icon: "dashboard" },
    { label: "Transactions", icon: "receipt_long" },
    { label: "Categories", icon: "category" },
    { label: "Reports", icon: "bar_chart" },
    { label: "Settings", icon: "settings" },
  ];

  const categoryCounts = useMemo(() => {
    const counts = {};
    transactions.forEach((tx) => {
      counts[tx.category] = (counts[tx.category] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
  }, [transactions]);

  const totalTransactions = transactions.length;

  const handleFileChange = async (event) => {
    const selected = event.target.files?.[0] ?? null;
    setError("");
    setRawText("");
    setFile(selected);

    if (!selected) return;

    setExtracting(true);
    try {
      let text = "";
      const mime = selected.type;
      if (mime === "application/pdf") {
        text = await extractPdfText(selected);
      } else if (mime.startsWith("image/")) {
        text = await extractImageText(selected);
      } else {
        throw new Error("Unsupported file type. Please upload a PDF or image.");
      }

      if (!text) {
        throw new Error("No text could be extracted from the file.");
      }

      setRawText(text);
      setPaymentSummary(parseStatementSummary(text));
      const parsed = parseTransactionLines(text);
      setTransactions(parsed);
      setActivePage("Transactions");
    } catch (err) {
      setError(err.message || "Extraction failed.");
      setTransactions(sampleTransactions);
      setPaymentSummary(SAMPLE_PAYMENT_SUMMARY);
    } finally {
      setExtracting(false);
    }
  };

  const renderDashboard = () => (
    <>
      <section className="grid grid-cols-1 xl:grid-cols-[1.4fr_0.6fr] gap-6 mb-8">
        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/10">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="text-xs font-semibold text-secondary uppercase tracking-widest">Payment Summary</p>
              <h2 className="text-xl font-bold text-on-surface mt-2">Statement overview</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl bg-white p-4 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider text-secondary">Total Due</p>
                <p className="mt-2 text-lg font-bold">{paymentSummary.totalPaymentDue}</p>
              </div>
              <div className="rounded-2xl bg-white p-4 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider text-secondary">Min. Due</p>
                <p className="mt-2 text-lg font-bold">{paymentSummary.minimumPaymentDue}</p>
              </div>
              <div className="rounded-2xl bg-white p-4 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider text-secondary">Due Date</p>
                <p className="mt-2 text-lg font-bold">{paymentSummary.paymentDueDate}</p>
              </div>
              <div className="rounded-2xl bg-white p-4 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider text-secondary">Generated</p>
                <p className="mt-2 text-lg font-bold">{paymentSummary.statementGenerationDate}</p>
              </div>
            </div>
          </div>
          <div className="mt-6 grid gap-3 lg:grid-cols-2">
            <div className="rounded-2xl bg-white p-4 border border-slate-200">
              <p className="text-[10px] uppercase tracking-wider text-secondary">Card Number</p>
              <p className="mt-2 text-sm font-bold">{paymentSummary.creditCardNumber}</p>
            </div>
            <div className="rounded-2xl bg-white p-4 border border-slate-200">
              <p className="text-[10px] uppercase tracking-wider text-secondary">Credit Limit</p>
              <p className="mt-2 text-sm font-bold">{paymentSummary.creditLimit}</p>
            </div>
            <div className="rounded-2xl bg-white p-4 border border-slate-200">
              <p className="text-[10px] uppercase tracking-wider text-secondary">Available Credit</p>
              <p className="mt-2 text-sm font-bold">{paymentSummary.availableCreditLimit}</p>
            </div>
            <div className="rounded-2xl bg-white p-4 border border-slate-200">
              <p className="text-[10px] uppercase tracking-wider text-secondary">Available Cash</p>
              <p className="mt-2 text-sm font-bold">{paymentSummary.availableCashLimit}</p>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/10">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest">Upload image</p>
          <h3 className="mt-3 text-lg font-bold text-on-surface">Scan your statement</h3>
          <p className="mt-2 text-sm text-secondary">
            Upload a statement image and the dashboard will attempt to extract the summary and transactions.
          </p>
          <label className="mt-6 block rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-center cursor-pointer hover:border-primary transition-colors">
            <input type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFileChange} />
            <span className="text-sm font-semibold text-on-surface">Choose file</span>
            <p className="mt-2 text-xs text-secondary">PNG, JPG, JPEG, TIFF, or PDF</p>
          </label>
          {extracting && <p className="mt-4 text-sm text-primary">Extracting text from uploaded file...</p>}
          {error && <p className="mt-4 text-sm text-error">{error}</p>}
          <div className="mt-8 rounded-2xl bg-slate-100 p-4 text-sm text-secondary">
            <p className="font-semibold text-slate-700">{file && !error ? "Your file is loaded" : "Demo data loaded"}</p>
            <p className="mt-2">{file && !error
                ? "Fields the reader could not recognise are marked Not found."
                : "These figures are made up. Upload a statement to replace them; files are read in your browser."}</p>
          </div>
        </div>
      </section>

      <section className="mb-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant/10">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-6">Statement period</p>
          <p className="text-sm text-secondary">{paymentSummary.statementPeriod}</p>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant/10">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-6">Previous balance</p>
          <p className="text-sm font-bold text-on-surface">{paymentSummary.previousBalance}</p>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant/10">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-6">Credits / payments</p>
          <p className="text-sm text-on-surface">
            {paymentSummary.payments} Cr / {paymentSummary.credits} Cr
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/10 p-6">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-3">Transactions loaded</p>
          <p className="text-3xl font-bold text-on-surface">{totalTransactions}</p>
          <p className="mt-2 text-sm text-secondary">transactions are available for analysis.</p>
        </div>
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/10 p-6">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-3">Top category</p>
          <p className="text-3xl font-bold text-on-surface">{categoryCounts[0]?.category || "N/A"}</p>
          <p className="mt-2 text-sm text-secondary">{categoryCounts[0]?.count || 0} records</p>
        </div>
      </section>
    </>
  );

  const renderTransactions = () => (
    <>
      <div className="mb-8 ml-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-on-surface mb-1">Transactions</h1>
        <p className="text-secondary">Review every transaction from the current statement.</p>
      </div>

      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/10 overflow-hidden mb-8">
        <div className="p-6 border-b border-outline-variant/10 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-on-surface">Transaction ledger</h4>
            <p className="text-xs text-secondary">Detailed transaction history from your loaded statement.</p>
          </div>
          <button className="text-xs font-bold text-primary flex items-center gap-1 hover:underline">
            Export CSV <span className="material-symbols-outlined text-[14px]">download</span>
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low/50">
              <tr>
                <th className="px-6 py-4 text-[10px] font-black text-secondary uppercase tracking-widest">Date</th>
                <th className="px-6 py-4 text-[10px] font-black text-secondary uppercase tracking-widest">
                  Transaction Details
                </th>
                <th className="px-6 py-4 text-[10px] font-black text-secondary uppercase tracking-widest">Category</th>
                <th className="px-6 py-4 text-[10px] font-black text-secondary uppercase tracking-widest text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {transactions.map((tx, index) => (
                <tr
                  key={`${tx.date}-${tx.merchant}-${index}`}
                  className="hover:bg-slate-50/50 transition-colors cursor-pointer group"
                >
                  <td className="px-6 py-4 text-xs font-medium text-secondary">{tx.date}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]">receipt_long</span>
                      </div>
                      <span className="text-sm font-bold text-on-surface">{tx.merchant}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-primary-container text-on-primary-container">
                      {tx.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-sm font-bold tabular-nums">{tx.amount}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-12">
        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant/10">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-6">Total debit</p>
          <p className="text-2xl font-bold text-on-surface">{transactionTotals.debit.toFixed(2)}</p>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant/10">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-6">Total credit</p>
          <p className="text-2xl font-bold text-on-surface">{transactionTotals.credit.toFixed(2)}</p>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant/10">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-6">Net movement</p>
          <p className="text-2xl font-bold text-on-surface">
            {(transactionTotals.debit - transactionTotals.credit).toFixed(2)}
          </p>
        </div>
      </section>
    </>
  );

  const renderCategories = () => (
    <>
      <div className="mb-8 ml-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-on-surface mb-1">Categories</h1>
        <p className="text-secondary">Explore your spending by category with counts and share breakdowns.</p>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 mb-8">
        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/10">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-4">Category count</p>
          <p className="text-3xl font-bold text-on-surface">{categoryCounts.length}</p>
          <p className="mt-2 text-sm text-secondary">Distinct merchant categories extracted.</p>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/10">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-4">Top category</p>
          <p className="text-3xl font-bold text-on-surface">{categoryCounts[0]?.category || "N/A"}</p>
          <p className="mt-2 text-sm text-secondary">{categoryCounts[0]?.count || 0} transactions.</p>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/10">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-4">Total transactions</p>
          <p className="text-3xl font-bold text-on-surface">{totalTransactions}</p>
          <p className="mt-2 text-sm text-secondary">All loaded transaction records.</p>
        </div>
      </section>

      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/10 overflow-hidden">
        <div className="p-6 border-b border-outline-variant/10">
          <h4 className="text-sm font-bold text-on-surface">Category breakdown</h4>
        </div>
        <div className="p-6 space-y-4">
          {categoryCounts.map((category) => (
            <div key={category.category} className="rounded-2xl bg-white p-4 border border-slate-200">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-on-surface">{category.category}</p>
                  <p className="text-xs text-secondary">{category.count} transactions</p>
                </div>
                <span className="text-sm font-bold text-primary">
                  {Math.round((category.count / totalTransactions) * 100)}%
                </span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.round((category.count / totalTransactions) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );

  const renderReports = () => (
    <>
      <div className="mb-8 ml-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-on-surface mb-1">Reports</h1>
        <p className="text-secondary">Insights generated from the latest statement and transaction data.</p>
      </div>

      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">
        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/10">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-4">Spend velocity</p>
          <p className="text-3xl font-bold text-on-surface">
            {(transactionTotals.debit - transactionTotals.credit).toFixed(2)}
          </p>
          <p className="mt-2 text-sm text-secondary">Net statement flow across transactions.</p>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/10">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-4">Top category share</p>
          <p className="text-3xl font-bold text-on-surface">{categoryCounts[0]?.category || "N/A"}</p>
          <p className="mt-2 text-sm text-secondary">Leading spending category from your statement.</p>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/10">
          <p className="text-xs font-semibold text-secondary uppercase tracking-widest mb-4">Average value</p>
          <p className="text-3xl font-bold text-on-surface">
            {(transactionTotals.debit / Math.max(totalTransactions, 1)).toFixed(2)}
          </p>
          <p className="mt-2 text-sm text-secondary">Average debit transaction amount.</p>
        </div>
      </section>

      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/10 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h4 className="text-sm font-bold text-on-surface">Spending distribution</h4>
            <p className="text-xs text-secondary">Visual summary by category.</p>
          </div>
          <span className="text-xs font-semibold text-primary">Updated now</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {categoryCounts.slice(0, 4).map((category) => (
            <div key={category.category} className="rounded-2xl bg-white p-4 border border-slate-200">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-on-surface">{category.category}</p>
                <span className="text-xs font-bold text-secondary">
                  {Math.round((category.count / totalTransactions) * 100)}%
                </span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.round((category.count / totalTransactions) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );

  return (
    <div className="min-h-screen bg-background text-on-surface selection:bg-primary-container selection:text-on-primary-container">
      <header className="bg-white/80 backdrop-blur-md text-sm font-medium tracking-tight flex justify-between items-center px-8 h-16 fixed top-0 w-full z-50 border-b border-slate-200/50">
        <div className="flex items-center gap-8">
          <span className="text-xl font-bold tracking-tighter text-slate-900">The Fluid Analyst</span>
          <nav className="hidden md:flex items-center gap-4">
            {navItems.slice(0, 4).map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setActivePage(item.label)}
                className={`h-16 flex items-center gap-2 px-3 rounded-md transition-colors ${
                  activePage === item.label
                    ? "text-blue-600 border-b-2 border-blue-600 font-semibold"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <span className="material-symbols-outlined text-base">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center bg-slate-100 rounded-lg px-3 py-1.5 gap-2 text-slate-600">
            <span className="material-symbols-outlined text-[18px]">calendar_today</span>
            <span className="text-xs">{paymentSummary.statementPeriod}</span>
          </div>
          <button className="p-2 text-slate-500 hover:bg-slate-50 rounded-full transition-colors">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <div className="flex items-center gap-3 pl-2 border-l border-slate-200">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-on-surface">Kabeer Chaturvedi</p>
              <p className="text-[10px] text-secondary">Premium Analyst</p>
            </div>
            <div className="w-8 h-8 rounded-full border border-surface-variant bg-slate-200" />
          </div>
        </div>
      </header>

      <aside className="fixed left-0 top-0 h-full flex flex-col p-4 pt-20 bg-slate-50 w-64 border-r border-slate-200/50 z-40">
        <div className="mb-8 px-2 flex items-center gap-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white">
            <span className="material-symbols-outlined">analytics</span>
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 leading-tight">Analyst Pro</h2>
            <p className="text-[10px] text-slate-500 font-medium">Enterprise Tier</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setActivePage(item.label)}
              className={`w-full text-left flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                activePage === item.label ? "text-blue-600 bg-blue-50" : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="mt-auto p-4 bg-primary/5 rounded-xl border border-primary/10">
          <p className="text-[11px] font-bold text-primary uppercase tracking-wider mb-1">Storage Used</p>
          <div className="w-full bg-slate-200 h-1.5 rounded-full mb-3">
            <div className="bg-primary h-1.5 rounded-full" style={{ width: "75%" }} />
          </div>
          <button className="w-full py-2 bg-primary text-white text-xs font-bold rounded-lg hover:bg-primary-dim transition-colors">
            Upgrade Plan
          </button>
        </div>
      </aside>

      <main className="ml-64 pt-20 p-8 min-h-screen">
        {activePage === "Dashboard" && renderDashboard()}
        {activePage === "Transactions" && renderTransactions()}
        {activePage === "Categories" && renderCategories()}
        {activePage === "Reports" && renderReports()}
        {activePage === "Settings" && (
          <div className="mb-8 ml-4">
            <h1 className="text-3xl font-extrabold tracking-tight text-on-surface mb-1">Settings</h1>
            <p className="text-secondary">This area will contain personalization and app configuration options.</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;

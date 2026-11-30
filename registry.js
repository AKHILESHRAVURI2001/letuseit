/*
 * letuseit — the tools list the home page reads.
 * One entry per project folder in this repo. index.html renders it automatically.
 * (External website links live in links/links.js, not here.)
 *
 *   name        short title shown on the card
 *   path        folder name with a trailing slash, e.g. "json-formatter/"
 *   category    one heading the card is grouped under, e.g. "Finance", "Dev", "Text"
 *               Reuse an existing category before inventing a new one. Title Case.
 *   description one plain sentence: what it does
 *   tags        2–4 short lowercase words; shown on the card and as filter chips
 */
window.LETUSEIT_TOOLS = [
    { name: "Groww Charges Calculator", path: "growwcalculationcharges/", category: "Finance", description: "Brokerage, taxes and net profit for NSE delivery trades on Groww.", tags: ["stocks", "brokerage", "groww"] },
    { name: "Markdown Editor", path: "markdown-editor/", category: "Text", description: "Write Markdown with live preview; keep several files and export as MD or HTML.", tags: ["markdown", "editor", "notes"], icon: "text" },
    { name: "Info & Storage", path: "info-storage/", category: "Productivity", description: "Keep your own sections of notes and details with custom fields, all in your browser.", tags: ["notes", "organizer", "storage"], icon: "other" },
];

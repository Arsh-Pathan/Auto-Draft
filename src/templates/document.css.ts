export const DOCUMENT_CSS = `
  @page {
    size: A4 portrait;
    margin: 15mm 16mm 16mm 16mm;
  }

  * { box-sizing: border-box; }

  html, body {
    margin: 0;
    padding: 0;
    color: #000000;
    font-family: Arial, "Helvetica Neue", Helvetica, sans-serif;
    font-size: 10.5pt;
    line-height: 1.42;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  @media screen {
    body {
      background: #f1f5f9;
      padding: 20px 12px 40px;
    }
    .sheet {
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto;
      background: #ffffff;
      padding: 15mm 16mm 16mm 16mm;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.14);
      border-radius: 2px;
    }
  }

  @media print {
    body {
      background: #ffffff;
      padding: 0;
    }
    .sheet {
      width: 100%;
      margin: 0;
      padding: 0;
      box-shadow: none;
    }
  }

  /* ── Official 4-Row Masthead Table (matches all 7 DOCX templates) ── */
  table.masthead {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    margin-bottom: 18pt;
  }
  table.masthead td {
    border: 1px solid #000000;
    padding: 4pt 6pt;
    text-align: center;
    vertical-align: middle;
    font-family: Arial, sans-serif;
    font-size: 9.5pt;
    line-height: 1.25;
  }
  table.masthead td.logo-cell {
    padding: 4pt;
    vertical-align: middle;
  }
  table.masthead img.dpes-logo {
    max-width: 100%;
    max-height: 62px;
    height: auto;
    display: block;
    margin: 0 auto;
  }
  table.masthead img.naac-logo {
    max-width: 100%;
    max-height: 62px;
    height: auto;
    display: block;
    margin: 0 auto;
  }
  .masthead-society {
    color: #cc4125;
    font-weight: 700;
    font-size: 9.5pt;
    letter-spacing: 0.2px;
  }
  .masthead-college {
    color: #000000;
    font-weight: 700;
    font-size: 9pt;
    letter-spacing: 0.2px;
  }
  .masthead-meta {
    font-weight: 400;
    font-size: 9.5pt;
    color: #000000;
  }

  /* ── Document Title & Headings ── */
  h1.doc-title {
    text-align: center;
    font-size: 13pt;
    font-weight: 700;
    margin: 6pt 0 14pt;
    letter-spacing: 0.4px;
    text-transform: uppercase;
  }
  h1.doc-title.normal-case {
    text-transform: none;
    font-size: 14pt;
  }

  h2.section-heading {
    font-size: 11pt;
    font-weight: 700;
    margin: 13pt 0 5pt;
    color: #000000;
    page-break-after: avoid;
  }

  p {
    margin: 0 0 7pt;
    text-align: justify;
    font-size: 10.5pt;
  }
  p.left { text-align: left; }
  p.center { text-align: center; }

  ul.clean-list {
    margin: 2pt 0 8pt 18pt;
    padding: 0;
  }
  ul.clean-list li {
    margin-bottom: 4pt;
    text-align: justify;
    font-size: 10.5pt;
  }

  /* ── Data Tables ── */
  table.data-table {
    width: 100%;
    border-collapse: collapse;
    margin: 8pt 0 12pt;
    table-layout: fixed;
    page-break-inside: auto;
  }
  table.data-table th,
  table.data-table td {
    border: 1px solid #000000;
    padding: 5pt 7pt;
    font-size: 10pt;
    vertical-align: top;
    word-wrap: break-word;
    overflow-wrap: break-word;
  }
  table.data-table th {
    font-weight: 700;
    background: #f3f4f6;
    text-align: left;
  }
  table.data-table tr {
    page-break-inside: avoid;
  }
  table.data-table td.center, table.data-table th.center { text-align: center; }
  table.data-table td.right, table.data-table th.right { text-align: right; }
  table.data-table tr.total-row td {
    font-weight: 700;
    background: #f8fafc;
  }

  /* ── Report 2x2 Photo Grid ── */
  table.photo-grid {
    width: 100%;
    border-collapse: collapse;
    margin: 10pt 0 14pt;
    table-layout: fixed;
    page-break-inside: avoid;
  }
  table.photo-grid td {
    border: 1px solid #000000;
    width: 50%;
    height: 155px;
    padding: 6pt;
    text-align: center;
    vertical-align: middle;
  }
  table.photo-grid img {
    max-width: 100%;
    max-height: 132px;
    object-fit: contain;
    display: block;
    margin: 0 auto 3pt;
  }
  table.photo-grid .photo-caption {
    font-size: 8.5pt;
    color: #334155;
    text-align: center;
  }
  .photo-placeholder {
    color: #64748b;
    font-size: 10pt;
    font-weight: 600;
  }

  /* ── Feedback blank rows ── */
  table.feedback-table td {
    height: 28px;
    vertical-align: middle;
  }

  /* ── Attendance blank rows ── */
  table.attendance-table td {
    height: 30px;
    vertical-align: middle;
  }

  /* ── Signatures ── */
  table.signatures {
    width: 100%;
    border-collapse: collapse;
    margin-top: 46pt;
    table-layout: fixed;
    page-break-inside: avoid;
  }
  table.signatures td {
    border: none;
    text-align: center;
    vertical-align: bottom;
    padding: 0 8pt;
    font-size: 10pt;
    line-height: 1.35;
  }
  .sig-role {
    font-weight: 700;
    display: block;
  }
  .sig-name {
    font-weight: 400;
    display: block;
  }

  a.doc-link {
    color: #1d4ed8;
    text-decoration: underline;
    word-break: break-all;
  }

  .addr-block {
    margin: 0 0 12pt;
    line-height: 1.45;
  }
  .subject-line {
    margin: 0 0 12pt;
  }
  .signoff-block {
    margin-top: 26pt;
    line-height: 1.5;
  }
`;

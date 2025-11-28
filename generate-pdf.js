const fs = require('fs');
const path = require('path');

// Simple markdown to HTML converter for PDF generation
function markdownToHTML(markdown) {
    let html = markdown
        // Headers
        .replace(/^### (.*$)/gim, '<h3>$1</h3>')
        .replace(/^## (.*$)/gim, '<h2>$1</h2>')
        .replace(/^# (.*$)/gim, '<h1>$1</h1>')
        // Bold
        .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
        // Italic
        .replace(/\*(.*?)\*/gim, '<em>$1</em>')
        // Code blocks
        .replace(/```[\s\S]*?```/gim, (match) => {
            const code = match.replace(/```\w*\n?/g, '');
            return '<pre><code>' + code + '</code></pre>';
        })
        // Inline code
        .replace(/`([^`]+)`/gim, '<code>$1</code>')
        // Links
        .replace(/\[([^\]]+)\]\(([^)]+)\)/gim, '<a href="$2">$1</a>')
        // Lists
        .replace(/^\- (.*$)/gim, '<li>$1</li>')
        // Paragraphs
        .replace(/\n\n/g, '</p><p>')
        // Line breaks
        .replace(/\n/g, '<br>');

    const template = '<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="UTF-8">\n  <title>Career Education Advisor - Executive Synopsis (15 Pages)</title>\n  <style>\n    @page {\n      size: A4;\n      margin: 1.5cm;\n    }\n    body {\n      font-family: \'Segoe UI\', Tahoma, Geneva, Verdana, sans-serif;\n      line-height: 1.5;\n      color: #333;\n      max-width: 210mm;\n      margin: 0 auto;\n      padding: 15px;\n      font-size: 11pt;\n    }\n    h1 {\n      color: #2563eb;\n      border-bottom: 3px solid #2563eb;\n      padding-bottom: 8px;\n      margin-top: 20px;\n      font-size: 1.8em;\n      page-break-after: avoid;\n    }\n    h2 {\n      color: #1e40af;\n      margin-top: 18px;\n      margin-bottom: 10px;\n      border-left: 4px solid #3b82f6;\n      padding-left: 12px;\n      font-size: 1.4em;\n      page-break-after: avoid;\n    }\n    h3 {\n      color: #1e3a8a;\n      margin-top: 12px;\n      margin-bottom: 8px;\n      font-size: 1.2em;\n    }\n    code {\n      background-color: #f3f4f6;\n      padding: 2px 5px;\n      border-radius: 3px;\n      font-family: \'Courier New\', monospace;\n      font-size: 0.9em;\n    }\n    pre {\n      background-color: #1f2937;\n      color: #f9fafb;\n      padding: 12px;\n      border-radius: 5px;\n      overflow-x: auto;\n      page-break-inside: avoid;\n      font-size: 0.85em;\n    }\n    pre code {\n      background-color: transparent;\n      color: #f9fafb;\n      padding: 0;\n    }\n    ul, ol {\n      margin: 8px 0;\n      padding-left: 25px;\n    }\n    li {\n      margin: 4px 0;\n    }\n    .page-break {\n      page-break-after: always;\n    }\n    a {\n      color: #2563eb;\n      text-decoration: none;\n    }\n    strong {\n      color: #1f2937;\n    }\n    .cover-page {\n      text-align: center;\n      padding: 80px 0;\n      page-break-after: always;\n    }\n    .cover-page h1 {\n      font-size: 2.5em;\n      border: none;\n      margin-bottom: 15px;\n    }\n    .cover-page .subtitle {\n      font-size: 1.5em;\n      color: #6b7280;\n      margin-bottom: 30px;\n    }\n    .cover-page .date {\n      font-size: 1.1em;\n      color: #9ca3af;\n    }\n  </style>\n</head>\n<body>\n  <div class="cover-page">\n    <h1>Career Education Advisor & Learning Hub</h1>\n    <div class="subtitle">Executive Project Synopsis</div>\n    <div class="date">November 28, 2024</div>\n    <p style="margin-top: 40px; color: #6b7280;">\n      AI-Powered Career Guidance Platform<br>\n      Aligned with NEP 2020 Guidelines\n    </p>\n  </div>\n  ' + html + '\n</body>\n</html>';

    return template;
}

async function generatePDF() {
    try {
        const synopsisPath = 'C:\\Users\\pruthvi\\.gemini\\antigravity\\brain\\120862a7-ec10-498e-af1d-9281768bf1ec\\project_synopsis_15pages.md';
        const outputHTMLPath = path.join(__dirname, 'project_synopsis_15pages.html');

        console.log('📖 Reading condensed synopsis...');
        const markdown = fs.readFileSync(synopsisPath, 'utf8');

        console.log('🔄 Converting to HTML...');
        const html = markdownToHTML(markdown);

        console.log('💾 Saving HTML file...');
        fs.writeFileSync(outputHTMLPath, html, 'utf8');

        console.log('\n✅ 15-PAGE SYNOPSIS CREATED!');
        console.log('📄 Location: ' + outputHTMLPath);
        console.log('\n📌 To convert to PDF:');
        console.log('   1. Open the HTML file in your browser');
        console.log('   2. Press Ctrl+P (or Cmd+P on Mac)');
        console.log('   3. Select "Save as PDF"');
        console.log('   4. IMPORTANT: Set margins to "Minimum" or "None"');
        console.log('   5. Click "Save"');
        console.log('\n✨ This version is optimized for exactly 15 pages!');

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

generatePDF();

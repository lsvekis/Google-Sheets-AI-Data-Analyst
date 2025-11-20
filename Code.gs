/**
 * Google Sheets AI Data Analyst (Apps Script + Gemini)
 *
 * - Adds "AI Data Analyst" menu to Google Sheets.
 * - Opens a sidebar that uses the current selection as data context.
 * - Gemini can:
 *    - Explain the data
 *    - Find trends
 *    - Detect anomalies
 *    - Suggest pivot summaries
 *    - Suggest formulas
 *    - Suggest charts
 */

const GEMINI_MODEL_ID = 'gemini-2.0-flash';
const MAX_DATA_CHARS = 8000; // Limit data size sent to Gemini

/**
 * Add custom menu when the spreadsheet opens.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('AI Data Analyst')
    .addItem('Open AI Analyst Panel', 'showAiAnalystSidebar')
    .addToUi();
}

/**
 * Show the sidebar UI.
 */
function showAiAnalystSidebar() {
  const html = HtmlService.createHtmlOutputFromFile('SidebarAIAnalyst')
    .setTitle('AI Data Analyst');
  SpreadsheetApp.getUi().showSidebar(html);
}

/**
 * Get Gemini API key from Script Properties.
 */
function getGeminiApiKey_() {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('GEMINI_API_KEY');
  if (!key) {
    throw new Error('GEMINI_API_KEY is not set in Script Properties.');
  }
  return key;
}

/**
 * Read the currently selected range and build a textual representation.
 */
function getSelectedRangeSnapshot() {
  const sheet = SpreadsheetApp.getActiveSheet();
  const range = sheet.getActiveRange();
  if (!range) {
    throw new Error('No range selected. Please select some data first.');
  }

  const values = range.getDisplayValues();
  const numRows = values.length;
  const numCols = values[0].length;

  // Build a lightweight table representation (tab-separated)
  let tableText = '';
  for (let r = 0; r < numRows; r++) {
    const row = values[r].map(v => (v === '' ? '' : String(v)));
    tableText += row.join('\t') + '\n';
  }

  if (tableText.length > MAX_DATA_CHARS) {
    tableText = tableText.slice(0, MAX_DATA_CHARS) + '\n...[truncated]';
  }

  return {
    sheetName: sheet.getName(),
    address: range.getA1Notation(),
    numRows,
    numCols,
    tableText
  };
}

/**
 * Main entry from the sidebar: analyze the selected range with the chosen action.
 *
 * @param {string} action One of: explain, trends, anomalies, pivots, formulas, charts
 * @param {string} extra Optional extra instructions
 * @returns {{analysisText: string}}
 */
function analyzeSelectedRange(action, extra) {
  const snapshot = getSelectedRangeSnapshot();
  const dataText = snapshot.tableText;

  const actionLabel = {
    explain: 'Explain this data',
    trends: 'Find trends and patterns',
    anomalies: 'Detect anomalies and outliers',
    pivots: 'Suggest pivot table summaries',
    formulas: 'Suggest useful formulas and calculated columns',
    charts: 'Suggest charts and visualizations'
  }[action] || 'Explain this data';

  const extraInstructions = extra ? extra.trim() : '';

  const systemInstruction = [
    'You are an experienced data analyst helping a user understand and work with a small dataset from a spreadsheet.',
    'The data is provided in a tab-separated table format, including headers when present.',
    '',
    'You MUST:',
    '- Interpret the data based only on what is visible.',
    '- Be explicit, concrete, and use clear language.',
    '- Whenever useful, reference column names directly.',
    '',
    'Depending on the requested action, you should:',
    '1) If the action is "Explain this data":',
    '   - Describe what the dataset appears to represent.',
    '   - Highlight any obvious patterns or structure.',
    '',
    '2) If the action is "Find trends and patterns":',
    '   - Describe trends over time, by category, or by value.',
    '   - Mention any correlations or strong relationships you can infer.',
    '',
    '3) If the action is "Detect anomalies and outliers":',
    '   - Point out values or rows that look unusual.',
    '   - Explain why they might be anomalies.',
    '',
    '4) If the action is "Suggest pivot table summaries":',
    '   - Suggest concrete pivot configurations:',
    '     - Rows: <column>',
    '     - Columns: <column>',
    '     - Values: <column, aggregation>',
    '',
    '5) If the action is "Suggest formulas and calculated columns":',
    '   - Propose specific formulas (with A1-style references).',
    '   - Explain what each formula would calculate.',
    '',
    '6) If the action is "Suggest charts and visualizations":',
    '   - Recommend chart types (e.g., line, bar, scatter, pie).',
    '   - Specify which columns belong on each axis.',
    '',
    'ALWAYS respond in a structured, readable way with headings and bullet points where helpful.'
  ].join('\n');

  const prompt =
    systemInstruction +
    '\n\nRequested analysis action: ' +
    actionLabel +
    (extraInstructions ? '\nExtra user instructions: ' + extraInstructions : '') +
    '\n\nSpreadsheet context:\n' +
    '- Sheet name: ' +
    snapshot.sheetName +
    '\n- Range: ' +
    snapshot.address +
    '\n- Size: ' +
    snapshot.numRows +
    ' rows x ' +
    snapshot.numCols +
    ' cols' +
    '\n\nTAB-SEPARATED DATA START\n' +
    dataText +
    'TAB-SEPARATED DATA END\n';

  const apiKey = getGeminiApiKey_();
  const url =
    'https://generativelanguage.googleapis.com/v1beta/models/' +
    GEMINI_MODEL_ID +
    ':generateContent';

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }]
      }
    ],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 768
    }
  };

  const response = UrlFetchApp.fetch(url, {
    method: 'post',
    muteHttpExceptions: true,
    contentType: 'application/json',
    headers: { 'x-goog-api-key': apiKey },
    payload: JSON.stringify(payload)
  });

  const httpCode = response.getResponseCode();
  const raw = response.getContentText();

  if (httpCode !== 200) {
    throw new Error('Gemini API error (HTTP ' + httpCode + '): ' + raw);
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    throw new Error('Failed to parse Gemini response: ' + err + ' | Raw: ' + raw);
  }

  if (!data.candidates || !data.candidates.length) {
    throw new Error('No candidates returned from Gemini. Raw: ' + raw);
  }

  const parts =
    data.candidates[0].content && data.candidates[0].content.parts
      ? data.candidates[0].content.parts
      : [];

  const analysisText = parts
    .map(function (p) {
      return p.text || '';
    })
    .join('')
    .trim();

  return { analysisText: analysisText };
}

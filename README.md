# Google Sheets AI Data Analyst (Apps Script + Gemini)

This project turns Google Sheets into a **smart data assistant** using **Google Apps Script** and **Gemini**.

It adds a custom menu and sidebar that let you:

- Select a range → click **Analyze**
- Explain what the data means in plain English
- Find trends and patterns
- Detect anomalies and outliers
- Suggest pivot table summaries
- Suggest useful formulas and calculated columns
- Recommend charts and visualizations

Everything runs inside your Google Sheet—no external servers or databases required.

---

## ✨ Features

- 🧠 **AI explanations** of the selected range  
- 📈 **Trend and pattern detection** (time, categories, values)  
- 🚨 **Anomaly and outlier detection**  
- 📊 **Pivot table suggestions** (rows, columns, values, aggregations)  
- 🔢 **Formula suggestions** using A1 notation  
- 📉 **Chart recommendations** (chart type + which columns to use)  

Powered by `gemini-2.0-flash` via the Generative Language API.

---

## 📁 Project Structure

- `Code.gs` – Server-side Apps Script logic  
- `SidebarAIAnalyst.html` – Sidebar UI (HTML, CSS, client-side JS)  
- `appsscript.json` – Script manifest  
- `.gitignore` – Local dev ignores (node_modules, clasp config, etc.)  

---

## 🔧 Setup Instructions

### 1. Create / Open a Google Sheet

1. Go to Google Sheets
2. Create or open a spreadsheet
3. Click **Extensions → Apps Script**

### 2. Add the Script Files

Replace the default `Code.gs` with the contents of this repo’s `Code.gs`.

Add a new HTML file named **`SidebarAIAnalyst`** in the Apps Script editor, and paste the contents of `SidebarAIAnalyst.html`.

If you’re using clasp, you can push the whole project instead.

### 3. Configure the Gemini API Key

In the Apps Script editor:

1. Go to **Project Settings** (⚙ icon)  
2. Under **Script properties**, click **Add script property**  
3. Add:

   - **Key:** `GEMINI_API_KEY`  
   - **Value:** your Gemini API key

The script reads this key at runtime via:

```js
const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
```

---

## 🧪 How to Use

1. Reload your Google Sheet.  
2. You’ll see a new menu: **AI Data Analyst**.  
3. Select any data range (include headers if you have them).  
4. Click **AI Data Analyst → Open AI Analyst Panel**.  
5. In the sidebar:
   - Pick an **Analysis Type** (Explain, Trends, Anomalies, Pivots, Formulas, Charts).  
   - Optionally enter **Extra instructions** (e.g., “Focus on revenue”, “Explain for non-technical managers”).  
   - Click **Analyze Selected Range**.

The AI’s analysis will appear in the sidebar with headings, bullets, and explanations.

---

## 🧠 How It Works (High Level)

1. The script reads the selected range via `getActiveRange()` and builds a **tab-separated text table**.  
2. It limits the data to `MAX_DATA_CHARS` characters to stay within model limits.  
3. It builds a structured prompt describing:
   - The sheet name  
   - The A1 range  
   - The size (rows x columns)  
   - The tab-separated data itself  
   - The requested analysis type and any extra instructions  
4. It calls the Gemini model (`gemini-2.0-flash`) via the Generative Language API `generateContent` endpoint.  
5. It parses the response and displays it in the sidebar.

No data is stored permanently by the script; it’s processed on-the-fly per request.

---

## ⚙️ Key Parameters

You can tune these constants in `Code.gs`:

```js
const GEMINI_MODEL_ID = 'gemini-2.0-flash';
const MAX_DATA_CHARS = 8000;
```

- Lower `MAX_DATA_CHARS` for faster responses or very large sheets.  
- Switch to a different Gemini model if needed (e.g., `gemini-2.0-pro` for deeper analysis).  

---

## 🚀 Ideas for Extensions

- Write suggested formulas directly into a new helper column.  
- Auto-create recommended charts using the Sheets Charts API.  
- Log analyses to a separate sheet for auditing / training.  
- Add presets for “management summary”, “technical deep dive”, etc.  
- Integrate with BigQuery by querying results into the sheet, then analyzing.

---

## 📄 License

MIT – you’re free to use, modify, and adapt this project in your own workflows, demos, internal tools, or educational content.

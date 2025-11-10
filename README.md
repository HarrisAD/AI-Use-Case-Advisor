# 🧠 TAU Marketing AI | Use Case Advisor

A browser-based frontend for the **TAU Marketing AI Use Case Advisor** — a CFO-grade marketing business case generator powered by OpenAI's GPT-4.

## 🚀 Quick Start

### Local Development

1. **Open the app locally:**
   ```bash
   # Navigate to the project directory
   cd /path/to/AI-Use-Case-Advisor

   # Start a simple HTTP server (Python 3)
   python3 -m http.server 8000

   # Or use Node.js http-server
   npx http-server -p 8000
   ```

2. **Open in browser:**
   Navigate to `http://localhost:8000`

3. **Add your OpenAI API key:**
   - Enter your API key (starts with `sk-`)
   - Click "Save Key"
   - Key is stored locally in your browser only

4. **Start chatting:**
   - Fill in optional inputs (left sidebar) or
   - Type directly into the chat window
   - The AI will ask questions and generate your report

### Deploy to GitHub Pages

1. **Push to GitHub:**
   ```bash
   git add .
   git commit -m "Initial commit: TAU Use Case Advisor"
   git push origin main
   ```

2. **Enable GitHub Pages:**
   - Go to your repository settings
   - Navigate to "Pages"
   - Select branch: `main`
   - Select folder: `/ (root)`
   - Click "Save"

3. **Access your app:**
   Your app will be available at: `https://yourusername.github.io/AI-Use-Case-Advisor`

## 📁 Project Structure

```
AI-Use-Case-Advisor/
├── index.html              # Main app structure
├── style.css              # TAU branded styling
├── script.js              # Application logic
├── config.js              # Configuration & prompts
├── knowledge.js           # Knowledge base loader
├── knowledge.json         # Converted knowledge base (250KB)
├── Knowledge_base/        # Original source files
│   ├── prompt.md
│   ├── TAU_rationale.docx
│   ├── TAU USe cases.docx
│   ├── TAU USe case proof points.docx
│   ├── AI_Impact_by_Role_and_Task_matrix.xlsx
│   └── Job_function_task_matrix.xlsx
├── convert_knowledge_base.py  # Conversion script
└── README.md              # This file
```

## 🎨 Branding

**Colors:**
- Navy: `#2C3E50` (headers, primary text)
- Bright Green: `#7ED321` (highlights, CTAs)
- Teal: `#00BCD4` (accents, links)

**Typography:**
- Sans-serif font stack
- Bold headers
- Clean, professional design

## 🔧 Configuration

Edit [config.js](config.js) to customize:
- OpenAI model (default: `gpt-4o`)
- Temperature & max tokens
- System prompt
- UI messages

## 🧠 Knowledge Base

The knowledge base includes:
- TAU 6-pillar framework
- AI impact by role/task matrix
- Job function task mappings
- Enterprise proof points (Coca-Cola, Unilever, P&G)
- Use case examples

All files are converted to JSON and embedded in the app (no external dependencies).

## 📊 Report Structure

Generated reports include:
1. **Assumptions Box** - Inputs used
2. **Core Goal** - AI value proposition
3. **Top 10 Tasks** - Highest impact opportunities
4. **6 Pillar Breakdown** - Strategy, Ops, Data, Creative, CRM, Paid Media
5. **Operating Model Matrix** - Team impact analysis
6. **Change Management** - Implementation approach
7. **Timeline** - Pilots to scale roadmap
8. **CFO Case Summary** - ROI, payback, NPV
9. **Proof Points** - Enterprise benchmarks
10. **Why TAU** - Framework differentiation
11. **Disclaimer** - Conservative estimates

## 🔒 Security & Privacy

- **API keys stored locally** in browser `localStorage` only
- **Never transmitted** to any server except OpenAI
- **No backend** - all processing happens client-side
- **Static files only** - safe for GitHub Pages

## 📤 PDF Export

Click "Export as PDF" to download the report:
- Uses browser's print functionality
- Print-optimized CSS styles
- Maintains formatting and branding

## 🛠️ Development

### Update Knowledge Base

If you need to update the knowledge files:

```bash
# Edit files in Knowledge_base/
# Then re-run the conversion script:
python3 convert_knowledge_base.py

# Commit the updated knowledge.json
git add knowledge.json
git commit -m "Update knowledge base"
```

### Customize Prompt

Edit the `systemPrompt` in [config.js](config.js) to adjust:
- Report structure
- Question flow
- Estimation logic
- Tone and style

## 📝 Usage Tips

1. **Structured Inputs** - Fill in form fields for more accurate reports
2. **Freeform Chat** - Type naturally and the AI will ask clarifying questions
3. **Hybrid Approach** - Combine both for best results
4. **Iterative Refinement** - Continue chatting to refine the report

## 🤝 Support

For issues or questions:
- Contact TAU Marketing AI support
- Review the knowledge base files
- Check browser console for errors

## 📄 License

© 2024 TAU Marketing AI. All rights reserved.

---

**Note:** These figures are directional estimates. Contact TAU for a full review.

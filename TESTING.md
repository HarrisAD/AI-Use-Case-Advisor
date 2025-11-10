# Testing Guide

## Quick Test

1. **Start the server:**
   ```bash
   ./start.sh
   ```

2. **Open:** http://localhost:8000

3. **Open browser console** (F12 or Cmd+Option+I)

4. **Enter your OpenAI API key and save it**

## Test 1: Chat Markdown Rendering

**Send this message:**
```
Can you show me a table with these columns: Name, Role, Value?

Make it have 3 rows.
```

**Expected:** LLM responds with a markdown table that renders as a styled HTML table in the chat.

## Test 2: Full Report Generation

**Send this message:**
```
I run a $5M B2C eCommerce company with 20 people in marketing.
Generate a full business case report for AI adoption.
```

**Expected:**
1. Console shows: "Report detection - Matches found: X [array of matches]"
2. If 2+ matches: "✓ Full report detected! Triggering report display."
3. Report section appears below chat
4. Report is structured with cards and formatted sections
5. Export PDF button is visible

## Test 3: Check Console for Errors

**Look for:**
- ✓ "Knowledge base loaded successfully"
- ✓ "Application ready"
- ✓ Report detection messages
- ❌ Any red errors

## Test 4: PDF Export

1. Generate a report (Test 2)
2. Click "Export as PDF"
3. Print dialog opens
4. Save as PDF
5. PDF should look like the webpage

## Debugging

If report doesn't appear:

1. **Check console logs:**
   - How many matches were found?
   - Which section headers matched?

2. **Check the LLM response:**
   - Does it use exact headers like `## Assumptions`, `## CFO Case Summary`?
   - Count how many `##` headers are in the response

3. **Manual test in console:**
   ```javascript
   const testContent = `
   ## Assumptions
   Test content

   ## CFO Case Summary
   More content
   `;

   const matches = CONFIG.reportKeywords.filter(k => testContent.includes(k));
   console.log('Matches:', matches);
   console.log('Is report?', matches.length >= 2);
   ```

## Expected Section Headers

The LLM should use these EXACT headers:
- `## Assumptions`
- `## Core Goal`
- `## CFO Case Summary`
- `## Top 10 Layer-3 Tasks`
- `## 6 Pillar Breakdown`
- `## Operating Model Matrix`
- `## Change Management`
- `## Timeline`
- `## Proof Points`
- `## Why TAU`
- `## Disclaimer`

## CFO Case Summary Structure

The CFO Case Summary section should be formatted with:

**Primary KPIs (Year 1):**
- Recognised Value (Y1): £[amount]m
- Cost (Y1): £[amount]k
- Net Value (Y1): £[amount]m
- ROI (Y1): [ratio]:1

**Value Breakdown:**
- Effectiveness (ROI to clients): £[amount]m
- Efficiency (resource saved): £[amount]m
- Risk Avoided: £[amount]k
- Payback: [X] months

**3-Year Projection:**
- Total 3-Year Value: £[amount]m
- 3-Year ROI: [ratio]:1
- NPV: £[amount]m

### What's Driving Value

**[Driver Name]**: [Description]

When these patterns are detected, the JavaScript will automatically render:
- Primary KPIs in a 4-box grid at the top
- Value breakdown in a second 4-box grid
- 3-Year projection in boxes within a card
- Value drivers in a 3-column card grid

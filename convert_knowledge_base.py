#!/usr/bin/env python3
"""
Convert TAU knowledge base files to JSON for embedding in web app
"""

import json
import pandas as pd
from docx import Document
import os

# Base directory
BASE_DIR = "/Users/alexharris/AI-Use-Case-Advisor/Knowledge_base"
OUTPUT_FILE = "/Users/alexharris/AI-Use-Case-Advisor/knowledge.json"

def extract_excel_file(filename):
    """Extract Excel file to structured data"""
    filepath = os.path.join(BASE_DIR, filename)
    try:
        # Read all sheets
        excel_file = pd.ExcelFile(filepath)
        data = {}
        for sheet_name in excel_file.sheet_names:
            df = pd.read_excel(filepath, sheet_name=sheet_name)
            # Convert to dict, handling NaN values
            data[sheet_name] = df.fillna("").to_dict(orient='records')
        return data
    except Exception as e:
        print(f"Error reading {filename}: {e}")
        return None

def extract_docx_file(filename):
    """Extract Word document to structured text"""
    filepath = os.path.join(BASE_DIR, filename)
    try:
        doc = Document(filepath)
        content = {
            "paragraphs": [],
            "tables": []
        }

        # Extract paragraphs
        for para in doc.paragraphs:
            if para.text.strip():
                content["paragraphs"].append({
                    "text": para.text.strip(),
                    "style": para.style.name
                })

        # Extract tables
        for table in doc.tables:
            table_data = []
            for row in table.rows:
                row_data = [cell.text.strip() for cell in row.cells]
                table_data.append(row_data)
            content["tables"].append(table_data)

        return content
    except Exception as e:
        print(f"Error reading {filename}: {e}")
        return None

def extract_html_file(filename):
    """Extract HTML file content"""
    filepath = os.path.join(BASE_DIR, filename)
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            return f.read()
    except Exception as e:
        print(f"Error reading {filename}: {e}")
        return None

def main():
    """Main conversion function"""
    knowledge_base = {
        "metadata": {
            "version": "1.0",
            "description": "TAU Marketing AI Use Case Advisor Knowledge Base"
        },
        "excel_files": {},
        "word_docs": {},
        "html_content": {}
    }

    print("Converting knowledge base files...")

    # Convert Excel files
    print("\n1. Converting Excel files...")
    excel_files = [
        "AI_Impact_by_Role_and_Task_matrix.xlsx",
        "Job_function_task_,matrix.xlsx"
    ]
    for filename in excel_files:
        print(f"   - {filename}")
        data = extract_excel_file(filename)
        if data:
            key = filename.replace(".xlsx", "").replace(",", "")
            knowledge_base["excel_files"][key] = data

    # Convert Word documents
    print("\n2. Converting Word documents...")
    word_files = [
        "TAU_rationale.docx",
        "TAU USe cases.docx",
        "TAU USe case proof points.docx"
    ]
    for filename in word_files:
        print(f"   - {filename}")
        data = extract_docx_file(filename)
        if data:
            key = filename.replace(".docx", "").replace(" ", "_")
            knowledge_base["word_docs"][key] = data

    # Convert HTML
    print("\n3. Converting HTML files...")
    html_files = ["Dell.html"]
    for filename in html_files:
        print(f"   - {filename}")
        data = extract_html_file(filename)
        if data:
            key = filename.replace(".html", "")
            knowledge_base["html_content"][key] = data

    # Save to JSON
    print(f"\n4. Saving to {OUTPUT_FILE}...")
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(knowledge_base, f, indent=2, ensure_ascii=False)

    # Calculate file size
    size_mb = os.path.getsize(OUTPUT_FILE) / (1024 * 1024)
    print(f"\n✓ Conversion complete!")
    print(f"✓ Output file: {OUTPUT_FILE}")
    print(f"✓ File size: {size_mb:.2f} MB")

    # Print summary
    print("\n=== Knowledge Base Summary ===")
    print(f"Excel files converted: {len(knowledge_base['excel_files'])}")
    print(f"Word docs converted: {len(knowledge_base['word_docs'])}")
    print(f"HTML files converted: {len(knowledge_base['html_content'])}")

if __name__ == "__main__":
    main()

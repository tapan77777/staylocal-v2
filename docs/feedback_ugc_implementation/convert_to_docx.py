#!/usr/bin/env python3
"""Convert all Feedback & Branded UGC Implementation .md files (plus mockup image) to .docx"""

import re
from pathlib import Path
from docx import Document
from docx.shared import Pt, RGBColor, Inches, Cm
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

SOURCE_DIR = Path("/home/sidhu/Desktop/staylocal/staylocal-v2/docs/feedback_ugc_implementation")
OUTPUT_DIR = SOURCE_DIR / "docx"
OUTPUT_DIR.mkdir(exist_ok=True)

GREEN = RGBColor(0x1D, 0x9E, 0x75)
DARK_GREEN = RGBColor(0x07, 0x2A, 0x21)
INK = RGBColor(0x1A, 0x1A, 0x1A)
MUTED = RGBColor(0x66, 0x66, 0x66)


def set_heading_style(para, level, text):
    para.clear()
    run = para.add_run(text)
    run.bold = True
    if level == 1:
        run.font.size = Pt(22)
        run.font.color.rgb = DARK_GREEN
    elif level == 2:
        run.font.size = Pt(16)
        run.font.color.rgb = GREEN
    elif level == 3:
        run.font.size = Pt(13)
        run.font.color.rgb = INK
    else:
        run.font.size = Pt(12)
        run.font.color.rgb = INK
        run.italic = True
    para.space_before = Pt(12 if level <= 2 else 8)
    para.space_after = Pt(4)


def add_table_row(table, cells, is_header=False):
    row = table.add_row()
    for i, cell_text in enumerate(cells):
        if i < len(row.cells):
            cell = row.cells[i]
            clean = re.sub(r'\*\*(.+?)\*\*', r'\1', str(cell_text))
            clean = re.sub(r'`(.+?)`', r'\1', clean)
            clean = clean.replace('<br>', '\n')
            cell.text = clean
            if is_header:
                for para in cell.paragraphs:
                    for run in para.runs:
                        run.bold = True
                        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
                tc = cell._tc
                tcPr = tc.get_or_add_tcPr()
                shd = OxmlElement('w:shd')
                shd.set(qn('w:fill'), '1D9E75')
                shd.set(qn('w:color'), 'auto')
                shd.set(qn('w:val'), 'clear')
                tcPr.append(shd)


def md_to_docx(md_path: Path, docx_path: Path):
    doc = Document()

    for section in doc.sections:
        section.top_margin = Cm(2.5)
        section.bottom_margin = Cm(2.5)
        section.left_margin = Cm(3)
        section.right_margin = Cm(3)

    style = doc.styles['Normal']
    style.font.name = 'Calibri'
    style.font.size = Pt(11)
    style.font.color.rgb = INK

    lines = md_path.read_text(encoding='utf-8').split('\n')

    i = 0
    table_rows = []

    while i < len(lines):
        line = lines[i]

        # Code block
        if line.strip().startswith('```'):
            i += 1
            code_lines = []
            while i < len(lines) and not lines[i].strip().startswith('```'):
                code_lines.append(lines[i])
                i += 1
            code_text = '\n'.join(code_lines)
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.4)
            run = p.add_run(code_text)
            run.font.name = 'Courier New'
            run.font.size = Pt(9)
            run.font.color.rgb = RGBColor(0x2A, 0x2A, 0x2A)
            p.paragraph_format.space_before = Pt(4)
            p.paragraph_format.space_after = Pt(4)
            i += 1
            continue

        # Embedded Markdown image: ![caption](relative-path)
        img_match = re.match(r'^!\[([^\]]*)\]\(([^)]+)\)\s*$', line.strip())
        if img_match:
            caption, img_rel = img_match.group(1), img_match.group(2)
            img_path = SOURCE_DIR / img_rel
            if img_path.exists():
                doc.add_picture(str(img_path), width=Inches(5.9))
                if caption:
                    cap_p = doc.add_paragraph()
                    cap_run = cap_p.add_run(caption)
                    cap_run.italic = True
                    cap_run.font.size = Pt(9.5)
                    cap_run.font.color.rgb = MUTED
            i += 1
            continue

        # Table row
        if line.startswith('|'):
            cells = [c.strip() for c in line.split('|')[1:-1]]
            if all(re.match(r'^[-:]+$', c) for c in cells):
                i += 1
                continue
            table_rows.append(cells)
            i += 1
            if i >= len(lines) or not lines[i].startswith('|'):
                if table_rows:
                    num_cols = max(len(r) for r in table_rows)
                    t = doc.add_table(rows=0, cols=num_cols)
                    t.style = 'Table Grid'
                    for j, row_data in enumerate(table_rows):
                        while len(row_data) < num_cols:
                            row_data.append('')
                        add_table_row(t, row_data, is_header=(j == 0))
                    doc.add_paragraph()
                table_rows = []
            continue

        # Headings
        if line.startswith('# ') and not line.startswith('## '):
            p = doc.add_heading(level=1)
            set_heading_style(p, 1, line[2:].strip())
            i += 1
            continue
        if line.startswith('## ') and not line.startswith('### '):
            p = doc.add_heading(level=2)
            set_heading_style(p, 2, line[3:].strip())
            i += 1
            continue
        if line.startswith('### ') and not line.startswith('#### '):
            p = doc.add_heading(level=3)
            set_heading_style(p, 3, line[4:].strip())
            i += 1
            continue
        if line.startswith('#### '):
            p = doc.add_heading(level=4)
            set_heading_style(p, 4, line[5:].strip())
            i += 1
            continue

        # Horizontal rule
        if line.strip() in ('---', '***', '___'):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(6)
            p.paragraph_format.space_after = Pt(6)
            pPr = p._p.get_or_add_pPr()
            pBdr = OxmlElement('w:pBdr')
            bottom = OxmlElement('w:bottom')
            bottom.set(qn('w:val'), 'single')
            bottom.set(qn('w:sz'), '4')
            bottom.set(qn('w:space'), '1')
            bottom.set(qn('w:color'), 'EAE8E4')
            pBdr.append(bottom)
            pPr.append(pBdr)
            i += 1
            continue

        # Blockquote / alert
        if line.startswith('> '):
            text = re.sub(r'^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*', '', line[2:].strip())
            text = re.sub(r'\*\*(.+?)\*\*', r'\1', text)
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.4)
            run = p.add_run(text)
            run.font.color.rgb = MUTED
            run.font.italic = True
            run.font.size = Pt(10.5)
            i += 1
            continue

        # List items
        stripped = line.lstrip()
        if stripped.startswith('- ') or stripped.startswith('* ') or re.match(r'^\d+\.\s', stripped):
            if re.match(r'^\d+\.\s', stripped):
                text = re.sub(r'^\d+\.\s', '', stripped)
                p = doc.add_paragraph(style='List Number')
            else:
                text = stripped[2:].strip()
                if line.startswith('  ') or line.startswith('\t'):
                    p = doc.add_paragraph(style='List Bullet 2')
                else:
                    p = doc.add_paragraph(style='List Bullet')
            text = re.sub(r'\*\*(.+?)\*\*', r'\1', text)
            text = re.sub(r'`(.+?)`', r'\1', text)
            text = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', text)
            p.text = ''
            run = p.add_run(text)
            run.font.size = Pt(11)
            i += 1
            continue

        if not line.strip():
            i += 1
            continue

        # Regular paragraph
        p = doc.add_paragraph()
        parts = re.split(r'(\*\*[^*]+\*\*|`[^`]+`|\[.+?\]\(.+?\))', line.strip())
        for part in parts:
            if part.startswith('**') and part.endswith('**'):
                run = p.add_run(part[2:-2])
                run.bold = True
            elif part.startswith('`') and part.endswith('`'):
                run = p.add_run(part[1:-1])
                run.font.name = 'Courier New'
                run.font.size = Pt(10)
                run.font.color.rgb = RGBColor(0x2A, 0x4A, 0x3A)
            elif re.match(r'\[.+?\]\(.+?\)', part):
                match = re.search(r'\[([^\]]+)\]', part)
                link_text = match.group(1) if match else part
                run = p.add_run(link_text)
                run.font.color.rgb = GREEN
                run.underline = True
            elif part:
                p.add_run(part)

        p.paragraph_format.space_after = Pt(4)
        i += 1

    doc.save(str(docx_path))
    print(f"Created {docx_path.name}")


if __name__ == '__main__':
    md_files = sorted(SOURCE_DIR.glob("*.md"))
    print(f"Found {len(md_files)} markdown files to convert...")
    for md_file in md_files:
        docx_file = OUTPUT_DIR / f"{md_file.stem}.docx"
        md_to_docx(md_file, docx_file)
    print(f"DOCX files saved to: {OUTPUT_DIR}")

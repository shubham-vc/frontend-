"""One-off: read PQD .docx tables and emit JSON for the transmittal frontend."""
from __future__ import annotations

import json
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

# Repo layout: KONSTRUCT_FULLSTACK/frontendservice/kounstruct-frontend/scripts/this_file.py
ROOT = Path(__file__).resolve().parents[1]
DOCS = (
    ROOT.parent.parent
    / "docs"
    / "horizon"
    / "1a. HIPPL-QHSE System (Civil-Greenfield) (5A1)"
    / "11. Prequalification Document Submission (PQD)"
)
OUT = (
    ROOT
    / "src"
    / "components"
    / "QHSE"
    / "Transmittal"
    / "pqdChecklists.generated.json"
)

KEYS = [
    ("1.1 Pre-qualification Check List-Organization~Company.docx", "organization_company", "Organization / Company"),
    ("1.2 Pre-qualification CheckList-Manufacturer~Factory.docx", "manufacturer_factory", "Manufacturer / Factory"),
    ("1.3 Pre-qualification CheckList-Supplier.docx", "supplier", "Supplier"),
    ("1.4 Pre-qualification Check List-Testing Agencies.docx", "testing_agencies", "Testing Agencies"),
    ("1.5 Pre-qualification Check List-Ready Mix Plant.docx", "ready_mix_plant", "Ready mix plant"),
    ("1.6 Pre-qualification Check List-Source~Quarry.docx", "source_quarry", "Source / Quarry"),
]

NS = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}


def cell_texts(el: ET.Element) -> str:
    return "".join(t.text or "" for t in el.findall(".//w:t", NS))


def parse_docx(path: Path) -> list[dict]:
    with zipfile.ZipFile(path, "r") as zf:
        root = ET.fromstring(zf.read("word/document.xml"))
    rows: list[list[str]] = []
    for tr in root.findall(".//w:tr", NS):
        cells = [cell_texts(tc).strip() for tc in tr.findall("w:tc", NS)]
        if any(cells):
            rows.append(cells)
    out: list[dict] = []
    for r in rows[1:]:
        if len(r) < 2:
            continue
        sl = r[0].strip()
        doc = r[1].strip().replace("\u00a0", " ").replace("\ufffd", "-")
        if not sl.isdigit():
            continue
        rem = (r[5] if len(r) > 5 else "").strip()
        out.append({"slNo": int(sl), "text": doc, "remarksHint": rem})
    return out


def main() -> None:
    all_data: dict = {}
    for fn, key, label in KEYS:
        p = DOCS / fn
        if not p.exists():
            raise SystemExit(f"Missing docx: {p}")
        items = parse_docx(p)
        all_data[key] = {"label": label, "items": items}
        print(key, len(items))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(all_data, indent=2), encoding="utf-8")
    print("wrote", OUT)


if __name__ == "__main__":
    main()

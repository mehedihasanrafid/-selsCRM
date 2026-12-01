"""Verify the report package without running the application."""
from pathlib import Path
import re
import subprocess
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree
from zipfile import ZipFile

PACKAGE = Path(__file__).resolve().parent
REPOSITORY = PACKAGE.parent.parent
REPORTS = {"Executive": 6, "Technical": 20}


def verify_links() -> int:
    count = 0
    for document in sorted(PACKAGE.rglob("*.md")):
        source = document.read_text(encoding="utf-8")
        # Fenced examples can use illustrative URLs.
        source = re.sub(r"(?ms)^```.*?^```\s*$", "", source)
        for href in re.findall(r"\[[^\]\n]+\]\(([^)\n]+)\)", source):
            uri = urlsplit(href.strip("<>"))
            if uri.scheme:
                continue
            target = (document.parent / unquote(uri.path)).resolve() if uri.path else document
            assert target.exists(), f"{document.name}: missing {href}"
            if target.is_file() and re.fullmatch(r"L\d+(?:-L\d+)?", uri.fragment):
                last = int(uri.fragment.split("L")[-1])
                assert last <= len(target.read_text(encoding="utf-8").splitlines()), f"{document.name}: invalid line anchor {href}"
            elif target.suffix == ".md" and uri.fragment:
                headings = re.findall(r"(?m)^#{1,6} (.+)$", target.read_text(encoding="utf-8"))
                anchors = {re.sub(r"[^-\w ]", "", heading.lower()).replace(" ", "-") for heading in headings}
                assert unquote(uri.fragment) in anchors, f"{document.name}: missing heading {href}"
            count += 1
    return count


def verify_exports() -> None:
    for label, expected in REPORTS.items():
        base = PACKAGE / "export" / f"SalesDesk_CRM_V2_{label}_Report"
        pdf = base.with_suffix(".pdf")
        info = subprocess.check_output(["pdfinfo", str(pdf)], text=True)
        assert re.search(rf"^Pages:\s+{expected}$", info, re.M), pdf
        assert re.search(r"^Page size:.*\(A4\)", info, re.M), pdf
        text = subprocess.check_output(["pdftotext", "-layout", str(pdf), "-"], text=True)
        pages = [page for page in text.split("\f") if page.strip()]
        assert len(pages) == expected
        for i, page in enumerate(pages, start=1):
            assert f"{i} / {expected}" in page, f"{pdf.name}: missing footer on page {i}"
            assert not re.search(r"[\ufffd]", page), f"{pdf.name}: replacement character on page {i}"
        with ZipFile(base.with_suffix(".docx")) as word:
            assert word.testzip() is None
            ElementTree.fromstring(word.read("word/document.xml"))
        html = base.with_suffix(".html").read_text(encoding="utf-8")
        assert html.count('class="page"') == expected, base
        assert re.search(r'<img src="data:image/', html), base
        assert "<figcaption>" in html, base


def verify_diagrams() -> None:
    diagrams = PACKAGE / "diagrams"
    sources = sorted(diagrams.glob("*.mmd"))
    assert len(sources) == 14
    assert len(list(diagrams.glob("*.svg"))) == len(sources)
    for source in sources:
        svg = source.with_suffix(".svg")
        root = ElementTree.parse(svg).getroot()
        assert root.tag == "{http://www.w3.org/2000/svg}svg", svg
        assert svg.stat().st_size > 600, svg
    assert len(list((PACKAGE / "screenshots").glob("*.png"))) == 12


if __name__ == "__main__":
    links = verify_links()
    verify_diagrams()
    verify_exports()
    assert subprocess.check_output(["git", "-C", str(REPOSITORY), "diff", "--name-only", "HEAD"], text=True) == ""
    print(f"PASS {links} local links, 14 diagram pairs, 12 screenshots, 6/20-page A4 exports and clean tracked files")

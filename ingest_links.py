"""
Download ISLRTC (or other) dictionary videos from a CSV of links into dataset/.

CSV format (no header required, but supported):
  label,url[,category]
- label: class name, e.g. A, 1, Hello
- url: direct video URL
- category (optional): Alphabet | Number | Word (used for subfolders)

Example usage:
  python -m backend.app.utils.ingest_links \
    --csv data/islrtc_links.csv \
    --out dataset \
    --rate_limit 1.0

Notes:
- Ensure you have permission to download and use the content for training.
- This script does NOT scrape; it only downloads from provided URLs.
"""
from __future__ import annotations

import argparse
import csv
import time
from pathlib import Path
from typing import Iterable, Tuple

import requests
from tqdm import tqdm


def iter_rows(csv_path: Path) -> Iterable[Tuple[str, str, str]]:
    with csv_path.open("r", encoding="utf-8") as f:
        reader = csv.reader(f)
        header_checked = False
        for row in reader:
            if not row or len(row) < 2:
                continue
            if not header_checked:
                header_checked = True
                if row[0].lower() in {"label", "class"} and row[1].lower() in {"url", "link"}:
                    # skip header
                    continue
            label = row[0].strip()
            url = row[1].strip()
            category = row[2].strip() if len(row) > 2 and row[2].strip() else infer_category(label)
            yield label, url, category


def infer_category(label: str) -> str:
    if label.isalpha() and len(label) == 1:
        return "Alphabets"
    if label.isdigit():
        return "Numbers"
    return "Words"


def sanitize_label(label: str) -> str:
    safe = "".join(c for c in label if c.isalnum() or c in ("-", "_"))
    return safe or "unknown"


def download_file(url: str, out_path: Path, timeout: int = 30) -> bool:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    headers = {
        "User-Agent": "Mozilla/5.0 (dataset-ingest)"
    }
    with requests.get(url, headers=headers, timeout=timeout, stream=True) as r:
        if r.status_code != 200:
            return False
        total = int(r.headers.get("Content-Length", 0))
        tmp_path = out_path.with_suffix(out_path.suffix + ".part")
        with open(tmp_path, "wb") as f, tqdm(total=total, unit="B", unit_scale=True, desc=out_path.name) as pbar:
            for chunk in r.iter_content(chunk_size=1024 * 256):
                if not chunk:
                    continue
                f.write(chunk)
                pbar.update(len(chunk))
        tmp_path.replace(out_path)
    return True


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", type=str, required=True)
    parser.add_argument("--out", type=str, default="dataset")
    parser.add_argument("--rate_limit", type=float, default=1.0, help="Seconds to sleep between downloads")
    args = parser.parse_args()

    csv_path = Path(args.csv)
    out_root = Path(args.out)

    ok = 0
    failed = 0
    for i, (label, url, category) in enumerate(iter_rows(csv_path), start=1):
        safe_label = sanitize_label(label)
        ext = ".mp4"
        out_path = out_root / category / safe_label / f"{safe_label}_{i}{ext}"
        try:
            success = download_file(url, out_path)
            if success:
                ok += 1
            else:
                failed += 1
        except Exception:
            failed += 1
        time.sleep(max(0.0, args.rate_limit))

    print(f"Downloaded: {ok}, Failed: {failed}, Out: {out_root}")


if __name__ == "__main__":
    main()

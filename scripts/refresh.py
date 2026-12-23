"""Fetch every official source into kb/<id>.txt and report which ones changed.

  python scripts/refresh.py            # fetch all, update kb/manifest.json
  python scripts/refresh.py --check    # exit 1 if any source changed (for a scheduled job)

The snapshot is what answers cite, so a changed page means answers may be stale:
the scheduled workflow opens a pull request showing the diff for review.
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
KB = ROOT / "kb"
UA = "Mozilla/5.0 (compatible; ankommen-refresh/0.1; +https://github.com/vibhorrrrr/ankommen)"


def _ssl_context():
    """Use the OS trust store when available: several public-sector sites send incomplete certificate chains."""
    try:
        import ssl

        import truststore

        return truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    except ImportError:
        return None


SSL = _ssl_context()


def fetch(url: str) -> tuple[bytes, str]:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "de,en;q=0.8"})
    with urllib.request.urlopen(req, timeout=40, context=SSL) as r:  # noqa: S310 - fixed list of official URLs
        return r.read(), r.headers.get("Content-Type", "")


def to_text(data: bytes, ctype: str, url: str) -> str:
    if "pdf" in ctype or url.lower().split("?")[0].endswith(".pdf") or data[:4] == b"%PDF":
        import pdfplumber

        with pdfplumber.open(io.BytesIO(data)) as pdf:
            text = "\n\n".join(p.extract_text() or "" for p in pdf.pages)
    else:
        import trafilatura

        text = trafilatura.extract(data.decode("utf8", "replace"), include_tables=True, include_links=False, favor_recall=True) or ""
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--only")
    a = ap.parse_args()
    sources = yaml.safe_load((ROOT / "sources.yaml").read_text(encoding="utf8"))
    manifest_path = KB / "manifest.json"
    manifest = {m["id"]: m for m in json.loads(manifest_path.read_text(encoding="utf8"))} if manifest_path.exists() else {}
    changed, failed = [], []
    today = dt.date.today().isoformat()
    for s in sources:
        if a.only and s["id"] != a.only:
            continue
        try:
            data, ctype = fetch(s["url"])
            text = to_text(data, ctype, s["url"])
            if len(text) < 200:
                raise ValueError(f"only {len(text)} characters extracted")
        except Exception as e:  # noqa: BLE001
            failed.append((s["id"], str(e)[:120]))
            print(f"FAIL  {s['id']}: {str(e)[:120]}")
            continue
        sha = hashlib.sha256(text.encode()).hexdigest()
        prev = manifest.get(s["id"])
        status = "new" if not prev else ("changed" if prev["sha256"] != sha else "same")
        if status != "same":
            changed.append(s["id"])
            (KB / f"{s['id']}.txt").write_text(text + "\n", encoding="utf8")
        manifest[s["id"]] = {**{k: s[k] for k in ("id", "title", "publisher", "url", "topics")}, "sha256": sha, "chars": len(text),
                             "fetched": today if status != "same" else prev.get("fetched", today), "checked": today}
        print(f"{status:7} {s['id']:40} {len(text):6} chars")
    ids = [s["id"] for s in sources]
    manifest_path.write_text(json.dumps([manifest[i] for i in ids if i in manifest], indent=2, ensure_ascii=False) + "\n", encoding="utf8")
    print(f"\n{len(changed)} new or changed, {len(failed)} failed, {len(sources)} sources")
    return 1 if (a.check and changed) else 0


if __name__ == "__main__":
    sys.exit(main())

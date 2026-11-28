"""Package Sherlock readings as separate compressed modules of the private reader."""
import base64
import gzip
import json
from pathlib import Path


def pack(data) -> str:
    compact = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return base64.b64encode(gzip.compress(compact, mtime=0)).decode("ascii")


def main() -> None:
    source = Path(__file__).resolve().parents[1] / "content" / "english-books"
    series = source / "sherlock-holmes"
    catalog = json.loads((series / "catalog.json").read_text(encoding="utf-8"))
    packed = {}
    for work in catalog["novels"] + catalog["collections"]:
        work_id = work["id"]
        reading_file = source / work_id / "readings.json"
        if not reading_file.is_file():
            continue
        readings = json.loads(reading_file.read_text(encoding="utf-8"))
        if isinstance(readings, list):
            packed[work_id] = {chapter["number"]: pack(chapter) for chapter in readings}
        else:
            sizes = {story: len(blocks) for story, blocks in readings.items()}
            packed[work_id] = {"index": pack(sizes), **{story: pack(blocks) for story, blocks in readings.items()}}
    (series / "packed-readings.json").write_text(
        json.dumps(packed, indent=2) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    main()

"""Bundle the game for offline play using only Python's standard library."""
from base64 import b64encode
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import sys

root = Path(__file__).resolve().parent
public = root / "public"
dest = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "dist"
dest.mkdir(parents=True, exist_ok=True)
html = (public / "index.html").read_text(encoding="utf-8")
for marker, tag, filename in [
    ('<link rel="stylesheet" href="style.css">', "style", "style.css"),
    ('<script src="ambience.js"></script>', "script", "ambience.js"),
    ('<script src="dance.js"></script>', "script", "dance.js"),
    ('<script src="chapters.js"></script>', "script", "chapters.js"),
    ('<script src="game.js"></script>', "script", "game.js"),
]:
    assert marker in html, f"Missing reference to {filename}"
    content = (public / filename).read_text(encoding="utf-8")
    html = html.replace(marker, f"<{tag}>{content}</{tag}>")
for image in [*public.glob("*.webp"), *public.glob("*.jpg")]:
    mime = "jpeg" if image.suffix == ".jpg" else "webp"
    encoded = b64encode(image.read_bytes()).decode("ascii")
    html = html.replace(image.name, f"data:image/{mime};base64," + encoded)
(dest / "ENCORE-v07.html").write_text(html, encoding="utf-8")
with ZipFile(dest / "ENCORE-v07.zip", "w", compression=ZIP_DEFLATED) as archive:
    for filename in ["README.md", "package_game.py", "smoke.py", "Start.command"]:
        archive.write(root / filename, filename)
    for path in sorted(public.iterdir()):
        if path.is_file():
            archive.write(path, path.relative_to(root))

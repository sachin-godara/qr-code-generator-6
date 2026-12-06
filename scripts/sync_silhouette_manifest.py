"""Sync backend/assets/silhouettes_manifest.json -> frontend/src/engines/clientQR/silhouetteManifest.json."""

from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "backend" / "assets" / "silhouettes_manifest.json"
DST = ROOT / "frontend" / "src" / "engines" / "clientQR" / "silhouetteManifest.json"


def main() -> None:
    if not SRC.exists():
        raise FileNotFoundError(f"Missing canonical manifest: {SRC}")
    DST.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(SRC, DST)
    print(f"Synced {SRC.relative_to(ROOT)} -> {DST.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

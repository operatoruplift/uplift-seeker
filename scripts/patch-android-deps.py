#!/usr/bin/env python3
"""Fix Android library gradle files that AGP 9 rejects.

react-native-snackbar still references proguard-android.txt, which current
Android Gradle Plugin builds refuse to evaluate. Run this after npm install
and before ./gradlew assembleRelease.
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "node_modules" / "react-native-snackbar" / "android" / "build.gradle"
OLD = "getDefaultProguardFile('proguard-android.txt')"
NEW = "getDefaultProguardFile('proguard-android-optimize.txt')"


def main() -> int:
    if not TARGET.exists():
        print(f"Missing {TARGET}. Run npm install first.")
        return 1
    text = TARGET.read_text()
    if NEW in text and OLD not in text:
        print("Snackbar proguard file is already compatible.")
        return 0
    if OLD not in text:
        print("Expected proguard line was not found. Edit the snackbar gradle file by hand.")
        return 1
    TARGET.write_text(text.replace(OLD, NEW))
    print(f"Patched {TARGET}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

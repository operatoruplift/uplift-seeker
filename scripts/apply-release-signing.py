#!/usr/bin/env python3
"""Point the Expo release build type at the Uplift Pulse release keystore.

Run after `npx expo prebuild -p android`. Reads:
  UPLIFT_KEYSTORE (optional, default ~/.uplift-pulse/uplift-pulse-release.keystore)
  UPLIFT_KEY_ALIAS (optional, default uplift-pulse)

Passwords are read from the environment at Gradle time, not written into the repo.
"""

from pathlib import Path
import os
import sys

ROOT = Path(__file__).resolve().parents[1]
GRADLE = ROOT / "android" / "app" / "build.gradle"

RELEASE_CONFIG = """
        release {
            def keystorePath = System.getenv("UPLIFT_KEYSTORE")
            if (keystorePath == null || keystorePath.isEmpty()) {
                keystorePath = System.getProperty("user.home") + "/.uplift-pulse/uplift-pulse-release.keystore"
            }
            storeFile file(keystorePath)
            storePassword System.getenv("UPLIFT_KEYSTORE_PASSWORD")
            def alias = System.getenv("UPLIFT_KEY_ALIAS")
            keyAlias alias != null && !alias.isEmpty() ? alias : "uplift-pulse"
            keyPassword System.getenv("UPLIFT_KEY_PASSWORD")
        }
"""


def main() -> int:
    if not GRADLE.exists():
        print(f"Missing {GRADLE}. Run npx expo prebuild -p android first.", file=sys.stderr)
        return 1
    text = GRADLE.read_text()
    if "UPLIFT_KEYSTORE" in text and "signingConfigs.release" in text.replace(" ", ""):
        print("Release signing already configured.")
        return 0
    if "signingConfigs {" not in text:
        print("Could not find signingConfigs in android/app/build.gradle.", file=sys.stderr)
        return 1

    debug_block_end = text.find("signingConfigs {")
    # Insert the release config just before the closing brace of signingConfigs.
    # Expo's debug config is the first (and usually only) entry.
    marker = "signingConfigs {"
    start = text.find(marker)
    if start < 0:
        print("signingConfigs block not found.", file=sys.stderr)
        return 1
    # Find the matching close at the first line that is just "    }" after the block, by brace count.
    i = start + len(marker)
    depth = 1
    while i < len(text) and depth:
        if text[i] == "{":
            depth += 1
        elif text[i] == "}":
            depth -= 1
        i += 1
    if depth != 0:
        print("Unbalanced signingConfigs braces.", file=sys.stderr)
        return 1
    text = text[: i - 1] + RELEASE_CONFIG + "    }\n" + text[i:]

    old = "signingConfig signingConfigs.debug"
    new = "signingConfig signingConfigs.release"
    # Only the release build type should change. The debug build type stays on debug.
    release_at = text.find("buildTypes {")
    if release_at < 0:
        print("buildTypes block not found.", file=sys.stderr)
        return 1
    release_key = text.find("release {", release_at)
    if release_key < 0:
        print("release build type not found.", file=sys.stderr)
        return 1
    debug_only = text[:release_key]
    release_and_after = text[release_key:]
    if old not in release_and_after:
        print("release build type does not use signingConfigs.debug. Edit it by hand.", file=sys.stderr)
        return 1
    release_and_after = release_and_after.replace(old, new, 1)
    text = debug_only + release_and_after
    GRADLE.write_text(text)
    print(f"Updated {GRADLE}")
    keystore = os.environ.get(
        "UPLIFT_KEYSTORE",
        str(Path.home() / ".uplift-pulse" / "uplift-pulse-release.keystore"),
    )
    if not Path(keystore).exists():
        print(f"Keystore not found yet at {keystore}. Generate it before assembleRelease.", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

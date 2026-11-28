#!/usr/bin/env python3
"""Build a signed, installable APH APK without Android Studio or Gradle.

Pipeline
--------
1. ``aapt2 compile`` every resource in res/  →  flat resource files
2. ``aapt2 link``    with res/ + assets/ + AndroidManifest.xml  →  unsigned base APK
3. ``javac``         MainActivity.java against android.jar (compile only)
4. ``d8``            class files  →  classes.dex
5. re-zip assets + classes.dex into the APK, ``zipalign`` by 4 KB pages
6. ``apksigner``     sign with the project keystore (v1 + v2 + v3)

Toolchain is resolved from environment variables so CI can cache it:
    ANDROID_JAR, BUILD_TOOLS_DIR, JAVA_HOME, APH_KEYSTORE, APH_KS_PASS,
    APH_KEY_ALIAS, OUT_APK

Usage
-----
    python3 android/build_apk.py            # build with defaults
    python3 android/build_apk.py --web-only # only refresh assets/www from backend/webapp
"""

from __future__ import annotations

import argparse
import glob
import os
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ANDROID_DIR = ROOT / "android"
APP_DIR = ANDROID_DIR / "app" / "src" / "main"
BUILD_DIR = ANDROID_DIR / "build"
TOOLS_DIR = ANDROID_DIR / "tools"
KEYSTORE = Path(os.environ.get("APH_KEYSTORE", ANDROID_DIR / "keystore" / "aph-release.jks"))
KS_PASS = os.environ.get("APH_KS_PASS", "aph-demo-pass")
KEY_ALIAS = os.environ.get("APH_KEY_ALIAS", "aph")
PACKAGE = "ye.aph.app"
VERSION_NAME = "1.0.0"
VERSION_CODE = 1
APK_NAME = f"APH-{VERSION_NAME}.apk"


def find_tool(name: str) -> Path:
    build_tools = os.environ.get("BUILD_TOOLS_DIR", str(TOOLS_DIR / "build-tools"))
    for candidate in (
        Path(build_tools) / name,
        Path(build_tools) / f"{name}.bat",
        Path(build_tools) / "lib" / name,
        TOOLS_DIR / name,
    ):
        if candidate.exists():
            return candidate
    found = shutil.which(name)
    if found:
        return Path(found)
    raise SystemExit(
        f"[aph] '{name}' not found. Set BUILD_TOOLS_DIR to Android build-tools "
        f"(e.g. $ANDROID_HOME/build-tools/34.0.0) or run scripts/fetch_android_tools.sh."
    )


def find_android_jar() -> Path:
    env = os.environ.get("ANDROID_JAR")
    if env and Path(env).exists():
        return Path(env)
    for pattern in (
        str(Path(os.environ.get("ANDROID_HOME", "")) / "platforms/*/android.jar"),
        str(TOOLS_DIR / "platforms/*/android.jar"),
    ):
        hits = sorted(glob.glob(pattern))
        if hits:
            return Path(hits[-1])
    raise SystemExit("[aph] android.jar not found — set ANDROID_JAR or run scripts/fetch_android_tools.sh.")


def find_java_home() -> Path:
    env = os.environ.get("JAVA_HOME")
    if env and (Path(env) / "bin" / "javac").exists():
        return Path(env)
    for base in (TOOLS_DIR / "jdk", Path("/usr/lib/jvm")):
        if not base.exists():
            continue
        # The JDK may live directly in the folder or one level down.
        for candidate in [base, *sorted(base.glob("*"))]:
            if (candidate / "bin" / "javac").exists():
                return candidate
    raise SystemExit("[aph] JDK with javac not found — set JAVA_HOME or run scripts/fetch_android_tools.sh.")


def run(cmd: list[str], **kwargs) -> None:
    printable = " ".join(str(c) for c in cmd)
    print(f"[aph] {printable}")
    subprocess.run([str(c) for c in cmd], check=True, **kwargs)


def sync_web_assets() -> None:
    """Copy the Android-targeted web build into assets/www (offline app payload).

    That bundle is built with ``npm run build:android``: relative asset paths,
    HashRouter, the catalog snapshot inlined and no service worker.
    """
    src = Path(os.environ.get("WEB_DIST", ROOT / "web" / "dist-android"))
    if not (src / "index.html").exists():
        raise SystemExit(
            f"[aph] Android web bundle missing at {src} — run 'npm run build:android' (repo root) first."
        )
    index = (src / "index.html").read_text(encoding="utf-8")
    if 'src="./assets/' not in index:
        raise SystemExit("[aph] bundle uses absolute asset paths — rebuild with 'vite build --mode android'.")
    if 'type="module"' in index:
        raise SystemExit(
            "[aph] bundle is an ES module, which a WebView cannot load from file:// — "
            "rebuild with 'vite build --mode android' (classic script build)."
        )
    if (src / "sw.js").exists() and (src / "sw.js").stat().st_size > 0:
        print("[aph] note: sw.js present in the bundle source; it will not be installed in the APK")
    dst = APP_DIR / "assets" / "www"
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(src, dst)
    # Nothing in the packaged app should try to register a worker or show an
    # "install PWA" prompt: the shell is already the installed app.
    for name in ("sw.js", "manifest.webmanifest"):
        target = dst / name
        if target.exists():
            target.unlink()
    print(f"[aph] web assets synced → {dst.relative_to(ROOT)}")


def build_apk() -> Path:
    aapt2 = find_tool("aapt2")
    zipalign = find_tool("zipalign")
    apksigner = find_tool("apksigner")
    android_jar = find_android_jar()
    java_home = find_java_home()
    java = java_home / "bin" / "java"
    javac = java_home / "bin" / "javac"
    keytool = java_home / "bin" / "keytool"
    d8_jar = find_tool("d8.jar")

    res_dir = APP_DIR / "res"
    manifest = APP_DIR / "AndroidManifest.xml"
    assets_dir = APP_DIR / "assets"
    java_src = APP_DIR / "java"

    if BUILD_DIR.exists():
        shutil.rmtree(BUILD_DIR)
    compiled = BUILD_DIR / "res"
    classes = BUILD_DIR / "classes"
    dex_dir = BUILD_DIR / "dex"
    for d in (compiled, classes, dex_dir):
        d.mkdir(parents=True, exist_ok=True)

    # 1. compile resources ---------------------------------------------------
    compiled_zip = BUILD_DIR / "res.zip"
    run([aapt2, "compile", "--dir", res_dir, "-o", compiled_zip])

    # 2. link resources + assets --------------------------------------------
    unsigned = BUILD_DIR / f"{PACKAGE}-unsigned.apk"
    run(
        [
            aapt2,
            "link",
            "-o",
            unsigned,
            "-I",
            android_jar,
            "--manifest",
            manifest,
            "--min-sdk-version",
            "23",
            "--target-sdk-version",
            "34",
            "--version-code",
            str(VERSION_CODE),
            "--version-name",
            VERSION_NAME,
            "-A",
            assets_dir,
            "--java",
            BUILD_DIR / "gen",
            compiled_zip,
        ]
    )

    # 3. compile Java --------------------------------------------------------
    sources = [str(p) for p in java_src.rglob("*.java")]
    # aapt2 emits R.java into the --java folder; compile it with the app sources.
    sources.extend(str(p) for p in (BUILD_DIR / "gen").rglob("R.java"))
    run(
        [
            javac,
            "-source",
            "8",
            "-target",
            "8",
            "-nowarn",
            "-encoding",
            "UTF-8",
            # android.jar goes on the classpath (not the bootclasspath) so javac
            # keeps the JDK's java.lang.invoke support that lambdas need.
            "-classpath",
            android_jar,
            "-d",
            classes,
            *sources,
        ]
    )

    # 4. dex -----------------------------------------------------------------
    class_files = [str(p) for p in classes.rglob("*.class")]
    run(
        [
            java,
            "-cp",
            d8_jar,
            "com.android.tools.r8.D8",
            "--min-api",
            "23",
            "--output",
            dex_dir,
            "--lib",
            android_jar,
            *class_files,
        ]
    )

    # 5. pack classes.dex into the APK, then align --------------------------
    with zipfile.ZipFile(unsigned, "a", zipfile.ZIP_DEFLATED) as zf:
        zf.write(dex_dir / "classes.dex", "classes.dex")

    aligned = BUILD_DIR / f"{PACKAGE}-aligned.apk"
    z_env = os.environ.copy()
    z_env["LD_LIBRARY_PATH"] = os.pathsep.join(
        [str(zipalign.parent / "lib64"), str(zipalign.parent / "lib"), z_env.get("LD_LIBRARY_PATH", "")]
    ).strip(os.pathsep)
    run([zipalign, "-p", "-f", "4", unsigned, aligned], env=z_env)

    # 6. sign ----------------------------------------------------------------
    KEYSTORE.parent.mkdir(parents=True, exist_ok=True)
    if not KEYSTORE.exists():
        run(
            [
                keytool,
                "-genkeypair",
                "-keystore",
                KEYSTORE,
                "-alias",
                KEY_ALIAS,
                "-keyalg",
                "RSA",
                "-keysize",
                "2048",
                "-validity",
                "10000",
                "-storepass",
                KS_PASS,
                "-keypass",
                KS_PASS,
                "-dname",
                "CN=Abdulmajeedpharma, OU=APH, O=APH, L=Sanaa, C=YE",
            ]
        )

    out_apk = Path(os.environ.get("OUT_APK", BUILD_DIR / APK_NAME))
    out_apk.parent.mkdir(parents=True, exist_ok=True)
    signed = BUILD_DIR / "signed.apk"
    run(
        [
            apksigner,
            "sign",
            "--ks",
            KEYSTORE,
            "--ks-pass",
            f"pass:{KS_PASS}",
            "--ks-key-alias",
            KEY_ALIAS,
            "--key-pass",
            f"pass:{KS_PASS}",
            "--min-sdk-version",
            "23",
            "--v1-signing-enabled",
            "true",
            "--v2-signing-enabled",
            "true",
            "--v3-signing-enabled",
            "true",
            "--out",
            signed,
            aligned,
        ],
        env=_java_env(java_home),
    )

    run([apksigner, "verify", "--verbose", "--min-sdk-version", "23", signed], env=_java_env(java_home))

    shutil.copy2(signed, out_apk)
    size_mb = out_apk.stat().st_size / (1024 * 1024)
    print(f"\n[aph] ✅ APK built: {out_apk} ({size_mb:.2f} MB)")
    return out_apk


def _java_env(java_home: Path) -> dict:
    env = os.environ.copy()
    env["JAVA_HOME"] = str(java_home)
    env["PATH"] = f"{java_home / 'bin'}{os.pathsep}{env.get('PATH', '')}"
    apksigner = find_tool("apksigner")
    env["LD_LIBRARY_PATH"] = os.pathsep.join(
        [str(apksigner.parent / "lib64"), str(apksigner.parent / "lib"), env.get("LD_LIBRARY_PATH", "")]
    ).strip(os.pathsep)
    return env


def main() -> int:
    parser = argparse.ArgumentParser(description="Build the APH Android APK")
    parser.add_argument("--web-only", action="store_true", help="only refresh assets/www")
    parser.add_argument("--no-sync", action="store_true", help="reuse existing assets/www")
    args = parser.parse_args()

    if not args.no_sync:
        sync_web_assets()
    if args.web_only:
        return 0
    build_apk()
    return 0


if __name__ == "__main__":
    sys.exit(main())

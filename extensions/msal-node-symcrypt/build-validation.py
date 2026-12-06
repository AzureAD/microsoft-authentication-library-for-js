"""Build one private validation prebuild, offline, using the official release archive."""
import argparse
import hashlib
import platform
import subprocess
import sys
import tarfile
import zipfile
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("archive", type=Path)
parser.add_argument("node_include", type=Path)
parser.add_argument("--node-lib", type=Path, help="Windows x64 import library for node.exe")
args = parser.parse_args()
windows = sys.platform == "win32"
if sys.platform not in ("win32", "linux") or platform.machine().lower() not in ("amd64", "x86_64"):
    parser.error("Only Windows x64 and Linux glibc x64 are validation targets")
expected = ("90ea7631331d23a43e0abc7f7af89b44bda67cfa183a70a8b76d988d9d3036b8" if windows
            else "c3aa92e01a3c15e33b54ca3d5e49b62076a72d4e84b3b80e2f8f4d6877427269")
if hashlib.sha256(args.archive.read_bytes()).hexdigest() != expected:
    parser.error("Wrong SymCrypt v103.13.0 archive")
root = Path(__file__).resolve().parent
build = root / "build"
build.mkdir(exist_ok=True)
out = root / "prebuild" / (sys.platform + "-x64")
out.mkdir(parents=True, exist_ok=True)
lib = "dll/symcrypt.dll" if windows else "lib/libsymcrypt.so.103.13.0"
with (zipfile.ZipFile(args.archive) if windows else tarfile.open(args.archive)) as archive:
    names = archive.namelist() if windows else archive.getnames()
    for name in names:
        rel = name.removeprefix("./").replace("\\", "/")
        if rel in ("LICENSE.txt", "NOTICE.txt", lib):
            target = out / Path(rel).name
        elif rel.startswith("inc/") and len(Path(rel).parts) == 2:
            target = build / Path(rel).name
        else:
            continue
        if rel.endswith("/") or (not windows and not archive.getmember(name).isfile()):
            continue
        target.write_bytes(archive.read(name) if windows else archive.extractfile(name).read())
includes = [str(args.node_include.resolve()), str(build)]
addon = str(out / "signer.node")
if windows:
    if not args.node_lib:
        parser.error("--node-lib is required on Windows")
    cmd = ["cl", "/nologo", "/std:c++17", "/EHsc", "/MT", "/O2", "/LD", "/DNAPI_VERSION=8",
           *["/I" + i for i in includes], str(root / "signer.cc"), str(args.node_lib.resolve()),
           "/link", "/OUT:" + addon, "/IMPLIB:" + str(build / "signer.lib")]
else:
    cmd = ["c++", "-std=c++17", "-O2", "-fPIC", "-fvisibility=hidden", "-shared", "-DNAPI_VERSION=8",
           *["-I" + i for i in includes], str(root / "signer.cc"), "-ldl", "-o", addon]
subprocess.run(cmd, check=True, cwd=build)
(out / "signer.sha256").write_text(hashlib.sha256(Path(addon).read_bytes()).hexdigest(), encoding="ascii")

#!/usr/bin/env python3
"""Install the pinned microwind snapshot with portable names and local links."""

import argparse
import hashlib
import json
from os.path import lexists
from pathlib import Path, PurePosixPath
import posixpath
import re
import tempfile
from urllib.parse import quote, unquote, urlsplit, urlunsplit


COLLECTION = Path(__file__).resolve().parents[1]
FRONTMATTER = re.compile(r"\A---\r?\n.*?\r?\n---(?:\r?\n|\Z)", re.DOTALL)
LINK = re.compile(r"(?P<open>!?\[[^\]\n]*\]\()(?P<target>[^\s)]+)(?P<close>\))")


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def source_path(root, relative):
    path = PurePosixPath(relative)
    if path.is_absolute() or ".." in path.parts:
        raise ValueError(f"Unsafe snapshot path: {relative}")
    result = root.joinpath(*path.parts)
    if not result.resolve().is_relative_to(root.resolve()):
        raise ValueError(f"Snapshot path escapes its root: {relative}")
    return result


def tree_hashes(root):
    return {
        p.relative_to(root).as_posix(): sha256(p.read_bytes())
        for p in sorted(root.rglob("*")) if p.is_file()
    }


def installed_files(upstream, item, names, repository, commit):
    source = source_path(upstream, item["path"])
    files = {}
    for path in sorted(source.rglob("*")):
        if not path.is_file():
            continue
        relative = path.relative_to(source).as_posix()
        payload = path.read_bytes()
        if path.suffix == ".md":
            text = payload.decode("utf-8-sig" if relative == "SKILL.md" else "utf-8")
            if relative == "SKILL.md":
                front = FRONTMATTER.match(text)
                if front:
                    header = re.sub(
                        r"(?m)^name:[^\r\n]*", "name: " + item["installed_name"],
                        front.group(), count=1,
                    )
                    text = header + text[front.end():]
                else:
                    description = json.dumps(item["description"], ensure_ascii=False)
                    text = f"---\nname: {item['installed_name']}\ndescription: {description}\n---\n\n{text}"

            def rewrite(match):
                target = urlsplit(match["target"])
                if target.scheme or target.netloc or not target.path or target.path.startswith("/"):
                    return match.group()
                resolved = posixpath.normpath(posixpath.join(
                    item["path"], posixpath.dirname(relative), unquote(target.path)
                ))
                if resolved == ".." or resolved.startswith("../"):
                    return match.group()
                for skill_path, installed_name in names.items():
                    if resolved == skill_path or resolved.startswith(skill_path + "/"):
                        if skill_path == item["path"]:
                            return match.group()
                        suffix = resolved[len(skill_path):].lstrip("/")
                        destination = posixpath.join(installed_name, suffix)
                        base = posixpath.join(item["installed_name"], posixpath.dirname(relative))
                        rewritten = quote(posixpath.relpath(destination, base))
                        if target.path.endswith("/"):
                            rewritten += "/"
                        break
                else:
                    target_path = source_path(upstream, resolved)
                    if not target_path.exists():
                        return match.group()
                    kind = "tree" if target_path.is_dir() else "blob"
                    rewritten = f"{repository}/{kind}/{commit}/{quote(resolved)}"
                url = urlunsplit(("", "", rewritten, target.query, target.fragment))
                return match["open"] + url + match["close"]

            text = LINK.sub(rewrite, text)
            payload = text.encode("utf-8")
        files[relative] = payload
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dest", type=Path, default=Path.home() / ".agents" / "skills")
    parser.add_argument("--verify", action="store_true", help="Verify an existing installation only")
    args = parser.parse_args()
    upstream = COLLECTION / "upstream"
    manifest = json.loads((COLLECTION / "manifest.json").read_text(encoding="utf-8"))
    actual = tree_hashes(upstream)
    if actual != manifest["files_sha256"]:
        raise SystemExit("Snapshot file inventory or SHA-256 mismatch")
    names = {item["path"]: item["installed_name"] for item in manifest["skills"]}
    if len(names) != len(manifest["skills"]) or len(set(names.values())) != len(names):
        raise SystemExit("Duplicate skills or installation names in the manifest")
    repository = manifest["repository"]
    commit = manifest["commit"]
    dest = args.dest.resolve()
    prepared = []
    for item in manifest["skills"]:
        name = item["installed_name"]
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", name) or len(name) > 64:
            raise SystemExit(f"Invalid installed name: {name}")
        files = installed_files(upstream, item, names, repository, commit)
        expected = {p: sha256(data) for p, data in files.items()}
        destination = dest / name
        present = lexists(destination)
        if present and tree_hashes(destination) != expected:
            raise SystemExit(f"Existing destination differs; no files replaced: {destination}")
        if args.verify and not present:
            raise SystemExit(f"Missing installed skill: {destination}")
        prepared.append((destination, files, expected, present))
    if not args.verify and any(not present for _, _, _, present in prepared):
        dest.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix=".microwind-install-", dir=dest.parent) as staging:
            stage = Path(staging).resolve()
            for destination, files, expected, present in prepared:
                if present:
                    continue
                staged = source_path(stage, destination.name)
                for relative, payload in files.items():
                    target = source_path(staged, relative)
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(payload)
                if tree_hashes(staged) != expected:
                    raise SystemExit(f"Staged file verification failed: {staged}")
            for destination, _, expected, present in prepared:
                if present:
                    continue
                if lexists(destination):
                    if tree_hashes(destination) != expected:
                        raise SystemExit(f"Destination appeared during installation: {destination}")
                    continue
                source_path(stage, destination.name).rename(destination)
    total_files = sum(len(files) for _, files, _, _ in prepared)
    print(f"{'Verified' if args.verify else 'Installed/verified'} {len(prepared)} skills, {total_files} files: {args.dest}")


if __name__ == "__main__":
    main()

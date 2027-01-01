#!/usr/bin/env python3
"""Upload changed project files to GitHub using credentials from update.env.

Multiple profiles can be configured with GITHUB_ACCOUNTS=default,contributor
and keys such as GITHUB_TOKEN_CONTRIBUTOR, GITHUB_REPO_URL_CONTRIBUTOR, and
GITHUB_BRANCH_CONTRIBUTOR. A non-default profile must set its own repository
(for a contributor, point it at their fork). Select one with --account
contributor. Each uploaded commit gets one random Co-authored-by trailer from
the valid addresses in GITHUB_EMAILS. The selected account token still controls
who pushes; the trailer only records co-authorship.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import fnmatch
import json
import os
import random
import re
import stat
import sys
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parent
API_ROOT = "https://api.github.com"
MAX_BLOB_SIZE = 100 * 1024 * 1024
COMMIT_TYPES = (
    "feat",
    "fix",
    "docs",
    "style",
    "refactor",
    "perf",
    "test",
    "build",
    "ci",
    "chore",
    "revert",
)


@dataclass(frozen=True)
class UploadFile:
    path: str
    local_path: Path
    mode: str
    size: int


@dataclass(frozen=True)
class UploadPlan:
    branch: str
    reference_exists: bool
    base_commit: str
    base_tree: str
    changes: tuple[tuple[UploadFile, str], ...]


@dataclass(frozen=True)
class IgnoreRule:
    base: str
    pattern: str
    negated: bool
    directory_only: bool
    has_slash: bool


class UploadError(Exception):
    def __init__(self, message: str, status_code: int | None = None):
        super().__init__(message)
        self.status_code = status_code


def read_env_file(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    try:
        lines = path.read_text(encoding="utf-8").splitlines()
    except OSError as error:
        raise UploadError(f"Cannot read settings file: {path}") from error

    for line in lines:
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if value.startswith(("'", '"')) and value.endswith(value[0]):
            value = value[1:-1]
        if key:
            values[key] = value
    return values


def repository_owner_name(repo_url: str) -> tuple[str, str]:
    https_match = re.fullmatch(
        r"https://github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+?)(?:\.git)?/?",
        repo_url,
    )
    ssh_match = re.fullmatch(
        r"git@github\.com:([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+?)(?:\.git)?",
        repo_url,
    )
    match = https_match or ssh_match
    if not match:
        raise UploadError(
            "GITHUB_REPO_URL must be a GitHub HTTPS or SSH repository URL."
        )
    return match.group(1), match.group(2)


def destination_prefix(value: str) -> str:
    if not value:
        return ""
    if value.startswith("/"):
        raise UploadError("GITHUB_DESTINATION_PATH must be a relative repository path.")
    parts = value.replace("\\", "/").split("/")
    if any(part in ("", ".", "..") for part in parts):
        raise UploadError("GITHUB_DESTINATION_PATH contains an invalid path component.")
    return "/".join(parts) + "/"


def raise_walk_error(error: OSError) -> None:
    raise error


def read_ignore_rules(path: Path, base: str) -> list[IgnoreRule]:
    try:
        lines = path.read_text(encoding="utf-8").splitlines()
    except OSError as error:
        raise UploadError(f"Cannot read ignore rules {path}: {error}") from error

    rules = []
    for line in lines:
        if not line or line.startswith("#"):
            continue
        negated = line.startswith("!")
        pattern = line[1:] if negated else line
        if not pattern:
            continue
        directory_only = pattern.endswith("/")
        pattern = pattern.rstrip("/")
        anchored = pattern.startswith("/")
        pattern = pattern.lstrip("/")
        if not pattern:
            continue
        rules.append(
            IgnoreRule(
                base=base,
                pattern=pattern,
                negated=negated,
                directory_only=directory_only,
                has_slash=anchored or "/" in pattern,
            )
        )
    return rules


def rule_matches(rule: IgnoreRule, relative_path: str, is_directory: bool) -> bool:
    if rule.base:
        if relative_path == rule.base:
            path_from_base = ""
        elif relative_path.startswith(rule.base + "/"):
            path_from_base = relative_path[len(rule.base) + 1 :]
        else:
            return False
    else:
        path_from_base = relative_path
    if not path_from_base:
        return False

    components = path_from_base.split("/")
    candidates = [
        ("/".join(components[:index]), index < len(components) or is_directory)
        for index in range(1, len(components) + 1)
    ]
    for candidate, candidate_is_directory in candidates:
        if rule.directory_only and not candidate_is_directory:
            continue
        if rule.has_slash:
            matches = fnmatch.fnmatchcase(candidate, rule.pattern)
        else:
            matches = fnmatch.fnmatchcase(candidate.rsplit("/", 1)[-1], rule.pattern)
        if matches:
            return True
    return False


def is_ignored(relative_path: str, is_directory: bool, rules: list[IgnoreRule]) -> bool:
    ignored = False
    for rule in rules:
        if rule_matches(rule, relative_path, is_directory):
            ignored = not rule.negated
    return ignored


def collect_files(root: Path, prefix: str) -> list[UploadFile]:
    files: list[UploadFile] = []
    inherited_rules: dict[str, list[IgnoreRule]] = {"": []}
    for directory, directory_names, file_names in os.walk(
        root, topdown=True, followlinks=False, onerror=raise_walk_error
    ):
        current = Path(directory)
        directory_relative = current.relative_to(root).as_posix()
        if directory_relative == ".":
            directory_relative = ""
        rules = list(inherited_rules.get(directory_relative, []))
        local_ignore = current / ".gitignore"
        if local_ignore.is_file():
            rules.extend(read_ignore_rules(local_ignore, directory_relative))
        inherited_rules[directory_relative] = rules

        kept_directories: list[str] = []
        for name in directory_names:
            path = current / name
            if name == ".git":
                continue
            if path.is_symlink():
                file_names.append(name)
            elif not is_ignored(
                (Path(directory_relative) / name).as_posix()
                if directory_relative
                else name,
                True,
                rules,
            ):
                kept_directories.append(name)
                child_relative = (
                    (Path(directory_relative) / name).as_posix()
                    if directory_relative
                    else name
                )
                inherited_rules[child_relative] = rules
        directory_names[:] = kept_directories

        for name in file_names:
            local_path = current / name
            relative = local_path.relative_to(root).as_posix()
            if relative in ("uploader.env", "update.env"):
                continue
            if name != ".gitignore" and is_ignored(relative, False, rules):
                continue

            try:
                file_stat = local_path.lstat()
            except OSError as error:
                raise UploadError(f"Cannot inspect {relative}: {error}") from error

            if stat.S_ISLNK(file_stat.st_mode):
                mode = "120000"
                size = len(os.fsencode(os.readlink(local_path)))
            elif stat.S_ISREG(file_stat.st_mode):
                mode = "100755" if file_stat.st_mode & 0o111 else "100644"
                size = file_stat.st_size
            else:
                continue

            if size > MAX_BLOB_SIZE:
                print(
                    f"Excluded oversized file ({size:,} bytes): {relative}"
                )
                continue
            files.append(
                UploadFile(
                    path=prefix + relative,
                    local_path=local_path,
                    mode=mode,
                    size=size,
                )
            )
    return sorted(files, key=lambda item: item.path)


class GitHubApi:
    def __init__(self, token: str, owner: str, repo: str):
        self.token = token
        self.repo_api = (
            f"{API_ROOT}/repos/{urllib.parse.quote(owner, safe='')}/"
            f"{urllib.parse.quote(repo, safe='')}"
        )

    def request(
        self, method: str, path: str, payload: dict | None = None
    ) -> dict | list:
        return self._request(self.repo_api + path, method, payload)

    def _request(
        self, url: str, method: str, payload: dict | None = None
    ) -> dict | list:
        body = None if payload is None else json.dumps(payload).encode("utf-8")
        request = urllib.request.Request(
            url,
            data=body,
            method=method,
            headers={
                "Accept": "application/vnd.github+json",
                "Authorization": f"Bearer {self.token}",
                "Content-Type": "application/json",
                "User-Agent": "FlowCode-project-uploader",
                "X-GitHub-Api-Version": "2022-11-28",
            },
        )
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                content = response.read()
        except urllib.error.HTTPError as error:
            content = error.read()
            try:
                message = json.loads(content).get("message", str(error))
            except (json.JSONDecodeError, AttributeError):
                message = str(error)
            raise UploadError(
                f"GitHub API returned HTTP {error.code}: {message}",
                status_code=error.code,
            ) from error
        except urllib.error.URLError as error:
            raise UploadError(f"GitHub API request failed: {error.reason}") from error

        if not content:
            return {}
        try:
            result = json.loads(content)
        except json.JSONDecodeError as error:
            raise UploadError("GitHub API returned invalid JSON.") from error
        if not isinstance(result, (dict, list)):
            raise UploadError("GitHub API returned an unexpected response.")
        return result


def available_accounts(settings: dict[str, str]) -> list[str]:
    configured = settings.get("GITHUB_ACCOUNTS", "")
    if configured:
        accounts = [name.strip() for name in configured.split(",") if name.strip()]
    else:
        accounts = []
        if settings.get("GITHUB_TOKEN"):
            accounts.append("default")
        for key in settings:
            if key.startswith("GITHUB_TOKEN_"):
                name = key.removeprefix("GITHUB_TOKEN_").lower()
                if name and name not in accounts:
                    accounts.append(name)
    if not accounts:
        return ["default"]
    return accounts


def choose_account(settings: dict[str, str], requested: str | None) -> str:
    accounts = available_accounts(settings)
    if requested:
        if requested not in accounts:
            raise UploadError(
                f"Unknown account profile {requested!r}. Available profiles: "
                + ", ".join(accounts)
            )
        return requested

    default = settings.get("GITHUB_DEFAULT_ACCOUNT", "")
    if default in accounts:
        return default
    if len(accounts) == 1:
        return accounts[0]
    if not sys.stdin.isatty():
        raise UploadError(
            "Choose an account with --account. Available profiles: "
            + ", ".join(accounts)
        )

    print("Available accounts:")
    for index, name in enumerate(accounts, 1):
        print(f"  {index}. {name}")
    choice = input("Select account number: ").strip()
    if not choice.isdigit() or not 1 <= int(choice) <= len(accounts):
        raise UploadError("Invalid account selection.")
    return accounts[int(choice) - 1]


def account_settings(settings: dict[str, str], account: str) -> dict[str, str]:
    suffix = account.upper().replace("-", "_")

    def value(key: str) -> str:
        profile_value = settings.get(f"{key}_{suffix}", "")
        if account != "default":
            if key in ("GITHUB_REPO_URL", "GITHUB_COMMIT_NAME", "GITHUB_COMMIT_EMAIL"):
                return profile_value
            return profile_value or settings.get(key, "")
        return settings.get(f"{key}_DEFAULT", settings.get(key, ""))

    profile = {
        "GITHUB_REPO_URL": value("GITHUB_REPO_URL"),
        "GITHUB_TOKEN": settings.get(f"GITHUB_TOKEN_{suffix}", "")
        or (settings.get("GITHUB_TOKEN", "") if account == "default" else ""),
        "GITHUB_BRANCH": value("GITHUB_BRANCH"),
        "GITHUB_DESTINATION_PATH": value("GITHUB_DESTINATION_PATH"),
        "GITHUB_COMMIT_NAME": value("GITHUB_COMMIT_NAME"),
        "GITHUB_COMMIT_EMAIL": value("GITHUB_COMMIT_EMAIL"),
    }
    if not profile["GITHUB_REPO_URL"]:
        raise UploadError(f"GITHUB_REPO_URL is missing for account {account!r}.")
    if not profile["GITHUB_TOKEN"]:
        raise UploadError(f"GITHUB_TOKEN is missing for account {account!r}.")
    return profile


def random_coauthor_email(settings: dict[str, str]) -> str:
    emails = [
        email.strip()
        for email in settings.get("GITHUB_EMAILS", "").split(",")
        if re.fullmatch(r"[^@\s,]+@[^@\s,]+", email.strip())
    ]
    if not emails:
        raise UploadError(
            "GITHUB_EMAILS must contain at least one valid email for the co-author trailer."
        )
    return random.choice(emails)


def add_random_coauthor(message: str, settings: dict[str, str]) -> tuple[str, str]:
    email = random_coauthor_email(settings)
    trailer = f"Co-authored-by: Contributor <{email}>"
    return f"{message.rstrip()}\n\n{trailer}", email


def validate_commit_message(message: str) -> str:
    message = message.strip()
    allowed = "|".join(COMMIT_TYPES)
    if not re.match(rf"^(?:{allowed})(?:\([^)]+\))?:\s+\S", message):
        raise UploadError(
            "Commit message must follow Conventional Commits, for example "
            "'fix: correct uploader behavior' or 'docs: explain account setup'."
        )
    return message


def get_commit_message(message: str | None, settings: dict[str, str]) -> str:
    message = message or settings.get("GITHUB_COMMIT_MESSAGE") or None
    if message is None:
        if not sys.stdin.isatty():
            raise UploadError(
                "Provide --message in Conventional Commits format "
                "(for example: --message 'fix: correct uploader behavior')."
            )
        message = input(
            "Commit message (Conventional Commits, e.g. fix: describe the repair): "
        )
    return validate_commit_message(message)


def git_blob_sha(data: bytes) -> str:
    header = f"blob {len(data)}\0".encode("ascii")
    return hashlib.sha1(header + data).hexdigest()


def file_contents(item: UploadFile) -> bytes:
    try:
        return (
            os.fsencode(os.readlink(item.local_path))
            if item.mode == "120000"
            else item.local_path.read_bytes()
        )
    except OSError as error:
        raise UploadError(f"Cannot read {item.path}: {error}") from error


def read_remote_tree(api: GitHubApi, tree_sha: str) -> dict[str, dict]:
    tree = api.request("GET", f"/git/trees/{tree_sha}?recursive=1")
    if not tree.get("truncated"):
        entries = tree.get("tree", [])
        if not isinstance(entries, list):
            raise UploadError("GitHub API returned an invalid Git tree.")
        return {
            entry["path"]: entry
            for entry in entries
            if entry.get("type") == "blob" and isinstance(entry.get("path"), str)
        }

    # Recursive tree responses are capped by GitHub; walk subtrees when truncated.
    result: dict[str, dict] = {}
    pending = [("", tree_sha)]
    while pending:
        parent, current_sha = pending.pop()
        current_tree = api.request("GET", f"/git/trees/{current_sha}")
        entries = current_tree.get("tree", [])
        if not isinstance(entries, list):
            raise UploadError("GitHub API returned an invalid Git tree.")
        for entry in entries:
            path = f"{parent}/{entry['path']}" if parent else entry["path"]
            if entry.get("type") == "tree":
                pending.append((path, entry["sha"]))
            elif entry.get("type") == "blob":
                result[path] = entry
    return result


def plan_upload(
    api: GitHubApi, files: list[UploadFile], branch_override: str
) -> UploadPlan:
    repository = api.request("GET", "")
    branch = branch_override or repository.get("default_branch") or "main"
    encoded_branch = urllib.parse.quote(branch, safe="")

    try:
        reference = api.request("GET", f"/git/ref/heads/{encoded_branch}")
    except UploadError as error:
        if error.status_code != 404:
            raise
        reference_exists = False
        base_branch = repository.get("default_branch") or "main"
        base_reference = api.request(
            "GET",
            f"/git/ref/heads/{urllib.parse.quote(base_branch, safe='')}",
        )
    else:
        reference_exists = True
        base_reference = reference

    base_commit = base_reference["object"]["sha"]
    commit = api.request("GET", f"/git/commits/{base_commit}")
    base_tree = commit["tree"]["sha"]
    remote_files = read_remote_tree(api, base_tree)
    changes: list[tuple[UploadFile, str]] = []
    for item in files:
        data = file_contents(item)
        local_sha = git_blob_sha(data)
        remote = remote_files.get(item.path)
        if remote and remote.get("sha") == local_sha and remote.get("mode") == item.mode:
            continue
        changes.append((item, local_sha))

    return UploadPlan(
        branch=branch,
        reference_exists=reference_exists,
        base_commit=base_commit,
        base_tree=base_tree,
        changes=tuple(changes),
    )


def upload(
    api: GitHubApi,
    plan: UploadPlan,
    commit_message: str,
    commit_name: str,
    commit_email: str,
) -> str:
    tree_entries = []
    for item, planned_sha in plan.changes:
        data = file_contents(item)
        if git_blob_sha(data) != planned_sha:
            raise UploadError(f"{item.path} changed after the upload plan was created.")
        blob = api.request(
            "POST",
            "/git/blobs",
            {
                "content": base64.b64encode(data).decode("ascii"),
                "encoding": "base64",
            },
        )
        tree_entries.append(
            {
                "path": item.path,
                "mode": item.mode,
                "type": "blob",
                "sha": blob["sha"],
            }
        )
        print(f"Uploading changed file: {item.path}")

    tree = api.request(
        "POST",
        "/git/trees",
        {"base_tree": plan.base_tree, "tree": tree_entries},
    )

    commit_payload: dict = {
        "message": commit_message,
        "tree": tree["sha"],
        "parents": [plan.base_commit],
    }
    if commit_name and commit_email:
        identity = {"name": commit_name, "email": commit_email}
        commit_payload["author"] = identity
        commit_payload["committer"] = identity
    commit = api.request("POST", "/git/commits", commit_payload)
    encoded_branch = urllib.parse.quote(plan.branch, safe="")
    if plan.reference_exists:
        api.request(
            "PATCH",
            f"/git/refs/heads/{encoded_branch}",
            {"sha": commit["sha"], "force": False},
        )
    else:
        api.request(
            "POST",
            "/git/refs",
            {"ref": f"refs/heads/{plan.branch}", "sha": commit["sha"]},
        )
    return plan.branch


def main() -> int:
    parser = argparse.ArgumentParser(
        description=(
            "Upload only new or changed working-tree files to GitHub using update.env; "
            "files larger than 100 MiB are skipped."
        )
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="compare with GitHub and list changes without uploading",
    )
    parser.add_argument(
        "--account",
        help="account profile from GITHUB_ACCOUNTS (for example: contributor)",
    )
    parser.add_argument(
        "--message",
        help="required for upload; use Conventional Commits, e.g. 'fix: repair upload'",
    )
    args = parser.parse_args()

    try:
        env_path = Path(
            os.environ.get("UPLOADER_ENV_FILE", str(PROJECT_ROOT / "update.env"))
        )
        settings = read_env_file(env_path)
        account = choose_account(settings, args.account)
        profile = account_settings(settings, account)
        owner, repo = repository_owner_name(profile["GITHUB_REPO_URL"])
        prefix = destination_prefix(profile["GITHUB_DESTINATION_PATH"])
        files = collect_files(PROJECT_ROOT, prefix)
        total_size = sum(item.size for item in files)

        api = GitHubApi(profile["GITHUB_TOKEN"], owner, repo)
        plan = plan_upload(api, files, profile["GITHUB_BRANCH"])
        print(f"Repository: {owner}/{repo}")
        print(f"Account: {account}")
        print(f"Branch: {plan.branch}")
        print(f"Destination: {prefix or '/'}")
        print(
            f"Scanned: {len(files)} files | {total_size:,} bytes; "
            f"changed: {len(plan.changes)}"
        )
        print(
            "Excluded: root update.env, uploader.env, .git metadata, "
            ".gitignore matches, and files larger than 100 MiB"
        )
        print("Changed files:")
        for item, _ in plan.changes:
            print(f"  {item.path}")

        if args.dry_run:
            return 0
        if not plan.changes:
            print("Already up to date; no upload needed.")
            return 0
        commit_message = get_commit_message(args.message, settings)
        commit_message, coauthor_email = add_random_coauthor(commit_message, settings)
        print(f"Co-author trailer: Contributor <{coauthor_email}>")
        print("Remote-only files are preserved; deleted local files are not removed.")
        if input("Type UPLOAD to upload these changed files: ") != "UPLOAD":
            print("Cancelled; nothing was uploaded.")
            return 1

        branch = upload(
            api,
            plan,
            commit_message,
            profile["GITHUB_COMMIT_NAME"],
            profile["GITHUB_COMMIT_EMAIL"],
        )
        print(f"Upload complete on branch {branch}.")
        return 0
    except (UploadError, OSError) as error:
        print(f"Upload failed: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

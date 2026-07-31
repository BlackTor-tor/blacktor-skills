---
name: migrate-codex-user-data-windows
description: "Use when relocating Codex durable user data on Windows to another local NTFS drive, especially after disk-space pressure, a drive change, process-lock errors, SQLite WAL files, or a need for a safe rollback. Do not use for moving the Codex application package or generic cache cleanup."
---

# Migrate Codex User Data on Windows

## Principle

Use a cold copy and an NTFS directory junction so Codex retains its expected path while data lives on another drive. Do not assume the desktop app honors `CODEX_HOME`.

## Scope and gates

Migrate only the confirmed durable root, commonly `%USERPROFILE%\.codex`. Never move `WindowsApps`, `%LOCALAPPDATA%\Packages`, the installed application, all of `AppData`, or global `TEMP`/`TMP`.

Stop and ask for direction when the source is already a reparse point; the target is not a new, dedicated, fixed local NTFS directory; the target contains unrelated files; a writer still holds files after a normal exit; or the user has not authorized the rename/junction switch. Keep the target private to the current user, SYSTEM, and local Administrators. Never display or manually alter credentials, tokens, or SQLite contents.

## Cold-copy workflow

1. Show the source, target, existing link state, volume type, free space, and target ACL. Reject `source == target`, a target inside the source, removable/network/synced storage, and broad `Everyone`, `Authenticated Users`, or `Users` access.
2. Ask the user to quit Codex completely. Identify PIDs by executable path or command line; prefer normal exit and end only confirmed Codex processes. If a lock persists, stop and locate it with Resource Monitor or `handle.exe`. Never force-close an individual handle.
3. Create the empty target, restrict its ACL, and then copy the whole tree while every writer is stopped. Keep each SQLite database with its `-wal` and `-shm` sidecars. Do not use `/MIR`, `/PURGE`, or an online copy.
4. Reject Robocopy failures (`>= 8`) and also its extra-file or mismatch bits (`2` or `4`). Compare source and target file count/bytes, then perform and validate one final cold incremental copy before switching.

```powershell
$src = Join-Path $env:USERPROFILE '.codex'
$dst = 'F:\CodexData\.codex'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupLeaf = ".codex.backup-$stamp"
$backup = Join-Path (Split-Path -Parent $src) $backupLeaf
$userSid = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$allowedSids = @($userSid, 'S-1-5-18', 'S-1-5-32-544')

function Assert-AllowedAcl([string]$path, [string[]]$allowedSids) {
  foreach ($rule in (Get-Acl -LiteralPath $path).Access) {
    try { $sid = $rule.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value }
    catch { throw "Unresolved ACL identity: $path" }
    if ($allowedSids -notcontains $sid) { throw "Unexpected ACL identity $sid on $path" }
  }
}

if (Test-Path -LiteralPath $dst) { throw "Target already exists: $dst" }
New-Item -ItemType Directory -Force -Path $dst | Out-Null
& icacls $dst /inheritance:r | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Could not remove inherited target ACLs' }
& icacls $dst /grant:r "*${userSid}:(OI)(CI)F" '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Could not set private target ACLs' }
Assert-AllowedAcl $dst $allowedSids

function Get-TreeStats([string]$path) {
  $files = @(Get-ChildItem -LiteralPath $path -Force -Recurse -File)
  [PSCustomObject]@{ Files = $files.Count; Bytes = [int64](($files | Measure-Object -Property Length -Sum).Sum) }
}

function Assert-PrivateTree([string]$path, [string[]]$allowedSids) {
  foreach ($item in @((Get-Item -LiteralPath $path -Force), (Get-ChildItem -LiteralPath $path -Force -Recurse))) {
    Assert-AllowedAcl $item.FullName $allowedSids
  }
}

function Copy-Cold([string]$from, [string]$to) {
  robocopy $from $to /E /COPY:DATS /DCOPY:DAT /XJ /R:2 /W:2
  $code = $LASTEXITCODE
  if ($code -ge 8 -or ($code -band 6)) { throw "Unsafe Robocopy result: $code" }
  $left = Get-TreeStats $from
  $right = Get-TreeStats $to
  if ($left.Files -ne $right.Files -or $left.Bytes -ne $right.Bytes) { throw 'Tree statistics differ' }
  Assert-PrivateTree $to $allowedSids
}

Copy-Cold $src $dst
# Run the same cold copy again after all writers are confirmed stopped.
Copy-Cold $src $dst
```

## Atomic switch and verification

After the final validation, rename the source to `$backupLeaf`. Create the junction only when the original path no longer exists. Verify `LinkType` is `Junction` and its target exactly equals `$dst`. Use a recovery guard like this:

```powershell
Rename-Item -LiteralPath $src -NewName $backupLeaf -ErrorAction Stop
try {
  New-Item -ItemType Junction -Path $src -Target $dst -ErrorAction Stop | Out-Null
  $link = Get-Item -LiteralPath $src -Force
  if ($link.LinkType -ne 'Junction' -or @($link.Target)[0] -ne $dst) { throw 'Junction target verification failed' }
}
catch {
  $link = Get-Item -LiteralPath $src -Force -ErrorAction SilentlyContinue
  if ($link -and $link.LinkType -eq 'Junction' -and @($link.Target)[0] -eq $dst) {
    cmd.exe /d /c ('rmdir "' + $src + '"')
  }
  if (-not (Test-Path -LiteralPath $src) -and (Test-Path -LiteralPath $backup)) {
    Rename-Item -LiteralPath $backup -NewName (Split-Path -Leaf $src) -ErrorAction Stop
  }
  throw
}
```

If the state is anything else, stop for manual diagnosis rather than deleting anything.

Launch Codex, confirm settings/history without exposing their contents, exit, launch again, and confirm new writes reach `$dst`. Preserve `$backup` until this smoke test succeeds.

## Rollback

Treat rollback as a data migration, not a shortcut. Stop Codex and all writers first. To return storage to C: while preserving the latest state, cold-copy `$dst` to a new private C: staging directory that is outside both `$dst` and the junction path, then validate it with the same ACL and tree checks. Verify that `$src` is the expected junction, remove only that link with `cmd.exe /d /c ('rmdir "' + $src + '"')`, and rename the staging directory to `.codex`. Keep both `$dst` and `$backup` until the restored instance passes a restart check.

Restoring `$backup` instead deliberately reverts content to the pre-switch snapshot. Require explicit confirmation, preserve a cold snapshot of `$dst` first, and explain that post-switch sessions/settings are not merged automatically.

| Failure | Required response |
| --- | --- |
| `Rename-Item` access denied | Do not delete the source; find and stop the actual lock holder, then retry the final cold copy. |
| Junction reports a non-empty directory | The rename did not happen; fix that first. |
| A proposal relies only on `CODEX_HOME` | Verify desktop behavior first; otherwise use the original path with a junction. |
| The goal is to free more C: space | Inventory runtime caches separately; do not move application packages by hand. |

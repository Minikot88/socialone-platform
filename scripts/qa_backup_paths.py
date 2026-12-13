"""Resolve the existing private QA archive directory without accepting arbitrary links."""
import os
from pathlib import Path


def backup_directory() -> Path:
    local = Path(os.environ['LOCALAPPDATA']).resolve(strict=True)
    profile = Path(os.environ['USERPROFILE']).resolve(strict=True)
    appdata_local = profile / 'AppData/Local'
    if not local.is_relative_to(appdata_local):
        raise ValueError('Unexpected local application data directory')
    canonical = profile / 'AppData/Local/SocialOne/private-backups'
    if not canonical.exists():
        raise ValueError('Expected private backup directory is missing')
    target = canonical.resolve(strict=True)
    # Packaged Codex supplies a command-scoped LOCALAPPDATA path. Keep backups
    # in the existing profile archive and reject redirected paths at every level.
    if not target.is_dir():
        raise ValueError('Unexpected backup directory')
    current = target
    while current != profile:
        if current == current.parent:
            raise ValueError('Backup directory escaped the profile')
        if current.is_symlink() or current.is_junction():
            raise ValueError('Redirected backup directory')
        current = current.parent
    if target.resolve(strict=True) != target:
        raise ValueError('Redirected backup directory')
    return target

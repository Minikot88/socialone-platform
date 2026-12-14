"""Prepare the immutable asset bridge used for a local provider release."""

import hashlib
import re
import shutil
import subprocess
import tarfile
import tempfile
from pathlib import Path

ASSET_PATH = re.compile(r'assets/[A-Za-z0-9_.~-]+')
IMAGE_ID = re.compile(r'sha256:[a-f0-9]{64}')


def copy_assets(archive, directory, inventory):
    """Copy regular files only and require shared paths to contain identical bytes."""
    names = set()
    for entry in archive:
        name = entry.name.removeprefix('./')
        if name == 'assets' and entry.isdir():
            continue
        if not entry.isfile() or not ASSET_PATH.fullmatch(name):
            raise ValueError('Unexpected entry in the static asset archive.')
        basename = name.removeprefix('assets/')
        if basename.endswith('.') or basename.split('.')[0].upper() in {
            'CON', 'PRN', 'AUX', 'NUL', *(f'COM{i}' for i in range(1, 10)), *(f'LPT{i}' for i in range(1, 10)),
        }:
            raise ValueError('Invalid portable asset filename.')
        key = name.casefold()
        if key in names:
            raise ValueError('Duplicate path in the static asset archive.')
        names.add(key)
        output = directory / basename
        with archive.extractfile(entry) as stream:
            if key in inventory:
                if inventory[key][0] != name or hashlib.file_digest(stream, 'sha256').hexdigest() != inventory[key][1]:
                    raise ValueError(f'Conflicting immutable asset: {name}')
                continue
            with output.open('xb') as handle:
                shutil.copyfileobj(stream, handle)
        with output.open('rb') as handle:
            inventory[key] = name, hashlib.file_digest(handle, 'sha256').hexdigest()
    if not names:
        raise ValueError('The static asset archive was empty.')


def materialize(images, destination: Path, expected):
    """Publish the local asset directory after checking both exact OCI images."""
    if len(images) != 2 or not all(IMAGE_ID.fullmatch(image) for image in images):
        raise ValueError('Two immutable local Docker image IDs are required.')
    if destination.exists() or destination.is_symlink():
        raise FileExistsError(destination)
    inventory = {}
    with tempfile.TemporaryDirectory(dir=destination.parent, prefix='.asset-bridge-') as scratch:
        assets = Path(scratch) / 'assets'
        assets.mkdir()
        for image in images:
            command = ('docker', 'run', '--rm', '--pull=never', '--network', 'none', '--entrypoint', 'tar',
                       image, '-c', '-f', '-', '-C', '/usr/share/nginx/html/v4', 'assets')
            with subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as process:
                try:
                    with tarfile.open(fileobj=process.stdout, mode='r|') as archive:
                        copy_assets(archive, assets, inventory)
                    if process.wait(timeout=15) != 0:
                        raise RuntimeError('Docker could not read the public asset tree.')
                finally:
                    if process.poll() is None:
                        process.kill()
        if dict(inventory.values()) != expected:
            raise ValueError('Asset inventory differs from the release plan.')
        assets.rename(destination)

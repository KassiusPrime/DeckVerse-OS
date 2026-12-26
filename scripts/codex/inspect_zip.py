#!/usr/bin/env python3
"""Inspeciona ZIP local sem extrair; produz manifesto exclusivo, não publica mídia."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
from exclusive_file import install_exclusive
import stat
import sys
import tempfile
import zipfile
from PIL import Image, UnidentifiedImageError

MAX_ENTRY = 25 * 1024 * 1024
MAX_TOTAL = 512 * 1024 * 1024
MAX_ENTRIES = 10000
Image.MAX_IMAGE_PIXELS = 40_000_000

def inspect(path):
    with path.open('rb') as f:
        zip_hash = hashlib.file_digest(f, 'sha256').hexdigest()
    entries, seen, total = [], set(), 0
    with zipfile.ZipFile(path) as archive:
        infos = archive.infolist()
        if len(infos) > MAX_ENTRIES:
            raise ValueError('quantidade de arquivos excedida')
        for item in infos:
            name = item.filename
            parts = PurePosixPath(name).parts
            if not name or '\\' in name or name.startswith('/') or '..' in parts or name in seen or stat.S_ISLNK(item.external_attr >> 16):
                raise ValueError('caminho inseguro, duplicado ou link no ZIP')
            seen.add(name)
            if item.is_dir():
                continue
            total += item.file_size
            if item.file_size > MAX_ENTRY or total > MAX_TOTAL or item.flag_bits & 1:
                raise ValueError('arquivo grande demais ou criptografado')
            with archive.open(item) as f:
                data = f.read(MAX_ENTRY + 1)
            if len(data) != item.file_size:
                raise ValueError('tamanho divergente')
            row = {'filename': name, 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest(), 'width': None, 'height': None, 'format': None, 'image_status': 'not_image'}
            try:
                with Image.open(io.BytesIO(data)) as image:
                    row.update(width=image.width, height=image.height, format=image.format)
                    image.verify()
                # verify() checks structure; decode the full image too.
                with Image.open(io.BytesIO(data)) as image:
                    image.load()
                row['image_status'] = 'decoded'
            except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
                row.update(width=None, height=None, format=None, image_status='unreadable_or_not_image')
            entries.append(row)
    return {'archive_sha256': zip_hash, 'archive_name': path.name, 'files': entries, 'file_count': len(entries)}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('zip', type=Path); p.add_argument('--output', type=Path, required=True)
    a = p.parse_args()
    try:
        if a.zip.resolve() == a.output.resolve(): raise ValueError('entrada e saída devem ser distintas')
        result = inspect(a.zip)
        a.output.parent.mkdir(parents=True, exist_ok=True)
        fd, temp = tempfile.mkstemp(dir=a.output.parent, prefix='.zip-manifest-')
        try:
            with os.fdopen(fd, 'w', encoding='utf8') as f:
                json.dump(result, f, ensure_ascii=False, indent=2); f.write('\n'); f.flush(); os.fsync(f.fileno())
            install_exclusive(temp, a.output)
        finally:
            os.unlink(temp)
        print(f"{result['file_count']} arquivos; SHA-256 {result['archive_sha256']}")
        return 0
    except (OSError, ValueError, zipfile.BadZipFile, zipfile.LargeZipFile) as e:
        print(f'Erro: {e}', file=sys.stderr); return 2
if __name__ == '__main__': sys.exit(main())

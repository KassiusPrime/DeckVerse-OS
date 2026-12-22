"""Instala arquivo novo sem substituir destino. Fallback O_EXCL não é atômico."""
import errno
import os
import shutil

_UNSUPPORTED = {errno.ENOSYS, errno.EPERM, errno.EACCES, errno.EXDEV}
for _name in ('ENOTSUP','EOPNOTSUPP'):
    if hasattr(errno, _name): _UNSUPPORTED.add(getattr(errno, _name))

def install_exclusive(source, destination):
    link = getattr(os, 'link', None)
    if link is not None:
        try:
            link(source, destination)
            return 'hardlink_atomic'
        except OSError as exc:
            if exc.errno not in _UNSUPPORTED: raise
    fd = os.open(destination, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    try:
        with os.fdopen(fd, 'wb') as out, open(source, 'rb') as inp:
            shutil.copyfileobj(inp, out)
            out.flush()
            os.fsync(out.fileno())
    except BaseException:
        # Exclusive create means this process created the destination. If copy
        # fails, remove incomplete output; a process crash may leave it behind.
        try: os.unlink(destination)
        except FileNotFoundError: pass
        raise
    return 'exclusive_copy_non_atomic'

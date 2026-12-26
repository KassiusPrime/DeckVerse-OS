import errno, os, sys, tempfile, unittest
from pathlib import Path
from unittest import mock
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'scripts/codex'))
import exclusive_file
import export_snapshot
class ExclusiveTests(unittest.TestCase):
 def test_fallback_without_link_and_existing(self):
  with tempfile.TemporaryDirectory() as d, mock.patch.object(os,'link',None,create=True):
   p=Path(d)/'snapshot.json';export_snapshot.save_exclusive(p,{'test':'ok'})
   self.assertIn('ok',p.read_text());self.assertEqual(p.stat().st_mode & 0o777,0o600)
   with self.assertRaises(FileExistsError):export_snapshot.save_exclusive(p,{'bad':True})
   self.assertNotIn('bad',p.read_text())
 def test_fallback_unsupported_link(self):
  with tempfile.TemporaryDirectory() as d, mock.patch.object(os,'link',side_effect=OSError(errno.ENOSYS,'unsupported'),create=True):
   src=Path(d)/'temp';dest=Path(d)/'out';src.write_bytes(b'hello')
   self.assertEqual(exclusive_file.install_exclusive(src,dest),'exclusive_copy_non_atomic');self.assertEqual(dest.read_bytes(),b'hello')
 def test_fallback_error_does_not_destroy_existing(self):
  with tempfile.TemporaryDirectory() as d, mock.patch.object(os,'link',None,create=True):
   src=Path(d)/'temp';dest=Path(d)/'out';src.write_bytes(b'new');dest.write_bytes(b'keep')
   with self.assertRaises(FileExistsError):exclusive_file.install_exclusive(src,dest)
   self.assertEqual(dest.read_bytes(),b'keep')

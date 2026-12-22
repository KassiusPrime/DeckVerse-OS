import importlib.util
import io
import tempfile
import unittest
import zipfile
from pathlib import Path
from PIL import Image
spec=importlib.util.spec_from_file_location('inspect_zip',Path(__file__).parents[2]/'scripts/codex/inspect_zip.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class ZipTests(unittest.TestCase):
    def test_image_and_nonimage(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'test.zip'; b=io.BytesIO();Image.new('RGB',(10,20)).save(b,'PNG')
            with zipfile.ZipFile(p,'w') as z:z.writestr('folder/p.png',b.getvalue());z.writestr('note.txt','abc')
            result=m.inspect(p); self.assertEqual(result['file_count'],2); self.assertEqual(result['files'][0]['width'],10);self.assertEqual(result['files'][0]['height'],20);self.assertEqual(len(result['files'][0]['sha256']),64)
    def test_traversal(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'test.zip'
            with zipfile.ZipFile(p,'w') as z:z.writestr('../evil','x')
            with self.assertRaises(ValueError):m.inspect(p)

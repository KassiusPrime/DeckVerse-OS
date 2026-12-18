import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('inventory_legacy', Path(__file__).parents[2] / 'scripts/codex/inventory_legacy.py')
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)

class InventoryTests(unittest.TestCase):
    def test_extract_and_no_replacement(self):
        s = '## Obra\n- **ID no banco:** `COL-X`\n- **Status:** Ativa\n\n**Sinopse nova**\n\n' + 'a'*300 + '\n'
        rows = m.extract(s)
        self.assertEqual(m.summary(rows)['na_faixa_cover'], 1)
        self.assertTrue(rows[0]['review_required'])
        with tempfile.TemporaryDirectory() as d:
            path = Path(d)/'results.json'; m.save_new(path, rows)
            self.assertEqual(json.loads(path.read_text())['candidates'][0]['collection_id'], 'COL-X')
            with self.assertRaises(FileExistsError): m.save_new(path, rows)
    def test_missing_or_duplicate(self):
        with self.assertRaises(ValueError): m.extract('## nada')
        section = '## A\n- **ID no banco:** `COL-A`\n**Sinopse nova**\n\nTexto\n'
        with self.assertRaises(ValueError): m.extract(section + section)

if __name__ == '__main__': unittest.main()

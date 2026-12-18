import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('audit_checkpoint', Path(__file__).parents[2] / 'scripts/codex/audit_checkpoint.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class AuditTests(unittest.TestCase):
    def entry(self, text='a' * 299 + '.'):
        return {'collection': 'A', 'filename': 'x.jpg', 'name': 'X', 'type': 'COVER', 'synopsis': text, 'chars': len(text)}

    def test_boundaries_and_schema(self):
        self.assertEqual(module.validate_entry('x.jpg', self.entry()), [])
        self.assertTrue(module.validate_entry('x.jpg', self.entry('a' * 299)))
        self.assertTrue(module.validate_entry('other', self.entry()))
        self.assertTrue(module.validate_entry('x.jpg', self.entry('HP ' + 'a' * 297)))

    def test_duplicate_json_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'db.json'
            p.write_text('{"x":{},"x":{}}')
            with self.assertRaises(ValueError): module.audit(p)
            p.write_text(json.dumps({'x.jpg': self.entry()}))
            self.assertEqual(module.audit(p), (1, {}))

if __name__ == '__main__': unittest.main()

class EditorialTests(unittest.TestCase):
    def test_metalinguagem(self):
        for word in ('coleção', 'coleções', 'catálogo', 'cartas', 'DeckVerse', 'continuidade editorial', 'importação', 'selos'):
            text = ('Histórias de heróis e batalhas. ' * 10) + word + '.'
            entry = {'collection':'A','filename':'x','name':'X','type':'COVER','synopsis':text,'chars':len(text)}
            self.assertTrue(any('metalinguagem' in err for err in module.validate_entry('x',entry)), word)
    def test_diegetic_checkpoint(self):
        p = Path(__file__).parents[2] / 'artifacts/codex/checkpoint-diegetico-v1.json'
        data=module.load_checkpoint(p)
        self.assertEqual(sum(v['type']=='COVER' for v in data.values()),60)
        for col in ('COL-03-DC','COL-02-RE','COL-03-LD','COL-03-TF'):
            e=data['collection:'+col]
            self.assertEqual(module.validate_entry('collection:'+col,e),[])
            self.assertIn('previous_synopsis',e); self.assertIn('previous_source',e)
        for col in ('COL-01-AOT','COL-03-BOYS'):
            self.assertEqual(data['collection:'+col]['editorial_status'],'revisao_pendente')

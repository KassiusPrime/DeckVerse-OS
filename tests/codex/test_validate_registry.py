import importlib.util,unittest
from pathlib import Path
s=importlib.util.spec_from_file_location('registry',Path(__file__).parents[2]/'scripts/codex/validate_registry.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class RegistryTest(unittest.TestCase):
 def test_pending_and_bad_reference(self):
  c={'collection_id':'COL-01-AOT','name':'A','publisher_ids':[],'universes':[],'eras':[],'evidence':[],'status':'PARTIAL'};d={'collections':[c],'publishers':[]}
  self.assertEqual(m.validate(d)['pending'],1);c['publisher_ids']=['unknown']
  with self.assertRaises(ValueError):m.validate(d)
 def test_invalid_completion(self):
  d={'collections':[{'collection_id':'COL-01-AOT','name':'A','publisher_ids':[],'universes':[],'eras':[],'evidence':[],'status':'COMPLETE'}],'publishers':[]}
  with self.assertRaises(ValueError):m.validate(d)

 def test_publisher_slug(self):
  for slug in ('Upper','bad_slug','-bad','bad-','bad--id','', 'ação'):
   with self.subTest(slug=slug),self.assertRaises(ValueError):m.validate({'collections':[],'publishers':[{'id':slug}]})
  self.assertEqual(m.validate({'collections':[],'publishers':[{'id':'dc-2026'}]})['publishers'],1)

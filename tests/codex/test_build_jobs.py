import importlib.util,unittest
from pathlib import Path
s=importlib.util.spec_from_file_location('build_jobs',Path(__file__).parents[2]/'scripts/codex/build_jobs.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class BuildJobsTests(unittest.TestCase):
 def proposal(self):return {'key':'a','type':'COVER','operation':'rewrite','evidence':[{'url':'https://example.org/source','excerpt':'evidence'}]}
 def test_hash_and_approval(self):
  x=m.build({'a':'texto'},[self.proposal()])[0];self.assertTrue(x['review_required']);self.assertEqual(x['source_sha256'],m.content_hash('texto'));self.assertNotEqual(m.content_hash(None),m.content_hash(''))
 def test_conflict_and_missing_source(self):
  p=self.proposal();p['expected_source_sha256']=m.content_hash('antigo')
  with self.assertRaises(ValueError):m.build({'a':'edição humana'},[p])
  p=self.proposal();p['evidence']=[]
  with self.assertRaises(ValueError):m.build({'a':None},[p])
 def test_duplicate_and_existing(self):
  p=self.proposal()
  with self.assertRaises(ValueError):m.build({'a':'texto'},[p,p])
  p['operation']='generate'
  with self.assertRaises(ValueError):m.build({'a':'texto'},[p])

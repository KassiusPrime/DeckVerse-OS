import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parents[2] / 'scripts/codex'))
from reconcile import reconcile

class ReconcileTests(unittest.TestCase):
    def test_exact_id_no_prefix_and_preserve_existing(self):
        s = {'collections':[{'id':'COL-01-DS','name':'A','synopsis':'live'}, {'id':'COL-02-DS','name':'B','synopsis':None}], 'cards':[{'id':'1','collection_id':'COL-01-DS','synopsis':None,'is_active':True}]}
        c = [{'collection_id':'COL-02-DS','name':'B','synopsis':'x'*300},{'collection_id':'COL-DS','name':'X','synopsis':'y'*300}]
        r = reconcile(s,c)
        self.assertEqual(r['summary']['candidates_matched'],1)
        self.assertEqual(r['summary']['candidates_unmatched'],1)
        self.assertEqual(r['checkpoint']['collection:COL-01-DS']['synopsis'],'live')
        self.assertEqual(r['per_collection']['COL-01-DS']['cards_active_missing_synopsis'],1)
    def test_bad_card_fails(self):
        with self.assertRaises(ValueError): reconcile({'collections':[{'id':'a','name':'A'}], 'cards':[{'id':'x','collection_id':'other'}]}, [])

if __name__ == '__main__': unittest.main()

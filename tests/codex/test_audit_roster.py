import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'scripts/codex'))
from audit_roster import audit

class RosterTests(unittest.TestCase):
    def test_collection_id_and_alias_exact_no_auto_identity(self):
        cards=[{'id':'1','collection_id':'COL-1','name':'Lóki','is_active':True},{'id':'2','collection_id':'COL-10','name':'Loki','is_active':True}]
        checks=[{'collection_id':'COL-1','name':'Loki X-Force','group':'variants','continuity_scope':'specific','aliases':['Loki X-Force']},{'collection_id':'COL-1','name':'Loki','group':'main','continuity_scope':'main','aliases':['Loki']}]
        out=audit(cards,checks);self.assertEqual(out[0]['matches'],[]);self.assertEqual(out[1]['matches'][0]['id'],'1');self.assertTrue(out[1]['review_required'])
    def test_reject_duplicate_ids(self):
        c={'id':'1','collection_id':'COL-1','name':'a'}
        with self.assertRaises(ValueError):audit([c,c],[])

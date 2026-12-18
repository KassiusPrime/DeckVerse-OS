import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'scripts/codex'))
from assemble_snapshot import assemble
class AssembleTests(unittest.TestCase):
    def row(self,id,c='A'):return {'id':id,'collection_id':c,'name':id,'is_active':True,'entity_type':'character'}
    def test_full_and_incomplete(self):
        self.assertEqual(len(assemble([[self.row('a')],[self.row('b','B')]],2,2)),2)
        with self.assertRaises(ValueError):assemble([[self.row('a')]],2,1)
    def test_duplicates_and_bad_order(self):
        with self.assertRaises(ValueError):assemble([[self.row('a'),self.row('a')]],2,1)
        with self.assertRaises(ValueError):assemble([[self.row('b'),self.row('a')]],2,1)

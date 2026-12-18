import hashlib
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'scripts/codex'))
from publish_plan import build

class PlanTests(unittest.TestCase):
    def test_hash_and_approval(self):
        before="O'Brien\\old"; h=hashlib.md5(before.encode()).hexdigest();item={'id':'id', 'table':'cards','before':before,'after':'novo','expected_md5':h,'review_required':False}
        report,sql=build([item,{**item,'id':'other','review_required':True}]);self.assertIn(h,sql);self.assertIn('IS NOT DISTINCT FROM',sql);self.assertNotIn('other',sql);self.assertIn('ROLLBACK;',sql);self.assertIn('antes',report)
    def test_mismatch_fails_closed(self):
        with self.assertRaises(ValueError):build([{'table':'cards','id':'x','before':'a','after':'b','expected_md5':'bad','review_required':False}])
    def test_null_and_duplicate(self):
        x={'table':'collections','id':'x','before':None,'after':'teste','expected_md5':None,'review_required':False};self.assertIn('synopsis IS NULL',build([x])[1])
        with self.assertRaises(ValueError):build([x,x])

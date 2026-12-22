import json, re, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
class SecurityProposalTests(unittest.TestCase):
 def test_catalog_and_remaining_scope(self):
  first=(ROOT/'docs/migrations/security_catalog_grants_v1/01_up.sql').read_text()
  second=(ROOT/'docs/migrations/security_all_tables_grants_v1/01_up.sql').read_text()
  for sql,count in ((first,3),(second,27)):
   self.assertIn('TRUNCATE, TRIGGER, REFERENCES, MAINTAIN',sql)
   self.assertEqual(len(set(re.findall(r'public\.([a-z_]+)',sql))),count)
  self.assertFalse(set(re.findall(r'public\.([a-z_]+)',first)) & set(re.findall(r'public\.([a-z_]+)',second)))
  for name in ('economy_ledger','rosters','market_listings','profiles','game_settings','admin_audit_log','gacha_rolls','trades'):
   self.assertIn('public.'+name,second)
  self.assertIn('ROLLBACK_BLOCKED',(ROOT/'docs/migrations/security_all_tables_grants_v1/02_down.sql').read_text())
 def test_registry_distinct_codes(self):
  data=json.loads((ROOT/'artifacts/codex/registry-publishers-universes-v1.json').read_text())
  cols={c['collection_id']:c for c in data['collections']}
  def codes(cid):return {x['code'] for x in cols[cid]['universes']}
  self.assertIn('DS-MAIN',codes('COL-01-DS'));self.assertIn('DSG-MAIN',codes('COL-02-DS'))
  self.assertIn('ARC-RUNETERRA',codes('COL-04-ARC'));self.assertNotIn('VAMP-DARK-WORLD',codes('COL-03-VAMP'))
  ff=cols['COL-02-FF']['universes'];self.assertTrue(ff);self.assertTrue(all(x['continuity_kind']=='ANTHOLOGY_ENTRY' for x in ff))

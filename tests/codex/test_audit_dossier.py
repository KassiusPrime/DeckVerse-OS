import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'scripts/codex'))
import audit_dossier as a

class DossierTests(unittest.TestCase):
    def record(self,kind):
        data={k:None for k in a.PROFILES[kind]}
        if kind in ('CHARACTER','BOSS'):data['intellect_matrix']={k:None for k in a.AXES}
        if kind=='FORM':data['base_card_id']='card:base'
        return {'card_id':'x','continuity_scope':'Universo principal','schema_version':'1.0.0','spoiler_level':0,'review_required':True,'editorial_status':'rascunho','evidence':[{'url':'https://example.org/obra','excerpt':'Trecho verificável.'}],'entity_kind':kind,'data':data}
    def test_all_kinds_and_null(self):
        for k in a.PROFILES:self.assertEqual(a.audit(self.record(k)),[],k)
    def test_matrix_limits(self):
        r=self.record('CHARACTER');r['data']['intellect_matrix']['combat_tactics']={'score':100,'rationale':'Aplicou estratégia no confronto.'};self.assertEqual(a.audit(r),[])
        r['data']['intellect_matrix']['combat_tactics']['score']=True;self.assertTrue(a.audit(r))
        r['data']['intellect_matrix']['combat_tactics']={'score':50,'rationale':'n/a'};self.assertTrue(a.audit(r))
    def test_invalid_metadata(self):
        r=self.record('BOSS');r.update(spoiler_level=True,continuity_scope='N/A',evidence=[{'url':'http://example.com','excerpt':''}]);self.assertGreaterEqual(len(a.audit(r)),3)
    def test_item_rejects_profile_and_placeholders(self):
        r=self.record('ITEM');r['data']['lineage']=None;r['data']['artifact_origin']='desconhecido';self.assertTrue(a.audit(r))

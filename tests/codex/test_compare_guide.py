import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'scripts/codex'))
from compare_guide import compare,segments

class CompareTests(unittest.TestCase):
    def test_parentheses_and_ambiguous_no_auto_match(self):
        self.assertEqual(segments('Hero (A, B), X'),['Hero (A, B)','X'])
        rows=[{'id':'a','collection_id':'C','name':'Hero','is_active':True,'entity_type':'character'}]
        guide={'collections':[{'collection_id':'C','reference_text':'C\n• Personagens: Hero, Hero (forma alternativa), Ausente.\n• Itens: Relíquia.'}]}
        result=compare(rows,guide,1,1);entries=result['collections'][0]['entries'];self.assertEqual(entries[0]['status'],'candidato_existente');self.assertTrue(all(x['status']=='nao_identificado_quarentena' for x in entries[1:]));self.assertTrue(all(x['review_required'] for x in entries))
    def test_reject_incomplete(self):
        with self.assertRaises(ValueError):compare([],{'collections':[]},1,1)
    def test_rest_export_snapshot_without_type(self):
        snapshot={'cards':[{'id':'a','collection_id':'C','name':'Hero','is_active':True}],'collections':[{'id':'C','name':'Coleção','synopsis':None}]}
        guide={'collections':[{'collection_id':'C','reference_text':'C\n• Itens: Hero.'}]}
        obj=compare(snapshot,guide,1,1); self.assertEqual(obj['collections'][0]['entries'][0]['matches'][0]['entity_type'],'unknown')

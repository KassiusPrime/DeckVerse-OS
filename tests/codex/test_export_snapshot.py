import json
import sys
import tempfile
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'scripts/codex'))
import export_snapshot as e

class Response:
    def __init__(self,data,range_):self.data=data;self.headers={'Content-Range':range_};self.status=206
    def __enter__(self):return self
    def __exit__(self,*args):pass
    def read(self):return json.dumps(self.data).encode()
class Opener:
    def __init__(self,responses):self.responses=iter(responses);self.requests=[]
    def open(self,request,timeout):self.requests.append(request);return next(self.responses)
class ExportTests(unittest.TestCase):
    def card(self,id):return {'id':id,'collection_id':'c','name':id,'is_active':True,'synopsis':None,'entity_type':'character'}
    def test_pagination_and_exclusive(self):
        op=Opener([Response([self.card('a'),self.card('b')],'0-1/3'),Response([self.card('c')],'2-2/3'),Response([{'id':'c','name':'C','synopsis':None,'is_active':True}],'0-0/1'),Response([{'id':'f','card_id':'a','name':'F','is_active':True,'synopsis':None}],'0-0/1')])
        out=e.build_snapshot('https://example.supabase.co','test',op,2);self.assertEqual(len(out['cards']),3);self.assertEqual(out['metadata']['card_forms'],1);e.validate_snapshot(out);self.assertIn('entity_type',op.requests[0].full_url);self.assertIn('is_active',op.requests[2].full_url);self.assertIn('card_forms',op.requests[3].full_url);self.assertEqual(op.requests[0].get_header('Range'),'0-1');self.assertEqual(op.requests[1].get_header('Range'),'2-3');self.assertTrue(all(r.method=='GET' for r in op.requests))
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'s.json';e.save_exclusive(p,out)
            with self.assertRaises(FileExistsError):e.save_exclusive(p,out)
            self.assertNotIn('test',p.read_text())
    def test_content_range_failures(self):
        for responses in ([Response([self.card('a')],'0-0/*')],[Response([self.card('a')],'1-1/2')],[Response([self.card('a')],'0-0/2'),Response([self.card('b')],'1-1/3')],[Response([self.card('a')],'0-0/2'),Response([self.card('a')],'1-1/2')]):
            with self.assertRaises(ValueError):e.read_table('https://example.supabase.co','secret','cards',Opener(responses),1)
    def test_invalid_urls(self):
        for u in ('http://example.com','https://u:p@example.com','https://example.com/path','https://example.com?token=a'):
            with self.assertRaises(ValueError):e.base_url(u)
    def test_no_partial_file_after_failure(self):
        from unittest.mock import patch
        with tempfile.TemporaryDirectory() as d,patch.dict('os.environ',{'SUPABASE_URL':'https://example.supabase.co','SUPABASE_KEY':'secret'}):
            p=Path(d)/'snapshot.json'
            with self.assertRaises(ValueError):e.export_from_env(p,Opener([Response([self.card('a')],'0-0/*')]))
            self.assertFalse(p.exists())
    def test_empty_table(self):
        op=Opener([Response([],'*/0')]);self.assertEqual(e.read_table('https://example.supabase.co','k','cards',op),[])

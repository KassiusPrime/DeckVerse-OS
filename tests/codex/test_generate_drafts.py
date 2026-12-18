import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'scripts/codex'))
import generate_drafts as gen
import audit_checkpoint as audit

class GeneratorTests(unittest.TestCase):
    def test_retry_after_and_order(self):
        self.assertEqual(gen.retry_delay('12', 0), 12)
        jobs=[dict(key=k,collection='x',name=k,type=t,evidence=[{'url':'https://example.org','excerpt':'fato'}]) for k,t in [('card','CHARACTER'),('cover','COVER')]]
        self.assertEqual([x['key'] for x in gen.validate_jobs(jobs)], ['cover','card'])
    def test_duplicates_and_truncation(self):
        text='Uma história de aventura e mistério. ' * 9
        def entry(k,t): return {'filename':k,'collection':'c','name':k,'type':'COVER','synopsis':t,'chars':len(t)}
        _, issues=audit.audit_data({'a':entry('a',text),'b':entry('b',text),'c':entry('c',text.rstrip('.')+'x')})
        self.assertTrue(any('duplicado' in x for x in issues['a']))
        self.assertTrue(any('pontuação' in x for x in issues['c']))
    def test_dry_run_no_output_or_network(self):
        with tempfile.TemporaryDirectory() as d:
            d=Path(d); (d/'in.json').write_text('{}'); (d/'jobs.json').write_text(json.dumps([{'key':'x','collection':'x','name':'x','type':'COVER','evidence':[{'url':'https://example.org','excerpt':'fato'}]}]))
            r=subprocess.run([sys.executable,gen.__file__,'--checkpoint',str(d/'in.json'),'--jobs',str(d/'jobs.json'),'--output',str(d/'out.json'),'--dry-run'],capture_output=True)
            self.assertEqual(r.returncode,0,r.stderr); self.assertFalse((d/'out.json').exists())
    def test_completed_skipped(self):
        with tempfile.TemporaryDirectory() as d:
            d=Path(d); (d/'in.json').write_text(json.dumps({'x':{'collection':'c','type':'COVER','synopsis':'concluído'}})); (d/'jobs.json').write_text(json.dumps([{'key':'x','collection':'c','name':'x','type':'COVER','evidence':[{'url':'https://example.org','excerpt':'fato'}]}]))
            r=subprocess.run([sys.executable,gen.__file__,'--checkpoint',str(d/'in.json'),'--jobs',str(d/'jobs.json'),'--output',str(d/'out.json'),'--dry-run'],capture_output=True,text=True)
            self.assertEqual(json.loads(r.stdout)['jobs_selecionados'],[])

class CoverReleaseTests(unittest.TestCase):
    def test_60_caps_release_and_card_job(self):
        root=Path(__file__).resolve().parents[2]
        with tempfile.TemporaryDirectory() as tmp:
            tmp=Path(tmp);jobs=tmp/'jobs.json';jobs.write_text(json.dumps([{'key':'card:card_col_03_boys_7','collection':'COL-03-BOYS','name':'A-Train','type':'CHARACTER','evidence':[{'url':'https://example.org/source','excerpt':'fato'}]}]))
            r=subprocess.run([sys.executable,gen.__file__,'--checkpoint',str(root/'artifacts/codex/checkpoint-60-diegeticas-v2.json'),'--jobs',str(jobs),'--output',str(tmp/'out.json'),'--dry-run'],capture_output=True,text=True)
            self.assertEqual(r.returncode,0,r.stderr)
            data=json.loads(r.stdout);self.assertFalse(data['cartas_bloqueadas_por_capas']);self.assertEqual(data['jobs_selecionados'],['card:card_col_03_boys_7'])

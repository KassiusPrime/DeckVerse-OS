import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'scripts/codex'))
import run_batch as b

class BatchTests(unittest.TestCase):
    def test_priority_and_global_cover(self):
        jobs=[{'key':'card:x','collection':'A','type':'CHARACTER'},{'key':'card:card_col_04_atla_1','collection':'B','type':'CHARACTER'},{'key':'collection:B','collection':'B','type':'COVER'}]
        chosen,pending=b.select(jobs,{},'A',10);self.assertEqual(chosen,[]);self.assertTrue(pending)
        chosen,pending=b.select(jobs[:2],{},None,10);self.assertFalse(pending);self.assertEqual(chosen[0]['key'],'card:card_col_04_atla_1')
    def test_dry_run_creates_no_state(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d);(p/'manifest').write_text('[]');(p/'in').write_text('{}')
            r=subprocess.run([sys.executable,b.__file__,'--manifest',str(p/'manifest'),'--checkpoint',str(p/'in'),'--workdir',str(p/'work'),'--dry-run'],capture_output=True)
            self.assertEqual(r.returncode,0,r.stderr);self.assertFalse((p/'work').exists())

    def test_resume_completed_does_not_regenerate(self):
        from unittest.mock import patch
        from contextlib import redirect_stdout
        import io
        job={'key':'card:x','collection':'A','type':'CHARACTER','name':'X','continuity_scope':'principal'}
        with tempfile.TemporaryDirectory() as d:
            p=Path(d);(p/'manifest').write_text(json.dumps([job]));(p/'in').write_text('{}')
            args=['run_batch','--manifest',str(p/'manifest'),'--checkpoint',str(p/'in'),'--workdir',str(p/'work'),'--allow-host','example.org']
            result={'job':{**job,'evidence':[{'url':'https://example.org/source','excerpt':'fato'}]}}
            text='A história segue heróis em batalhas e descobertas por terras antigas. '*3+'O destino revela segredos.'
            self.assertTrue(220<=len(text)<=260)
            with patch.object(sys,'argv',args),patch.object(b,'collect_one',return_value=result),patch.object(b,'generate',return_value=(text,'test')) as gen,redirect_stdout(io.StringIO()):
                self.assertEqual(b.main(),0);self.assertEqual(gen.call_count,1)
            with patch.object(sys,'argv',args+['--resume']),patch.object(b,'generate') as gen,redirect_stdout(io.StringIO()):
                self.assertEqual(b.main(),0);gen.assert_not_called()
    def test_export_snapshot_is_not_called_in_dry_run(self):
        from unittest.mock import patch
        from contextlib import redirect_stdout
        import io
        with tempfile.TemporaryDirectory() as d:
            p=Path(d);(p/'manifest').write_text('[]');(p/'in').write_text('{}')
            args=['run_batch','--manifest',str(p/'manifest'),'--checkpoint',str(p/'in'),'--workdir',str(p/'work'),'--export-snapshot',str(p/'snapshot.json'),'--dry-run']
            with patch.object(sys,'argv',args),patch.object(b,'export_from_env') as export,redirect_stdout(io.StringIO()):
                self.assertEqual(b.main(),0);export.assert_not_called();self.assertFalse((p/'snapshot.json').exists())

import os, subprocess, tempfile, unittest
from pathlib import Path
RUNNER=Path(__file__).resolve().parents[2]/'docs/migrations/catalog_multiverse_v1/run_pg_real_tests.sh'
class RunnerURLTests(unittest.TestCase):
 def test_url_normalization_and_fail_closed(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'psql';p.write_text('#!/bin/sh\nprintf "%s" "$PGDATABASE" > "$CAPTURE"\necho "other|unix|on"\n');p.chmod(0o755)
   cap=Path(d)/'capture'
   for value in ('deckverse_test','postgresql:///deckverse_test'):
    cap.unlink(missing_ok=True);env={**os.environ,'PATH':d+os.pathsep+os.environ['PATH'],'DATABASE_URL':value,'CAPTURE':str(cap)}
    out=subprocess.run(['sh',str(RUNNER)],env=env,capture_output=True,text=True)
    self.assertNotEqual(out.returncode,0);self.assertEqual(cap.read_text(),'deckverse_test');self.assertIn('socket Unix',out.stderr)
   for value in ('postgresql://localhost/deckverse_test','postgresql:///deckverse_test?host=remote','other'):
    cap.unlink(missing_ok=True);env={**os.environ,'PATH':d+os.pathsep+os.environ['PATH'],'DATABASE_URL':value,'CAPTURE':str(cap)}
    out=subprocess.run(['sh',str(RUNNER)],env=env,capture_output=True,text=True)
    self.assertNotEqual(out.returncode,0);self.assertFalse(cap.exists())
if __name__=='__main__':unittest.main()

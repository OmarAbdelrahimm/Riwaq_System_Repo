import copy,json,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from validate import validate
import tempfile
BASE=json.loads((Path(__file__).parent.parent/'examples/shots.json').read_text())
class SpecTests(unittest.TestCase):
 def check(self,d):
  with tempfile.TemporaryDirectory() as td:
   p=Path(td)/'shots.json';p.write_text(json.dumps(d));return validate(p)
 def test_good(self): self.assertEqual(len(self.check(BASE)['shots']),2)
 def test_gap(self):
  d=copy.deepcopy(BASE);d['shots'][1]['start']+=1
  with self.assertRaises(ValueError):self.check(d)
 def test_overlap(self):
  d=copy.deepcopy(BASE);d['shots'][1]['start']-=1
  with self.assertRaises(ValueError):self.check(d)
 def test_unsafe_id(self):
  d=copy.deepcopy(BASE);d['shots'][0]['id']='../bad'
  with self.assertRaises(ValueError):self.check(d)
 def test_lens(self):
  d=copy.deepcopy(BASE);d['shots'][0]['lens_mm']=0
  with self.assertRaises(ValueError):self.check(d)
if __name__=='__main__': unittest.main()

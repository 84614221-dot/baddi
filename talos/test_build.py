import json
import unittest
from build import ROOT, room, merge


class TestImport(unittest.TestCase):
    def test_geometry(self):
        items = room()
        self.assertEqual(items,json.loads((ROOT/'L1.entities.json').read_text()))
        self.assertEqual(len(items),len({e['id'] for e in items}))
        for e in items:
            t=e['transform']
            self.assertTrue(all(s>0 for s in t['scale']))
            self.assertAlmostEqual(sum(q*q for q in t['rotation']),1)
            if any(c['type']=='collider' for c in e['components']):
                x,y,z=t['position']
                w,h,d=t['scale']
                self.assertTrue(y+h/2<=0 or abs(x)>w/2+.35 or abs(z-3.5)>d/2+.35,e['id'])

    def test_template(self):
        entities=[dict(id=i,transform=dict(position=[1,1,1]),components=[])
                  for i in ['player','cam','spawn']]
        entities.append(dict(id='pillar',components=[dict(type='rigidbody',kind='static')]))
        scene=merge(dict(entities=entities,assets={'cube':{}}))
        result={e['id']:e for e in scene['entities']}
        self.assertNotIn('pillar',result)
        self.assertIn('cam',result)
        for key in ['player','spawn']:
            self.assertEqual(result[key]['transform']['position'],[0,1,3.5])
        with self.assertRaises(ValueError):
            merge(dict(entities=[]))


if __name__=='__main__':
    unittest.main()

"""Generate L1 geometry and import it into a fresh Talos first-person template."""
import argparse
import json
import math
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parent
MAIN = Path('scenes/main.scene.json')


def room():
    entities = []

    def box(key, pos, size, color, solid=True, angle=0):
        a = math.radians(angle / 2)
        components = [dict(type='mesh', asset='cube', color='#'+color)]
        if solid:
            components.extend([dict(type='collider', shape='box', size=[1, 1, 1]),
                               dict(type='rigidbody', kind='static')])
        else:
            components[0]['colliderMode'] = 'none'
        transform = dict(position=pos, rotation=[0, math.sin(a), 0, math.cos(a)], scale=size)
        tags = ['static', 'ground'] if key == 'floor' else ['static']
        entities.append(dict(id=key, name=key, tags=tags, transform=transform, components=components))

    box('floor', [0,-.1,0], [14,.2,10], '303540')
    for side in (-1,1):
        box('side'+str(side), [7.1*side,2,0], [.2,4,10], '202535')
        box('end'+str(side), [0,2,5.1*side], [14,4,.2], '151B24')
    for i in range(7):
        box('mirror-'+str(i), [-4.8+1.4*i,1.75,-4.92], [1.38,3.3,.08], '496473')
    for i in range(5):
        z = -3.9+i*.75
        box('locker-'+str(i), [-6.55,1.1,z], [.85,2.2,.72], '344351')
        box('handle-'+str(i), [-6.1,1,z+.21], [.06,.23,.04], 'A4ABB1',False)
        box('mark-'+str(i), [(i-2)*1.6,.005,.4], [.48,.01,.08], 'BFC4CA',False)
    for i in (-1,1):
        box('center'+str(i), [0,.014,.4], [.82,.01,.07], 'ED3958',False,45*i)
    box('table', [-6.3,.46,1.3], [1.25,.92,2.2], '453A39')
    for i in range(5):
        box('cup-'+str(i), [-6,.99,.65+.32*i], [.09,.14,.09], 'E3DACF',False)
    box('speaker', [4.15,.76,-4.4], [1,1.52,.85], '10131D')
    box('radio', [4.15,1.72,-4.4], [.82,.4,.42], '75777D')
    box('exit', [5.85,1.2,-4.91], [1.52,2.4,.14], '742637')
    box('exit-sign', [5.85,2.67,-4.85], [.78,.28,.1], 'FF2746',False)
    for i in range(3):
        box('tube-'+str(i), [0,3.7,-3+i*3], [3,.07,.22], 'DEF9FF',False)
    entities.append(dict(id='key-light',name='key-light',tags=[],
        transform=dict(position=[0,4,0],rotation=[-.5,0,0,math.sqrt(.75)],scale=[1,1,1]),
        components=[dict(type='light',kind='directional',color='#C6E8FF',intensity=1)]))
    return entities


def merge(scene):
    old = scene['entities']
    if not {'cam','player','spawn'} <= {e['id'] for e in old}:
        raise ValueError('需要全新的 Talos First-person starter 專案')
    assets = scene['assets']
    if not ('cube' in assets or any(isinstance(a,dict) and a.get('id')=='cube' for a in assets)):
        raise ValueError('範本缺少 cube 資產')
    kept = []
    for e in old:
        if e['id'] in ('player','spawn'):
            p = e['transform']['position']
            p[0], p[2] = 0, 3.5
        elif any(c['type']=='rigidbody' and c.get('kind')=='static' for c in e['components']):
            continue
        kept.append(e)
    scene['entities'] = kept + room()
    ids = [e['id'] for e in scene['entities']]
    if len(ids)!=len(set(ids)):
        raise ValueError('場景 ID 重複，請檢查範本')
    return scene


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('template', type=Path, nargs='?')
    parser.add_argument('--out',type=Path,default=ROOT/'ENCORE')
    parser.add_argument('--argus',default=shutil.which('argus'))
    args = parser.parse_args()
    if not args.template:
        (ROOT/'L1.entities.json').write_text(json.dumps(room(),indent=2)+'\n')
        print(f'L1 共 {len(room())} 個實體。尚未匯入 Talos。')
        return
    src, dst = args.template.resolve(), args.out.resolve()
    if src in dst.parents or dst.exists() or not (src/'argus.project.json').is_file():
        parser.error('請指定 Talos 範本資料夾與尚不存在的獨立輸出路徑')
    scene = merge(json.loads((src/MAIN).read_text()))
    shutil.copytree(src,dst,ignore=shutil.ignore_patterns('.git','.argus','.mcp.json','.claude'))
    (dst/MAIN).write_text(json.dumps(scene,indent=2)+'\n')
    if not args.argus:
        raise SystemExit(f'已輸出到 {dst}，找不到 argus，尚未驗證')
    subprocess.run([args.argus,'validate',str(dst/MAIN)],cwd=dst,check=True)


if __name__=='__main__':
    main()

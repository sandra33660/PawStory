import sys, subprocess, zipfile, tempfile, pathlib
apk=sys.argv[1]
bad=[];count=0
with zipfile.ZipFile(apk) as z, tempfile.TemporaryDirectory() as tmp:
    for name in z.namelist():
        if not name.startswith('lib/') or not name.endswith('.so'): continue
        p=pathlib.Path(tmp)/'lib.so'; p.write_bytes(z.read(name))
        lines=subprocess.check_output(['readelf','-lW',str(p)],text=True).splitlines()
        aligns=[int(s.split()[-1],16) for s in lines if s.lstrip().startswith('LOAD ')]
        good=bool(aligns) and min(aligns)>=0x4000
        count+=1
        print(name, 'PASS' if good else 'FAIL',','.join(hex(x) for x in aligns))
        if not good: bad.append(name)
assert count>0
print(f'ELF libraries checked: {count}; incompatible: {len(bad)}')
# This is a staging evidence check, not release certification. Preserve all results.

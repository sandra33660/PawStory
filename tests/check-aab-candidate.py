"""Inspect the built candidate AAB; no upload, no live data."""
import sys, struct, zipfile, re, xml.etree.ElementTree as ET
aab, manifest=sys.argv[1:]
root=ET.parse(manifest).getroot()
android='{http://schemas.android.com/apk/res/android}'
assert root.get('package')=='com.sandra33660.pawstory',root.get('package')
assert int(root.find('uses-sdk').get(android+'targetSdkVersion'))>=36
print('package:',root.get('package'),'targetSdk:',root.find('uses-sdk').get(android+'targetSdkVersion'),'versionName:',root.get(android+'versionName'),'candidate versionCode:',root.get(android+'versionCode'))
perms={n.get(android+'name') for n in root.findall('uses-permission')}
print('manifest permissions:',', '.join(sorted(p for p in perms if p)))
for forbidden in ['android.permission.ACCESS_BACKGROUND_LOCATION','android.permission.FOREGROUND_SERVICE_LOCATION','android.permission.USE_EXACT_ALARM']:
    assert forbidden not in perms,forbidden
with zipfile.ZipFile(aab) as z:
    names=[n for n in z.namelist() if re.search(r'/lib/(?:arm64-v8a|x86_64)/[^/]+\.so$',n)]
    assert names,'No native libraries detected'
    assert any('arm64-v8a' in n for n in names)
    assert any('x86_64' in n for n in names)
    for n in names:
        b=z.read(n)
        assert b[:4]==b'\x7fELF' and b[4:6]==b'\x02\x01',n
        phoff=struct.unpack_from('<Q',b,32)[0]
        phentsize, phnum=struct.unpack_from('<HH',b,54)
        aligns=[]
        for i in range(phnum):
            pos=phoff+phentsize*i
            if struct.unpack_from('<I',b,pos)[0]==1:
                off, addr=struct.unpack_from('<QQ',b,pos+8)
                alignment=struct.unpack_from('<Q',b,pos+48)[0]
                assert alignment>=16384 and off%16384==addr%16384,(n,alignment)
                aligns.append(alignment)
        assert aligns,n
        print(n,min(aligns))
    print(len(names),'native 64-bit libraries aligned')

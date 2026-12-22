import sys,zipfile,hashlib
expected={"Inter-Regular.ttf":"9a53a64e570218c116ccc5712bd9df613411622e","Inter-Medium.ttf":"e3e4daa43ef1641877304d6d0257c789acfde291","Inter-SemiBold.ttf":"61f1cc63163ed02c95699a556e1ac73fe87516e3","Inter-Bold.ttf":"ae2c2d4368cd43af31c8bc80eb3fb4c61dfdd408","Lora-Regular.ttf":"dc751db00dc171fc19737d9da800d7a583bb2c6d","Lora-SemiBold.ttf":"f5d5fd3cfd38ac6d0ac5b5848536d3b7cebeb88a"}
with zipfile.ZipFile(sys.argv[1]) as apk:
    for name,digest in expected.items():
        path='assets/fonts/'+name
        data=apk.read(path)
        got=hashlib.sha1(('blob '+str(len(data))+'\0').encode()+data).hexdigest()
        assert got==digest, f'Native asset mismatch: {path}'
        print(f'{path}: {len(data)} bytes, verified {got}')
print('Six static typefaces linked into the signed APK with exact expected bytes.')

"""Makes the itch.io edition from the website's game folder:  itch_edition.py play itch
The same game, marked as the itch.io edition: battles against the computer only, no sign-in, no
database, and it may talk to nobody but the place it was loaded from."""
import re, shutil, sys, os
src, out = sys.argv[1], sys.argv[2]
shutil.rmtree(out, ignore_errors=True)
shutil.copytree(src, out)
p = os.path.join(out, 'index.html')
s = open(p).read()
s,n=re.subn(r'<html\b','<html data-edition="itch"',s,count=1); assert n==1
# No app manifest, icons or offline helper: those live on the website, one folder above the game.
s,a=re.subn(r'<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*href="\.\./[^>]*>\n?','',s); assert a==3,a
s,b=re.subn(r'<script>if \("serviceWorker" in navigator\)[^\n]*</script>\n?','',s); assert b==1
assert '../' not in s.split('<body')[0], 'a link still points outside the game folder'
# Nothing here signs in, so the page may talk to nobody but the place it was loaded from.
s,c=re.subn(r'content="default-src \'self\'[^"]*"','content="default-src \'self\'; script-src \'self\' \'unsafe-inline\'; connect-src \'self\' data: blob:; img-src \'self\' data: blob:; media-src \'self\' data: blob:; style-src \'self\' \'unsafe-inline\'; font-src \'self\' data:; worker-src \'self\' blob:; frame-src \'none\'; object-src \'none\'; base-uri \'self\'; form-action \'none\'"',s); assert c==1
open(p,'w').write(s)
# And it does not even carry the address of the website's database.
import glob,os
d=os.path.dirname(p); hit=0
for f in glob.glob(d+'/**/*.js',recursive=True):
    t=open(f,encoding='utf-8').read()
    t2,n=re.subn(r'\{apiKey:"[^"]*",authDomain:"[^"]*",databaseURL:"[^"]*",[^{}]*\}','{}',t)
    if n: open(f,'w',encoding='utf-8').write(t2); hit+=n
assert hit==1,hit
for f in glob.glob(d+'/**/*',recursive=True):
    if f.endswith(('.js','.html','.css','.json')):
        t=open(f,encoding='utf-8').read()
        assert 'AIza' not in t and 'firebasedatabase' not in t,f
count = sum(len(fs) for _, _, fs in os.walk(out))
size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(out) for f in fs)
assert count <= 1000 and size < 500e6, (count, size)
print(f'itch.io edition ready: {count} files, {size / 1e6:.0f} MB')

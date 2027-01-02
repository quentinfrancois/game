# ap.sh nom… : aperçu de peau, chacun sur son cœur → /tmp/vues/AP.jpg
cd /tmp/mh2; for n in "$@"; do (sed "s#/tmp/vues/AP.jpg#/tmp/vues/AP_$n.jpg#" apercu.py > /tmp/t/apercu_$n.py; python3 /tmp/t/apercu_$n.py $n > /tmp/t/ap_$n.log 2>&1 || tail -3 /tmp/t/ap_$n.log) & done; wait
python3 - "$@" <<'P'
import sys;from PIL import Image
a=[Image.open(f'/tmp/vues/AP_{n}.jpg') for n in sys.argv[1:]];o=Image.new('RGB',(a[0].width,a[0].height*len(a)))
for i,x in enumerate(a):o.paste(x,(0,a[0].height*i))
o.save('/tmp/vues/AP.jpg',quality=92)
P

"""Cut front/back figures out of the posters. usage: citra_cutout.py SRC_DIR OUT_DIR name=file ..."""
import sys,numpy as np
from rembg import remove,new_session
from PIL import Image
from scipy import ndimage as nd
U,O=sys.argv[1:3]
s=new_session('isnet-general-use')
for a in sys.argv[3:]:
  n,h=a.split('=')
  im=Image.open(f'{U}/{h}').convert('RGB')
  for side,box in(('f',(0,0,662,1254)),('b',(634,0,1254,1254))):
    c=im.crop(box); r=np.array(remove(c,session=s,post_process_mask=False))
    m=r[...,3]>90; l,k=nd.label(m); sz=nd.sum(m,l,range(1,k+1)); big=l==(1+int(np.argmax(sz)))
    keep=nd.binary_dilation(big,iterations=3); r[...,3]=np.where(keep,r[...,3],0)
    # sharpen the matte a touch to kill the glow fringe
    al=np.clip((r[...,3].astype(float)-40)/(215-40),0,1)*255; r[...,3]=al.astype('uint8')
    Image.fromarray(r).save(f'{O}/{n}_{side}.png')
  if n=='fadil': im.crop((455,4,825,168)).resize((1110,492),Image.LANCZOS).save(f'{O}/logo_raw.png')

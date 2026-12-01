# efface le Pom' de l'illustration de Mat ou pas mat ? et refait le fond (mur du fond, mur de côté, sol)
from PIL import Image, ImageFilter
import numpy as np, sys
O=sys.argv[1]; src=sys.argv[2]
a=np.array(Image.open(src).convert('RGB')).astype(float)
H,W=a.shape[:2]; Y,X=np.mgrid[0:H,0:W]
r,g,b=a[...,0],a[...,1],a[...,2]
dil=lambda m,k: np.array(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k)))>128
ero=lambda m,k: np.array(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MinFilter(k)))>128
reine=np.array(Image.open(O+'masque-reine.png'))>128
XC=440; BAS_FOND=648
m=np.array(Image.open(O+'masque2.png'))>128
m&=(X>=XC)
# sur le mur de côté : seulement la main et le bras de l'ancien Pom' (contours noirs, gant blanc), un peu élargis
pom_cote=(X>372)&(X<XC+4)&(Y>340)&(Y<570)&((a.max(axis=2)<80)|((a.min(axis=2)>205)&(abs(r-b)<30))|((r>120)&(g<80)&(b<80))|(b>r+8))
pom_cote=dil(pom_cote,7)
# bouchage des trous du gant
ext=np.zeros_like(pom_cote); ext[0,:]=~pom_cote[0,:]; ext[-1,:]=~pom_cote[-1,:]; ext[:,0]=~pom_cote[:,0]; ext[:,-1]=~pom_cote[:,-1]
while True:
    n=ext.copy(); n[1:,:]|=ext[:-1,:]; n[:-1,:]|=ext[1:,:]; n[:,1:]|=ext[:,:-1]; n[:,:-1]|=ext[:,1:]; n&=~pom_cote
    if (n==ext).all(): break
    ext=n
m|=(~ext)&(X<XC+4)&(X>365)
m|=(X>374)&(X<XC)&(Y>458)&(Y<540)   # (la main de l'ancien Pom' sur le mur de côté, en entier)
ombre=(X>440)&(X<640)&(Y>=640)&(Y<700)&~((r>170)&(g>145)&(b>120))
m|=ombre
m=dil(m,3)&~reine&(X>365)
def bas_cote(x): return 692 + (x-372)*(660-692)/(440-372)
mur_fond=(X>=XC)&(Y<BAS_FOND)
mur_cote=(X<XC)&(Y<bas_cote(X))
sol=~mur_fond&~mur_cote
f=a.copy(); libre=~m&~reine
for y in range(230,H):
    rows=slice(max(0,y-30),y+31)
    for zone,(x0,x1) in ((mur_cote,(366,XC)),(mur_fond,(XC+3,640))):
        if not (m[y,x0:x1]&zone[y,x0:x1]).any(): continue
        sel=libre[rows,x0:x1]&zone[rows,x0:x1]
        if sel.sum()<30: continue
        c=np.median(a[rows,x0:x1][sel],axis=0)
        xs=np.arange(x0,x1); xs=xs[m[y,x0:x1]&zone[y,x0:x1]]
        f[y,xs]=c
fsol=np.median(a[(Y>660)&(Y<700)&(X>460)&(X<620)&~reine&~m],axis=0) if ((Y>660)&(Y<700)&(X>460)&(X<620)&~reine&~m).sum()>50 else np.array([184,162,140.])
f[m&sol]=fsol
rng=np.random.default_rng(3)
f[m]+=rng.normal(0,2,(m.sum(),3))
TRAIT=(64,36,24)
for y in range(230,BAS_FOND):
    if m[y,XC-2:XC+2].any(): f[y,XC-1:XC+2]=TRAIT
for x in range(XC,641):
    if m[BAS_FOND-2:BAS_FOND+2,x].any() and not reine[BAS_FOND,x]: f[BAS_FOND-1:BAS_FOND+2,x]=TRAIT
for x in range(366,XC+1):
    y=int(round(bas_cote(x)))
    if m[y-2:y+2,x].any(): f[y-1:y+2,x]=TRAIT
img=Image.fromarray(np.clip(f,0,255).astype(np.uint8))
flou=np.array(img.filter(ImageFilter.GaussianBlur(1.4))).astype(float)
anneau=dil(m,5)&~ero(m,5)
f[anneau]=flou[anneau]
Image.fromarray(np.clip(f,0,255).astype(np.uint8)).save(O+'fond-mat.png')
Image.fromarray(np.clip(f,0,255).astype(np.uint8)).crop((330,120,700,760)).save(O+'fond-mat-crop.png')

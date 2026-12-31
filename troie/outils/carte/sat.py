# couleurs réelles vues du ciel (Sentinel-2, composite ESA WorldCover 2021) : mosaïque en lon/lat
import numpy as np, rasterio, os, sys
from concurrent.futures import ThreadPoolExecutor
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_MAX_RETRY='4',GDAL_HTTP_RETRY_DELAY='1',CURL_CA_BUNDLE=os.environ.get('CURL_CA_BUNDLE') or os.path.expanduser('~/.ccr/ca-bundle.crt'))
P=750
def zone(nom,lo0,lo1,la0,la1):
    M=np.zeros(((la1-la0)*P,(lo1-lo0)*P,4),np.uint16)
    def t(a):
        lo,la=a; u=f'/vsicurl/https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/N{la:02d}/ESA_WorldCover_10m_2021_v200_N{la:02d}E{lo:03d}_S2RGBNIR.tif'
        try:
            with rasterio.open(u) as d: return a,d.read(out_shape=(d.count,P,P),resampling=rasterio.enums.Resampling.average)
        except Exception as e: return a,str(e)[:100]
    with ThreadPoolExecutor(12) as ex:
        for (lo,la),r in ex.map(t,[(lo,la) for lo in range(lo0,lo1) for la in range(la0,la1)]):
            if isinstance(r,str): print(lo,la,r); continue
            j=(la1-1-la)*P; i=(lo-lo0)*P; M[j:j+P,i:i+P]=r[:4].transpose(1,2,0)
    np.save(f'/tmp/w/sat_{nom}.npy',M); print(nom,M.shape,np.percentile(M[M[...,0]>0],[1,50,99],axis=0))
zone('eoles',14,16,38,39)
zone('egee',18,33,34,43)

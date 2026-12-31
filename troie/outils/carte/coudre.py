# réunit les tuiles nom_a_b.exr en un tableau
import sys,os; sys.path.insert(0,'/tmp/w'); from voir import lire; import numpy as np
def coudre(nom,A=4,B=3): return np.concatenate([np.concatenate([lire(f'{nom}_{a}_{b}.exr')[...,:3] for a in range(A)],1) for b in range(B)],0).astype(np.float32)

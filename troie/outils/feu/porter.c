// transporter un champ dans le vent : gcc -Ofast -march=native -fopenmp -shared -fPIC porter.c -o porter.so
#include <math.h>
#define I(a,i,j,k,Y,Z) a[((long)(i)*(Y)+(j))*(Z)+(k)]
static inline float bo(float x, float m){ x = x < 0.f ? 0.f : x; return x > m ? m : x; }
static inline float tri(const float *restrict a, int X, int Y, int Z, float x, float y, float z){ x = bo(x, X-1.001f); y = bo(y, Y-1.001f); z = bo(z, Z-1.001f); int i = (int)x, j = (int)y, k = (int)z; float u = x-i, v = y-j, w = z-k; const float *p = a+((long)i*Y+j)*Z+k; long dx = (long)Y*Z, dy = Z;
  float c00 = p[0]+w*(p[1]-p[0]), c01 = p[dy]+w*(p[dy+1]-p[dy]), c10 = p[dx]+w*(p[dx+1]-p[dx]), c11 = p[dx+dy]+w*(p[dx+dy+1]-p[dx+dy]); float a0 = c00+v*(c01-c00), a1 = c10+v*(c11-c10); return a0+u*(a1-a0); }
// X, Y, Z : cases ; U a une face de plus en x, V en y, W en z ; nx, ny, nz : taille du champ, ox, oy, oz : sa place dans la case
void trajet(const float *restrict U, const float *restrict V, const float *restrict W, int X, int Y, int Z, int nx, int ny, int nz, float ox, float oy, float oz, float dt, float *restrict P){
  long N = (long)nx*ny*nz; float *restrict Px = P, *restrict Py = P+N, *restrict Pz = P+2*N;
  #pragma omp parallel for schedule(static)
  for(int i = 0; i < nx; i++) for(int j = 0; j < ny; j++){ long q = ((long)i*ny+j)*nz;
    #pragma omp simd
    for(int k = 0; k < nz; k++){ float x = i+ox, y = j+oy, z = k+oz, u = tri(U,X+1,Y,Z,x,y-.5f,z-.5f), v = tri(V,X,Y+1,Z,x-.5f,y,z-.5f), w = tri(W,X,Y,Z+1,x-.5f,y-.5f,z), h = .5f*dt, x1 = x-h*u, y1 = y-h*v, z1 = z-h*w; u = tri(U,X+1,Y,Z,x1,y1-.5f,z1-.5f); v = tri(V,X,Y+1,Z,x1-.5f,y1,z1-.5f); w = tri(W,X,Y,Z+1,x1-.5f,y1-.5f,z1); Px[q+k] = x-dt*u-ox; Py[q+k] = y-dt*v-oy; Pz[q+k] = z-dt*w-oz; } } }
void suivre(const float *restrict a, int nx, int ny, int nz, const float *restrict P, float *restrict s){ long N = (long)nx*ny*nz;
  #pragma omp parallel for simd schedule(static)
  for(long q = 0; q < N; q++) s[q] = tri(a,nx,ny,nz,P[q],P[q+N],P[q+2*N]); }
void corrige(const float *restrict a, const float *restrict b, const float *restrict c, int nx, int ny, int nz, const float *restrict P, float *restrict s){ long N = (long)nx*ny*nz, dx = (long)ny*nz, dy = nz;
  #pragma omp parallel for simd schedule(static)
  for(long q = 0; q < N; q++){ int i = (int)bo(P[q],nx-1.001f), j = (int)bo(P[q+N],ny-1.001f), k = (int)bo(P[q+2*N],nz-1.001f); const float *p = a+((long)i*ny+j)*nz+k; float A = p[0], B = p[1], C = p[dy], D = p[dy+1], E = p[dx], F = p[dx+1], G = p[dx+dy], H = p[dx+dy+1];
    float lo = fminf(fminf(fminf(A,B),fminf(C,D)),fminf(fminf(E,F),fminf(G,H))), hi = fmaxf(fmaxf(fmaxf(A,B),fmaxf(C,D)),fmaxf(fmaxf(E,F),fmaxf(G,H))), v = b[q]+.5f*(a[q]-c[q]); s[q] = fminf(fmaxf(v,lo),hi); } }

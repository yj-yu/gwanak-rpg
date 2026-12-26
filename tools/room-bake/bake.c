/* 빛 굽기 2단계: 방의 삼각형과 창, 등, 해를 읽어 넓은 면(바닥, 천장, 네 벽)의 빛 지도와 방 전체의 간접광 격자를 구한다.
   gcc -O3 -march=native -ffast-math -o bake bake.c -lm -lpthread ;  ./bake 삼각형.bin 명세.txt 결과.bin 스레드수   (bake.py 가 부른다)
   방법: 빛마다 바로 오는 빛은 그림자 광선으로 재고(직접), 되비친 빛은 반구로 광선을 던져 맞은 자리의 이미 구한 밝기를 읽는다(세 번 되풀이). B = 받은 빛/파이 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <pthread.h>
#include <stdint.h>
typedef struct{float x,y,z;}V;
static inline V v3(float x,float y,float z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float k){return v3(a.x*k,a.y*k,a.z*k);}
static inline V had(V a,V b){return v3(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V crs(V a,V b){return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline V nrm(V a){float l=sqrtf(dot(a,a));return l>1e-12f?mul(a,1/l):v3(0,1,0);}
static inline float lum(V a){return .2126f*a.x+.7152f*a.y+.0722f*a.z;}
/* 난수 */
typedef struct{uint64_t s;}R;
static inline uint32_t rn(R*r){uint64_t o=r->s;r->s=o*6364136223846793005ULL+1442695040888963407ULL;uint32_t x=(uint32_t)(((o>>18)^o)>>27),t=(uint32_t)(o>>59);return (x>>t)|(x<<((-t)&31));}
static inline float rf(R*r){return (rn(r)>>8)*(1.f/16777216.f);}
/* 삼각형과 BVH */
static int NT;static float*P;static float*A;static V*E1,*E2,*T0,*GN;static int*ID;
typedef struct{float lo[3],hi[3];int a,n;}Nd;static Nd*N;static int NN;
typedef struct{float c[3],lo[3],hi[3];}Bx;static Bx*BX;
static void build(int k,int a,int n){
  Nd*d=&N[k];for(int i=0;i<3;i++){d->lo[i]=1e30f;d->hi[i]=-1e30f;}float cl[3]={1e30f,1e30f,1e30f},ch[3]={-1e30f,-1e30f,-1e30f};
  for(int i=a;i<a+n;i++){Bx*b=&BX[ID[i]];for(int j=0;j<3;j++){if(b->lo[j]<d->lo[j])d->lo[j]=b->lo[j];if(b->hi[j]>d->hi[j])d->hi[j]=b->hi[j];if(b->c[j]<cl[j])cl[j]=b->c[j];if(b->c[j]>ch[j])ch[j]=b->c[j];}}
  d->a=a;d->n=n;if(n<=4)return;
  int bx=-1;float bc=1e30f,bs=0;enum{K=16};
  for(int x=0;x<3;x++){float w=ch[x]-cl[x];if(w<1e-6f)continue;int c[K]={0};float lo[K][3],hi[K][3];for(int i=0;i<K;i++)for(int j=0;j<3;j++){lo[i][j]=1e30f;hi[i][j]=-1e30f;}
    for(int i=a;i<a+n;i++){Bx*b=&BX[ID[i]];int q=(int)((b->c[x]-cl[x])/w*K);if(q>=K)q=K-1;c[q]++;for(int j=0;j<3;j++){if(b->lo[j]<lo[q][j])lo[q][j]=b->lo[j];if(b->hi[j]>hi[q][j])hi[q][j]=b->hi[j];}}
    float ra[K];float l[3]={1e30f,1e30f,1e30f},h[3]={-1e30f,-1e30f,-1e30f};int cn=0,rc[K];
    for(int i=K-1;i>0;i--){cn+=c[i];for(int j=0;j<3;j++){if(lo[i][j]<l[j])l[j]=lo[i][j];if(hi[i][j]>h[j])h[j]=hi[i][j];}float X=h[0]-l[0],Y=h[1]-l[1],Z=h[2]-l[2];ra[i]=cn?X*Y+Y*Z+Z*X:0;rc[i]=cn;}
    for(int j=0;j<3;j++){l[j]=1e30f;h[j]=-1e30f;}cn=0;
    for(int i=0;i<K-1;i++){cn+=c[i];for(int j=0;j<3;j++){if(lo[i][j]<l[j])l[j]=lo[i][j];if(hi[i][j]>h[j])h[j]=hi[i][j];}if(!cn||!rc[i+1])continue;float X=h[0]-l[0],Y=h[1]-l[1],Z=h[2]-l[2],s=(X*Y+Y*Z+Z*X)*cn+ra[i+1]*rc[i+1];if(s<bc){bc=s;bx=x;bs=cl[x]+w*(i+1)/K;}}}
  int m;if(bx<0)m=a+n/2;else{int i=a,j=a+n-1;while(i<=j){if(BX[ID[i]].c[bx]<bs)i++;else{int t=ID[i];ID[i]=ID[j];ID[j]=t;j--;}}m=i;if(m==a||m==a+n)m=a+n/2;}
  int L=NN;NN+=2;d->a=L;d->n=0;build(L,a,m-a);build(L+1,m,a+n-m);}
typedef struct{float t;int id;int back;}Hit;
static inline float box(const Nd*d,const float o[3],const float iv[3],float tm){
  float t0=0,t1=tm;for(int i=0;i<3;i++){float a=(d->lo[i]-o[i])*iv[i],b=(d->hi[i]-o[i])*iv[i];float mn=a<b?a:b,mx=a<b?b:a;t0=mn>t0?mn:t0;t1=mx<t1?mx:t1;}return t0<=t1?t0:1e31f;}
static int trace(V o,V d,float tm,Hit*h,int any){
  float O[3]={o.x,o.y,o.z},I[3];float D[3]={d.x,d.y,d.z};for(int i=0;i<3;i++)I[i]=1.f/(fabsf(D[i])<1e-9f?(D[i]<0?-1e-9f:1e-9f):D[i]);
  int st[64],sp=0,k=0;int found=0;h->t=tm;h->id=-1;if(box(&N[0],O,I,tm)>1e30f)return 0;
  for(;;){Nd*n=&N[k];
    if(n->n){for(int i=n->a;i<n->a+n->n;i++){int q=ID[i];V p=crs(d,E2[q]);float det=dot(E1[q],p);if(fabsf(det)<1e-12f)continue;float iv=1/det;V s=sub(o,T0[q]);float u=dot(s,p)*iv;if(u<0||u>1)continue;V c=crs(s,E1[q]);float v=dot(d,c)*iv;if(v<0||u+v>1)continue;float t=dot(E2[q],c)*iv;if(t>1e-4f&&t<h->t){h->t=t;h->id=q;h->back=det<0;found=1;if(any)return 1;}}
      if(!sp)break;k=st[--sp];continue;}
    int a=n->a,b=a+1;float ta=box(&N[a],O,I,h->t),tb=box(&N[b],O,I,h->t);if(ta>tb){int t=a;a=b;b=t;float f=ta;ta=tb;tb=f;}
    if(ta>1e30f){if(!sp)break;k=st[--sp];continue;}k=a;if(tb<1e30f)st[sp++]=b;}
  return found;}
/* 빛 */
typedef struct{int kind;V p,u,v,n,L;float w,h,A,r;}Li;/* 0 창 1 등 2 공 */
static Li*LI;static int NL;static V SUN,SUNL;static int HASSUN;static V ENVP;static int HASENV;static V SKYT,SKYH,GRD;
static inline V sky(V d){/* 창밖: 위는 하늘, 아래는 땅에서 되비친 빛 */
  if(d.y>=0){float k=powf(1-d.y,3);return add(mul(SKYT,1-k),mul(SKYH,k));}float k=fminf(1,-d.y*6);return add(mul(SKYH,1-k),mul(GRD,k));}
static int LV_nx,LV_nz;static float LV_s;static float*LV;
static float BOX[6];
static float level(float x,float z){if(!LV)return 0;float u=(x-BOX[0])/LV_s,v=(z-BOX[2])/LV_s;int i=(int)(u+.5f),j=(int)(v+.5f);if(i<0)i=0;if(j<0)j=0;if(i>=LV_nx)i=LV_nx-1;if(j>=LV_nz)j=LV_nz-1;return LV[j*LV_nx+i];}
/* 결과 저장 */
typedef struct{int w,h;V*dir,*sun,*ind,*pos;unsigned char*ok;}Map;static Map M[6];static const V MN[6]={{0,1,0},{0,-1,0},{1,0,0},{-1,0,0},{0,0,1},{0,0,-1}};
static int G[3];static float GO[3],GD[3];typedef struct{V c;V d;}Pr;/* c 평균 색, d 밝기의 치우침 */static Pr*GDir,*GInd;static V*GP;static unsigned char*GOK;
static inline V evalp(Pr p,V n){float l0=lum(p.c);if(l0<=1e-7f)return v3(0,0,0);V r=mul(p.d,1/l0);float l=sqrtf(dot(r,r));if(l>.97f)l=.97f;V d=nrm(r);float q=.5f+.5f*dot(d,n);if(q<1e-3f)q=1e-3f;float e=1+2*l,c=(1-l)/(1+l);return mul(p.c,c+(1-c)*(e+1)*powf(q,e));}
static V grid(V p,V n,int withInd){
  float u[3]={(p.x-GO[0])/GD[0],(p.y-GO[1])/GD[1],(p.z-GO[2])/GD[2]};int b[3];float f[3];for(int i=0;i<3;i++){float v=u[i];if(v<0)v=0;if(v>G[i]-1.001f)v=G[i]-1.001f;if(G[i]==1)v=0;b[i]=(int)v;f[i]=v-b[i];}
  Pr s={{0,0,0},{0,0,0}};float W=0;for(int c=0;c<8;c++){int x=b[0]+(c&1),y=b[1]+(c>>1&1),z=b[2]+(c>>2);if(x>=G[0]||y>=G[1]||z>=G[2])continue;int k=x+G[0]*(y+G[1]*z);if(!GOK[k])continue;float w=((c&1)?f[0]:1-f[0])*((c>>1&1)?f[1]:1-f[1])*((c>>2)?f[2]:1-f[2]);W+=w;s.c=add(s.c,mul(GDir[k].c,w));s.d=add(s.d,mul(GDir[k].d,w));if(withInd){s.c=add(s.c,mul(GInd[k].c,w));s.d=add(s.d,mul(GInd[k].d,w));}}
  if(W<1e-4f)return v3(0,0,0);s.c=mul(s.c,1/W);s.d=mul(s.d,1/W);return evalp(s,n);}
/* 어떤 면의 밝기 B: 넓은 면이면 지도에서, 아니면 격자에서 */
static V look(V p,V n){
  int k=-1;float s=0,t=0,X=BOX[3]-BOX[0],Y=BOX[4]-BOX[1],Z=BOX[5]-BOX[2];
  if(n.y>.9f){if(fabsf(p.y-level(p.x,p.z))<.06f)k=0;}else if(n.y<-.9f){if(BOX[4]-p.y<.14f)k=1;}else if(n.x>.9f){if(p.x-BOX[0]<.14f)k=2;}else if(n.x<-.9f){if(BOX[3]-p.x<.14f)k=3;}else if(n.z>.9f){if(p.z-BOX[2]<.14f)k=4;}else if(n.z<-.9f){if(BOX[5]-p.z<.14f)k=5;}
  if(k<0||!M[k].w)return grid(add(p,mul(n,.28f)),n,1);
  if(k<2){s=(p.x-BOX[0])/X;t=(p.z-BOX[2])/Z;}else if(k<4){s=(p.z-BOX[2])/Z;t=1-(p.y-BOX[1])/Y;}else{s=(p.x-BOX[0])/X;t=1-(p.y-BOX[1])/Y;}
  int i=(int)(s*(M[k].w-1)+.5f),j=(int)(t*(M[k].h-1)+.5f);if(i<0)i=0;if(j<0)j=0;if(i>=M[k].w)i=M[k].w-1;if(j>=M[k].h)j=M[k].h-1;int q=j*M[k].w+i;if(!M[k].ok[q])return grid(add(p,mul(n,.28f)),n,1);return add(M[k].dir[q],M[k].ind[q]);}
static inline V tri_n(int id){return GN[id];}
static inline V alb(int id){return v3(A[id*3],A[id*3+1],A[id*3+2]);}
/* 광선이 창이나 등에 먼저 닿는지: 되비침 광선은 직접 빛을 세지 않으므로 창에 닿으면 끝 */
/* 같은 평면에 놓인 빛(천장 등, 한쪽 벽의 창)을 묶고 1m 칸으로 나눈다: 등이 수백 개인 방에서 광선마다 모두 재지 않게 */
typedef struct{V n,u,v;float d,u0,v0,cu,cv;int nu,nv,*st,*ls;}Pl;static Pl*PL;static int NP;
static void planes(void){char*done=calloc(NL+1,1);PL=calloc(NL+1,sizeof(Pl));int*g=malloc((NL+1)*sizeof(int));
  for(int i=0;i<NL;i++){if(done[i]||LI[i].kind==2)continue;Pl*q=&PL[NP++];q->n=LI[i].n;q->u=LI[i].u;q->v=LI[i].v;q->d=dot(q->n,LI[i].p);int m=0;float a0=1e9f,a1=-1e9f,b0=1e9f,b1=-1e9f;
    for(int j=i;j<NL;j++){Li*l=&LI[j];if(done[j]||l->kind==2||dot(l->n,q->n)<.99995f||fabsf(dot(q->n,l->p)-q->d)>1e-3f)continue;done[j]=1;g[m++]=j;}
#define EXT(l,ax) (.5f*((l)->w*fabsf(dot((l)->u,ax))+(l)->h*fabsf(dot((l)->v,ax))))
    for(int k=0;k<m;k++){Li*l=&LI[g[k]];float a=dot(l->p,q->u),b=dot(l->p,q->v),x=EXT(l,q->u),y=EXT(l,q->v);a0=fminf(a0,a-x);a1=fmaxf(a1,a+x);b0=fminf(b0,b-y);b1=fmaxf(b1,b+y);}
    q->nu=(int)fminf(160,fmaxf(1,ceilf(a1-a0)));q->nv=(int)fminf(160,fmaxf(1,ceilf(b1-b0)));q->u0=a0;q->v0=b0;q->cu=q->nu/(a1-a0+1e-6f);q->cv=q->nv/(b1-b0+1e-6f);q->st=calloc(q->nu*q->nv+1,sizeof(int));
    for(int pass=0;pass<2;pass++){for(int k=0;k<m;k++){Li*l=&LI[g[k]];float a=dot(l->p,q->u),b=dot(l->p,q->v),x=EXT(l,q->u),y=EXT(l,q->v);int c0=(int)fmaxf(0,floorf((a-x-a0)*q->cu)),c1=(int)fminf(q->nu-1,floorf((a+x-a0)*q->cu)),d0=(int)fmaxf(0,floorf((b-y-b0)*q->cv)),d1=(int)fminf(q->nv-1,floorf((b+y-b0)*q->cv));
        for(int c=d0;c<=d1;c++)for(int e=c0;e<=c1;e++){int z=c*q->nu+e;if(!pass)q->st[z+1]++;else q->ls[q->st[z]++]=g[k];}}
      if(!pass){for(int z=0;z<q->nu*q->nv;z++)q->st[z+1]+=q->st[z];q->ls=malloc((q->st[q->nu*q->nv]+1)*sizeof(int));}else{for(int z=q->nu*q->nv;z>0;z--)q->st[z]=q->st[z-1];q->st[0]=0;}}}
  free(done);free(g);}
static int hitLight(V o,V d,float tm,float*t,int*id){int f=0;for(int i=0;i<NP;i++){Pl*q=&PL[i];float c=dot(d,q->n);if(c>-1e-5f)continue;float k=(q->d-dot(o,q->n))/c;if(k<=1e-4f||k>=tm)continue;V x=add(o,mul(d,k));float a=(dot(x,q->u)-q->u0)*q->cu,b=(dot(x,q->v)-q->v0)*q->cv;if(a<0||b<0)continue;int e=(int)a,w=(int)b;if(e>=q->nu||w>=q->nv)continue;
    for(int z=q->st[w*q->nu+e],y=q->st[w*q->nu+e+1];z<y;z++){Li*l=&LI[q->ls[z]];V r=sub(x,l->p);if(fabsf(dot(r,l->u))<=l->w*.5f&&fabsf(dot(r,l->v))<=l->h*.5f){tm=k;*t=k;*id=q->ls[z];f=1;break;}}}return f;}
/* 바로 오는 빛. n 이 있으면 면(B), 없으면 격자 점(Pr). 면은 칸 하나의 넓이(JU, JV)를 고르게 훑는다: 가운데 한 점만 보면 블라인드 틈으로 든 햇빛이 칸마다 튀어 흰 점이 된다 */
static __thread V JU,JV,SUNO;/* SUNO: 햇빛 몫. 등과 창 빛은 세게 고르고 햇빛은 가장자리를 지켜야 해서 따로 낸다 */
static V direct(V p,V n,int ns,R*r,int face,V*dv){
  static __thread float*cd=0;static __thread int cn=0;if(cn<NL+1){cd=realloc(cd,(NL+1)*sizeof(float));cn=NL+1;}
  float s=0;for(int i=0;i<NL;i++){Li*l=&LI[i];V d=sub(l->p,p);float D=dot(d,d),w;float R2=l->kind==2?.02f:(l->w*l->w+l->h*l->h)*.25f;V u=mul(d,1/sqrtf(D+1e-9f));
      if(l->kind==2)w=lum(l->L)*l->A/(D+R2);else{float c=-dot(u,l->n),near=D<R2*2.5f;if(near)c=fmaxf(c,.35f);if(c<=0){V q=sub(p,l->p);if(dot(q,l->n)<=0)c=0;else c=.05f;}w=lum(l->L)*l->A*c/(D+R2*.5f);}
      if(face){float c=dot(u,n);if(D<R2*2.5f)c=fmaxf(c,.3f);w*=c>0?c+.02f:(R2>D*.05f?.02f:0);}s+=w;cd[i]=s;}
  V o=v3(0,0,0),dir=v3(0,0,0);if(s<=0)goto sun;
  /* 빛마다 따로 고르게 뽑는다. 한꺼번에 섞어 확률로 나누면 가운데가 가려진 창이 드물게 크게 튀어 벽에 흰 점이 남는다 */
  for(int a=0;a<NL;a++){Li*l=&LI[a];float wa=(cd[a]-(a?cd[a-1]:0))/s;V to=sub(l->p,p);float D0=dot(to,to),R0=l->kind==2?.02f:(l->w*l->w+l->h*l->h)*.25f;
    if(l->kind!=2){if(-dot(to,l->n)<=0&&D0>R0*4)continue;if(face){float ex=.5f*(l->w*fabsf(dot(l->u,n))+l->h*fabsf(dot(l->v,n)));if(dot(to,n)+ex<=0)continue;}}
    /* 멀고 몫이 작은 등은 가끔만 뽑고 그만큼 무겁게 친다(등이 백 개인 방에서 광선이 열 배로 느는 것을 막는다) */
    float ask=ns*wa*1.5f,keep=1;int lo=l->kind==2?1:D0<R0*4?8:D0<R0*16?3:1,m=(int)ceilf(ask);if(m<lo)m=lo;if(m>ns)m=ns>lo?ns:lo;if(lo==1&&ask<1){keep=fmaxf(ask,.05f);if(rf(r)>keep)continue;}float ru=rf(r),rv=rf(r);
    for(int k=0;k<m;k++){float U=ru+k*.7548776662f,W=rv+k*.5698402910f;U-=floorf(U);W-=floorf(W);V q,ln;float g;
    V p0=p;if(face)p0=add(p,add(mul(JU,rf(r)-.5f),mul(JV,rf(r)-.5f)));
    if(l->kind==2){V z=nrm(v3(rf(r)-.5f,rf(r)-.5f,rf(r)-.5f));q=add(l->p,mul(z,l->r));}else q=add(l->p,add(mul(l->u,(U-.5f)*l->w),mul(l->v,(W-.5f)*l->h)));
    V d=sub(q,p0);float D=dot(d,d),t=sqrtf(D);d=mul(d,1/t);ln=l->n;V L=l->L;if(l->kind==2)g=l->A/fmaxf(D,.01f);else{float c=-dot(d,ln);if(c<=0)continue;g=c*l->A/fmaxf(D,.012f);if(l->kind==0)L=had(L,sky(d));}
    float c=face?dot(d,n):1;if(c<=0)continue;Hit h;if(t>.03f&&trace(p0,d,t-.025f,&h,1))continue;float w=g*c/(m*keep);V e=mul(L,w);o=add(o,e);dir=add(dir,mul(d,lum(e)));}}
sun:SUNO=v3(0,0,0);if(HASSUN){V was=o;int m=face?36:6;for(int k=0;k<m;k++){V p0=p;if(face)p0=add(p,add(mul(JU,(k%6+rf(r))/6-.5f),mul(JV,(k/6+rf(r))/6-.5f)));V d=nrm(add(SUN,mul(v3(rf(r)-.5f,rf(r)-.5f,rf(r)-.5f),.012f)));float c=face?dot(d,n):1;if(c<=0)continue;float t;int id;if(!hitLight(p0,d,1e3f,&t,&id)||LI[id].kind!=0)continue;Hit h;if(trace(p0,d,t-.02f,&h,1))continue;V e=mul(SUNL,c/m);o=add(o,e);dir=add(dir,mul(d,lum(e)));}SUNO=mul(sub(o,was),1/(float)M_PI);}
  if(face)return mul(o,1/(float)M_PI);*dv=mul(dir,.25f/(float)M_PI);return mul(o,.25f/(float)M_PI);}
static void basis(V n,V*a,V*b){*a=nrm(fabsf(n.y)<.9f?crs(v3(0,1,0),n):crs(v3(1,0,0),n));*b=crs(n,*a);}
static V gather(V p,V n,int ns,R*r,float*bad){V t,b;basis(n,&t,&b);V o=v3(0,0,0);int bk=0;float x0=rf(r),y0=rf(r);
  for(int k=0;k<ns;k++){float u=(k+.5f)/ns+x0,w=k*.6180339887f+y0;u-=floorf(u);w-=floorf(w);float s=sqrtf(u),c=sqrtf(1-u),a=6.2831853f*w;V d=add(add(mul(t,s*cosf(a)),mul(b,s*sinf(a))),mul(n,c));Hit h;if(!trace(p,d,1e4f,&h,0))continue;float lt;int li;if(hitLight(p,d,h.t,&lt,&li))continue;
    if(h.back&&h.t<.6f)bk++;V hn=tri_n(h.id);if(dot(hn,d)>0)hn=mul(hn,-1);V q=add(p,mul(d,h.t));o=add(o,had(alb(h.id),look(q,hn)));}
  *bad=(float)bk/ns;return mul(o,1.f/ns);}
static Pr gatherp(V p,int ns,R*r,float*bad){Pr o={{0,0,0},{0,0,0}};int bk=0;float x0=rf(r),y0=rf(r);
  for(int k=0;k<ns;k++){float u=(k+.5f)/ns+x0,w=k*.6180339887f+y0;u-=floorf(u);w-=floorf(w);float y=1-2*u,s=sqrtf(fmaxf(0,1-y*y)),a=6.2831853f*w;V d=v3(s*cosf(a),y,s*sinf(a));Hit h;if(!trace(p,d,1e4f,&h,0))continue;if(h.back&&h.t<1.2f)bk++;float lt;int li;if(hitLight(p,d,h.t,&lt,&li))continue;
    V hn=tri_n(h.id);if(dot(hn,d)>0)hn=mul(hn,-1);V q=add(p,mul(d,h.t));V L=had(alb(h.id),look(q,hn));o.c=add(o.c,L);o.d=add(o.d,mul(d,lum(L)));}
  *bad=(float)bk/ns;o.c=mul(o.c,1.f/ns);o.d=mul(o.d,1.f/ns);return o;}
/* 일 나누기 */
static int JOB,NTH,NS;static int NEXT;static pthread_mutex_t MX=PTHREAD_MUTEX_INITIALIZER;static V*OUTM[6];static Pr*OUTG;static int ROWS;static int HALF=2;
static int take(void){pthread_mutex_lock(&MX);int k=NEXT++;pthread_mutex_unlock(&MX);return k;}
static void rowmap(int k,int j,R*r){Map*m=&M[k];V n=MN[k];
  for(int i=0;i<m->w;i++){int q=j*m->w+i;
    if(JOB==0){/* 자리 정하기와 직접 빛 */
      float s=m->w>1?(float)i/(m->w-1):.5f,t=m->h>1?(float)j/(m->h-1):.5f,e=.012f;V p;if(k<2){p.x=BOX[0]+s*(BOX[3]-BOX[0]);p.z=BOX[2]+t*(BOX[5]-BOX[2]);p.x=fminf(BOX[3]-e,fmaxf(BOX[0]+e,p.x));p.z=fminf(BOX[5]-e,fmaxf(BOX[2]+e,p.z));p.y=k?BOX[4]-.01f:level(p.x,p.z)+.006f;}
      else{p.y=BOX[1]+(1-t)*(BOX[4]-BOX[1]);p.y=fminf(BOX[4]-e,fmaxf(BOX[1]+e,p.y));if(k<4){p.z=BOX[2]+s*(BOX[5]-BOX[2]);p.z=fminf(BOX[5]-e,fmaxf(BOX[2]+e,p.z));p.x=k==2?BOX[0]+e:BOX[3]-e;}else{p.x=BOX[0]+s*(BOX[3]-BOX[0]);p.x=fminf(BOX[3]-e,fmaxf(BOX[0]+e,p.x));p.z=k==4?BOX[2]+e:BOX[5]-e;}}
      /* 벽 앞에 덧댄 판 속이면 그 앞면으로 나온다 */
      if(k<2)for(int z=0;z<4;z++){Hit h;if(trace(p,n,k==0?.10f:.13f,&h,0)&&h.back)p=add(p,mul(n,h.t+.004f));else break;}
      else{/* 벽 지도는 벽에서 14cm 안의 면이 모두 같이 읽는다. 벽에서 조금 떠 있는 얇은 천(두루마리 가림막)이나 판 뒤에 남으면 그 면이 얼룩지므로 13cm 안의 면은 앞뒤를 가리지 않고 모두 지나 앞으로 나온다 */
        float left=.13f;for(int z=0;z<8;z++){Hit h;if(left<=0||!trace(p,n,left,&h,0))break;p=add(p,mul(n,h.t+.003f));left-=h.t+.003f;}}
      float X=(BOX[3]-BOX[0])/m->w,Y=(BOX[4]-BOX[1])/m->h,Z=(BOX[5]-BOX[2]);if(k<2){JU=v3(X,0,0);JV=v3(0,0,Z/m->h);}else{JU=k<4?v3(0,0,Z/m->w):v3(X,0,0);JV=v3(0,Y,0);}
      m->pos[q]=p;m->ok[q]=1;m->dir[q]=direct(p,n,NS,r,1,0);m->sun[q]=SUNO;}
    else{if(i%HALF||j%HALF)continue;float bad;OUTM[k][q]=gather(m->pos[q],n,NS,r,&bad);if(JOB==1)m->ok[q]=bad<.45f;}}}
static void*work(void*a){(void)a;for(;;){int k=take();if(k>=ROWS)break;R r={0x9e3779b97f4a7c15ULL*(uint64_t)(k+1)^(uint64_t)(JOB*7919+13)};rn(&r);int j=k;int done=0;
    for(int m=0;m<6;m++){if(!M[m].w)continue;if(j<M[m].h){rowmap(m,j,&r);done=1;break;}j-=M[m].h;}if(done)continue;
    /* 격자: 한 줄(x) 씩 */
    int y=j%G[1],z=j/G[1];for(int x=0;x<G[0];x++){int q=x+G[0]*(y+G[1]*z);if(JOB==0){V dv;GOK[q]=1;GDir[q].c=direct(GP[q],v3(0,1,0),NS*2,&r,0,&dv);GDir[q].d=dv;}else{float bad;OUTG[q]=gatherp(GP[q],NS*2,&r,&bad);if(JOB==1)GOK[q]=bad<.30f;}}}
  return 0;}
static void run(int job,int ns){JOB=job;NS=ns;NEXT=0;pthread_t t[64];for(int i=0;i<NTH;i++)pthread_create(&t[i],0,work,0);for(int i=0;i<NTH;i++)pthread_join(t[i],0);}
/* 반씩 건너뛴 칸을 채우고 못 쓰는 칸은 이웃으로 메운다 */
static void fill(int k){Map*m=&M[k];int w=m->w,h=m->h;V*o=OUTM[k];
  for(int j=0;j<h;j+=HALF)for(int i=0;i<w;i++){int a=i/HALF*HALF,b=a+HALF<w?a+HALF:a;float f=(float)(i-a)/HALF;if(i%HALF)o[j*w+i]=add(mul(o[j*w+a],1-f),mul(o[j*w+b],f));}
  for(int j=0;j<h;j++)if(j%HALF){int a=j/HALF*HALF,b=a+HALF<h?a+HALF:a;float f=(float)(j-a)/HALF;for(int i=0;i<w;i++)o[j*w+i]=add(mul(o[a*w+i],1-f),mul(o[b*w+i],f));}
  if(JOB==1)for(int j=0;j<h;j++)for(int i=0;i<w;i++)if(i%HALF||j%HALF)m->ok[j*w+i]=m->ok[(j/HALF*HALF)*w+i/HALF*HALF];
  memcpy(m->ind,o,sizeof(V)*w*h);}
int main(int c,char**v){
  if(c<5)return 1;FILE*f=fopen(v[1],"rb");fseek(f,0,2);long z=ftell(f);fseek(f,0,0);NT=z/48;P=malloc(NT*36L);A=malloc(NT*12L);if(fread(P,36,NT,f)!=(size_t)NT||fread(A,12,NT,f)!=(size_t)NT)return 2;fclose(f);NTH=atoi(v[4]);
  f=fopen(v[2],"r");char k[32];int gather1=40,gather2=40,gather3=160,dns=32;float gi[3];SKYT=v3(.42f,.62f,1.f);SKYH=v3(.95f,.98f,1.f);GRD=v3(.30f,.29f,.25f);
  while(fscanf(f,"%31s",k)==1){
    if(!strcmp(k,"box")){for(int i=0;i<6;i++)if(fscanf(f,"%f",&BOX[i])!=1)return 3;}
    else if(!strcmp(k,"map")){int i,w,h;if(fscanf(f,"%d%d%d",&i,&w,&h)!=3)return 3;M[i].w=w;M[i].h=h;long n=(long)w*h;M[i].dir=calloc(n,12);M[i].sun=calloc(n,12);M[i].ind=calloc(n,12);M[i].pos=calloc(n,12);M[i].ok=calloc(n,1);OUTM[i]=calloc(n,12);}
    else if(!strcmp(k,"grid")){for(int i=0;i<3;i++)if(fscanf(f,"%d",&G[i])!=1)return 3;for(int i=0;i<3;i++)if(fscanf(f,"%f",&GO[i])!=1)return 3;for(int i=0;i<3;i++)if(fscanf(f,"%f",&GD[i])!=1)return 3;}
    else if(!strcmp(k,"light")){LI=realloc(LI,sizeof(Li)*(NL+1));Li*l=&LI[NL++];memset(l,0,sizeof*l);if(fscanf(f,"%d %f%f%f %f%f%f %f%f%f %f%f%f %f%f %f%f%f",&l->kind,&l->p.x,&l->p.y,&l->p.z,&l->u.x,&l->u.y,&l->u.z,&l->v.x,&l->v.y,&l->v.z,&l->n.x,&l->n.y,&l->n.z,&l->w,&l->h,&l->L.x,&l->L.y,&l->L.z)!=18)return 3;l->r=.06f;l->A=l->kind==2?.05f:l->w*l->h;}
    else if(!strcmp(k,"sun")){HASSUN=1;if(fscanf(f,"%f%f%f%f%f%f",&SUN.x,&SUN.y,&SUN.z,&SUNL.x,&SUNL.y,&SUNL.z)!=6)return 3;SUN=nrm(SUN);}
    else if(!strcmp(k,"env")){HASENV=1;if(fscanf(f,"%f%f%f",&ENVP.x,&ENVP.y,&ENVP.z)!=3)return 3;}
    else if(!strcmp(k,"sky")){if(fscanf(f,"%f%f%f%f%f%f%f%f%f",&SKYT.x,&SKYT.y,&SKYT.z,&SKYH.x,&SKYH.y,&SKYH.z,&GRD.x,&GRD.y,&GRD.z)!=9)return 3;}
    else if(!strcmp(k,"level")){if(fscanf(f,"%d%d%f",&LV_nx,&LV_nz,&LV_s)!=3)return 3;LV=malloc(sizeof(float)*LV_nx*LV_nz);for(int i=0;i<LV_nx*LV_nz;i++)if(fscanf(f,"%f",&LV[i])!=1)return 3;}
    else if(!strcmp(k,"rays")){if(fscanf(f,"%d%d%d%d",&dns,&gather1,&gather2,&gather3)!=4)return 3;}
    else return 4;}
  fclose(f);(void)gi;planes();
  E1=malloc(NT*sizeof(V));E2=malloc(NT*sizeof(V));T0=malloc(NT*sizeof(V));GN=malloc(NT*sizeof(V));ID=malloc(NT*sizeof(int));BX=malloc(NT*sizeof(Bx));N=malloc(sizeof(Nd)*(2L*NT+2));int m=0;
  for(int i=0;i<NT;i++){float*p=P+i*9;V a=v3(p[0],p[1],p[2]),b=v3(p[3],p[4],p[5]),d=v3(p[6],p[7],p[8]);T0[i]=a;E1[i]=sub(b,a);E2[i]=sub(d,a);V n=crs(E1[i],E2[i]);if(dot(n,n)<1e-16f)continue;GN[i]=nrm(n);Bx*x=&BX[i];for(int j=0;j<3;j++){float q=fminf(p[j],fminf(p[j+3],p[j+6])),w=fmaxf(p[j],fmaxf(p[j+3],p[j+6]));x->lo[j]=q-1e-5f;x->hi[j]=w+1e-5f;x->c[j]=(q+w)*.5f;}ID[m++]=i;}
  NN=1;build(0,0,m);free(BX);
  long g=(long)G[0]*G[1]*G[2];GDir=calloc(g,sizeof(Pr));GInd=calloc(g,sizeof(Pr));OUTG=calloc(g,sizeof(Pr));GP=calloc(g,sizeof(V));GOK=calloc(g,1);
  for(int z=0;z<G[2];z++)for(int y=0;y<G[1];y++)for(int x=0;x<G[0];x++){V p=v3(GO[0]+x*GD[0],GO[1]+y*GD[1],GO[2]+z*GD[2]);float e=.05f;p.x=fminf(BOX[3]-e,fmaxf(BOX[0]+e,p.x));p.y=fminf(BOX[4]-e,fmaxf(BOX[1]+e,p.y));p.z=fminf(BOX[5]-e,fmaxf(BOX[2]+e,p.z));
    float lv=level(p.x,p.z);if(p.y<lv+e)p.y=lv+e;/* 가구 속에 든 점은 위로 조금 옮겨 본다 */
    for(int t=0;t<6;t++){Hit h;if(trace(p,v3(0.001f,1,0.002f),1.2f,&h,0)&&h.back)p=add(p,v3(0,h.t+.03f,0));else break;}if(p.y>BOX[4]-e)p.y=BOX[4]-e;GP[x+G[0]*(y+G[1]*z)]=p;}
  ROWS=G[1]*G[2];for(int i=0;i<6;i++)ROWS+=M[i].h;
  run(0,dns);int gs[3]={gather1,gather2,gather3};for(int s=1;s<=3;s++){run(s,gs[s-1]);for(int i=0;i<6;i++)if(M[i].w)fill(i);memcpy(GInd,OUTG,g*sizeof(Pr));}
  /* 방 한가운데 둘레 그림(반사용) */
  enum{EW=128,EH=64};V*env=calloc(EW*EH,12);V c0=v3((BOX[0]+BOX[3])*.5f,BOX[1]+fminf(1.7f,(BOX[4]-BOX[1])*.45f),(BOX[2]+BOX[5])*.5f);if(HASENV)c0=ENVP;for(int t=0;t<8;t++){Hit h;if(trace(c0,v3(0.001f,1,0.002f),1.5f,&h,0)&&h.back)c0.y+=h.t+.05f;else break;}
  R r={12345};for(int j=0;j<EH;j++)for(int i=0;i<EW;i++){V o=v3(0,0,0);for(int s=0;s<16;s++){float u=(i+rf(&r))/EW,w=1-(j+rf(&r))/EH,ph=(u-.5f)*6.2831853f,y=sinf((w-.5f)*(float)M_PI),q=sqrtf(fmaxf(0,1-y*y));V d=v3(cosf(ph)*q,y,sinf(ph)*q);Hit h;float lt=1e9f;int li=-1;int hit=trace(c0,d,1e4f,&h,0);if(hitLight(c0,d,hit?h.t:1e4f,&lt,&li)){V L=LI[li].L;if(LI[li].kind==0)L=had(L,sky(d));o=add(o,L);continue;}if(!hit)continue;V hn=tri_n(h.id);if(dot(hn,d)>0)hn=mul(hn,-1);o=add(o,had(alb(h.id),look(add(c0,mul(d,h.t)),hn)));}env[j*EW+i]=mul(o,1/16.f);}
  f=fopen(v[3],"wb");for(int i=0;i<6;i++)if(M[i].w){long n=(long)M[i].w*M[i].h;for(long j=0;j<n;j++)M[i].dir[j]=sub(M[i].dir[j],M[i].sun[j]);fwrite(M[i].dir,12,n,f);fwrite(M[i].sun,12,n,f);fwrite(M[i].ind,12,n,f);fwrite(M[i].ok,1,n,f);}fwrite(GDir,sizeof(Pr),g,f);fwrite(GInd,sizeof(Pr),g,f);fwrite(GOK,1,g,f);fwrite(env,12,EW*EH,f);fclose(f);
  printf("삼각형 %d, 마디 %d, 빛 %d\n",m,NN,NL);return 0;}

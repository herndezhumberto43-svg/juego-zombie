// Acomoda los cuadritos de las texturas ETC2 para que se compriman mejor: donde casi no se nota, un cuadro repite los bytes de otro cercano.
// Trabaja por unidades de 8 bytes. tipo 0 = color ETC2; tipo 1 = EAC de 8 bits (transparencia); tipo 2 = EAC de 11 bits (relieve)
#include <stdint.h>
#include <string.h>
#include <stdlib.h>
#define V 192
static const int MO[8][2]={{2,8},{5,17},{9,29},{13,42},{18,60},{24,80},{33,106},{47,183}}, DI[8]={3,6,11,16,23,32,41,64};
static const int EA[16][8]={{-3,-6,-9,-15,2,5,8,14},{-3,-7,-10,-13,2,6,9,12},{-2,-5,-8,-13,1,4,7,12},{-2,-4,-6,-13,1,3,5,12},{-3,-6,-8,-12,2,5,7,11},{-3,-7,-9,-11,2,6,8,10},{-4,-7,-8,-11,3,6,7,10},{-3,-5,-8,-11,2,4,7,10},{-2,-6,-8,-10,1,5,7,9},{-2,-5,-8,-10,1,4,7,9},{-2,-4,-8,-10,1,3,7,9},{-2,-5,-7,-10,1,4,6,9},{-3,-4,-7,-10,2,3,6,9},{-1,-2,-3,-10,0,1,2,9},{-4,-6,-8,-9,3,5,7,8},{-3,-5,-7,-9,2,4,6,8}};
static inline int cl(int v){return v<0?0:v>255?255:v;}
// deja en pal[16][4][3] los colores posibles de cada punto; devuelve 0 si el cuadro es liso (sin selectores)
static int paleta(const uint8_t*b,uint8_t pal[16][4][3],uint8_t out[48]){
  int c[2][3],i,k,s; int d=b[3]&2;
  if(d){ int r=b[0]>>3,g=b[1]>>3,bb=b[2]>>3,dr=(int8_t)((b[0]&7)<<5)>>5,dg=(int8_t)((b[1]&7)<<5)>>5,db=(int8_t)((b[2]&7)<<5)>>5; int r2=r+dr,g2=g+dg,b2=bb+db;
    if(r2<0||r2>31||g2<0||g2>31){ int a[2][3],P[4][3],q;
      if(r2<0||r2>31){ a[0][0]=(((b[0]>>3)&3)<<2)|(b[0]&3);a[0][1]=b[1]>>4;a[0][2]=b[1]&15;a[1][0]=b[2]>>4;a[1][1]=b[2]&15;a[1][2]=b[3]>>4; q=DI[(((b[3]>>2)&3)<<1)|(b[3]&1)]; for(i=0;i<3;i++){a[0][i]*=17;a[1][i]*=17;P[0][i]=a[0][i];P[1][i]=cl(a[1][i]+q);P[2][i]=a[1][i];P[3][i]=cl(a[1][i]-q);} }
      else { a[0][0]=(b[0]>>3)&15;a[0][1]=((b[0]&7)<<1)|((b[1]>>4)&1);a[0][2]=(b[1]&8)|((b[1]&3)<<1)|(b[2]>>7);a[1][0]=(b[2]>>3)&15;a[1][1]=((b[2]&7)<<1)|(b[3]>>7);a[1][2]=(b[3]>>3)&15; int u=(a[0][0]<<8)|(a[0][1]<<4)|a[0][2],w=(a[1][0]<<8)|(a[1][1]<<4)|a[1][2]; q=DI[(b[3]&4)|((b[3]&1)<<1)|(u>=w)]; for(i=0;i<3;i++){a[0][i]*=17;a[1][i]*=17;P[0][i]=cl(a[0][i]+q);P[1][i]=cl(a[0][i]-q);P[2][i]=cl(a[1][i]+q);P[3][i]=cl(a[1][i]-q);} }
      for(k=0;k<16;k++)for(s=0;s<4;s++)for(i=0;i<3;i++)pal[k][s][i]=P[s][i]; return 1; }
    if(b2<0||b2>31){ int O[3],H[3],W[3]; O[0]=(b[0]>>1)&63;O[1]=((b[0]&1)<<6)|((b[1]>>1)&63);O[2]=((b[1]&1)<<5)|(b[2]&0x18)|((b[2]&3)<<1)|(b[3]>>7);H[0]=(((b[3]>>2)&31)<<1)|(b[3]&1);H[1]=(b[4]>>1)&127;H[2]=((b[4]&1)<<5)|(b[5]>>3);W[0]=((b[5]&7)<<3)|(b[6]>>5);W[1]=((b[6]&31)<<2)|(b[7]>>6);W[2]=b[7]&63;
      for(i=0;i<3;i++){ if(i==1){O[i]=(O[i]<<1)|(O[i]>>6);H[i]=(H[i]<<1)|(H[i]>>6);W[i]=(W[i]<<1)|(W[i]>>6);} else {O[i]=(O[i]<<2)|(O[i]>>4);H[i]=(H[i]<<2)|(H[i]>>4);W[i]=(W[i]<<2)|(W[i]>>4);} }
      for(k=0;k<16;k++){int x=k/4,y=k%4; for(i=0;i<3;i++)out[k*3+i]=cl((x*(H[i]-O[i])+y*(W[i]-O[i])+4*O[i]+2)>>2);} return 0; }
    c[0][0]=(r<<3)|(r>>2);c[0][1]=(g<<3)|(g>>2);c[0][2]=(bb<<3)|(bb>>2);c[1][0]=(r2<<3)|(r2>>2);c[1][1]=(g2<<3)|(g2>>2);c[1][2]=(b2<<3)|(b2>>2);
  } else for(i=0;i<3;i++){c[0][i]=(b[i]>>4)*17;c[1][i]=(b[i]&15)*17;}
  int t[2]={b[3]>>5,(b[3]>>2)&7}; for(k=0;k<16;k++){int x=k/4,y=k%4,u=(b[3]&1)?(y>1):(x>1); for(s=0;s<4;s++){int m=MO[t[u]][s&1]; if(s&2)m=-m; for(i=0;i<3;i++)pal[k][s][i]=cl(c[u][i]+m);}} return 1; }
static void sel4(const uint8_t*b,uint8_t*s){ unsigned m=(b[4]<<8)|b[5],l=(b[6]<<8)|b[7]; for(int k=0;k<16;k++)s[k]=(((m>>k)&1)<<1)|((l>>k)&1); }
static void sel8(const uint8_t*b,uint8_t*s){ uint64_t v=0; for(int i=2;i<8;i++)v=(v<<8)|b[i]; for(int k=0;k<16;k++)s[k]=(v>>(45-3*k))&7; }
void decodifica(const uint8_t*b,uint8_t*out){ uint8_t p[16][4][3],s[16]; if(paleta(b,p,out)){sel4(b,s);for(int k=0;k<16;k++)memcpy(out+k*3,p[k][s[k]],3);} }
// d: datos de un nivel; n: unidades; paso: cada cuántas unidades hay una de este tipo; bw: unidades de este tipo por renglón
long repite(uint8_t*d,long n,int paso,int bw,int tipo,float lam){
  uint8_t (*S)[16]=malloc(n*16); int C=tipo?16:48; int16_t *D=malloc(n*48*2); long cam=0,ult=0; 
  for(long i=0;i<n;i++){ uint8_t*b=d+i*8*paso; int16_t o[48]; float E[16][8]; int ns=tipo?8:4,lis=0; uint8_t s[16];
    if(!tipo){ uint8_t p[16][4][3],q[48]; if(paleta(b,p,q)){ sel4(b,s); for(int k=0;k<16;k++){ const uint8_t*z=p[k][s[k]]; for(int c=0;c<3;c++)o[k*3+c]=z[c]; for(int j=0;j<4;j++){int a=p[k][j][0]-z[0],e=p[k][j][1]-z[1],f=p[k][j][2]-z[2]; E[k][j]=a*a+1.5f*e*e+f*f*.7f;} } } else {lis=1;sel4(b,s);for(int k=0;k<48;k++)o[k]=q[k];} }
    else { int ba=b[0],mu=b[1]>>4,*T=(int*)EA[b[1]&15]; sel8(b,s); for(int k=0;k<16;k++){ int v[8]; for(int j=0;j<8;j++){ if(tipo==1)v[j]=cl(ba+T[j]*mu)*8; else {v[j]=ba*8+4+T[j]*(mu?mu*8:1); v[j]=v[j]<0?0:v[j]>2047?2047:v[j];} } o[k]=v[s[k]]; for(int j=0;j<8;j++){float a=(v[j]-o[k])/8.f;E[k][j]=a*a;} } }
    float m=0,va=0; for(int k=0;k<C;k++)m+=o[k]; m/=C; if(!tipo){ float mm[3]={0,0,0}; for(int k=0;k<48;k++)mm[k%3]+=o[k]/16.f; for(int k=0;k<48;k++){float a=o[k]-mm[k%3];va+=a*a;} va/=48; } else { for(int k=0;k<16;k++){float a=(o[k]-m)/8;va+=a*a;} va/=16; }
    float q=(va+3)/70; q=q<.04f?.04f:q>1.6f?1.6f:q; float la=lam*q, lit=7.1f, mej=la*lit*8, e0=1e9; long jb=-1; int mod=0; float top=mej;
    long a0=i-V<0?0:i-V; for(int z=0;z<2;z++){ long u=z?i-bw-24:a0,w=z?i-bw+40:i; if(z){ if(bw<=V)break; if(w>i-V)w=i-V; } if(u<0)u=0; for(long j=u;j<w;j++){
        float bi=(ult&&i-j==ult)?1.5f:22; float R=la*bi; if(R<mej){ int32_t e=0; const int16_t*y=D+j*48; if(tipo){for(int k=0;k<16;k++){int a=o[k]-y[k];e+=a*a;} float f=e/64.f; if(f+R<mej){mej=f+R;jb=j;mod=1;}} else {for(int k=0;k<48;k++){int a=o[k]-y[k];e+=a*a;} if(e*1.07f+R<mej){mej=e*1.07f+R;jb=j;mod=1;}} }
        if(!lis){ float R2=la*(22+lit*(tipo?2:4)); if(R2<mej){ float e=0; const uint8_t*t=S[j]; for(int k=0;k<8;k++)e+=E[k][t[k]]; if(e+R2<mej){ for(int k=8;k<16;k++)e+=E[k][t[k]]; if(e+R2<mej){mej=e+R2;jb=j;mod=2;} } } } } }
    if(jb>=0){ uint8_t*c=d+jb*8*paso; int h=tipo?2:4; if(mod==1){ if(memcmp(b,c,8)){memcpy(b,c,8);cam++;} ult=i-jb; } else { if(memcmp(b+h,c+h,8-h)){memcpy(b+h,c+h,8-h);cam++;} ult=i-jb; } } else ult=0;
    // lo que de verdad quedó
    if(!tipo){ uint8_t q[48]; decodifica(b,q); for(int k=0;k<48;k++)D[i*48+k]=q[k]; sel4(b,S[i]); } else { int ba=b[0],mu=b[1]>>4,*T=(int*)EA[b[1]&15]; sel8(b,S[i]); for(int k=0;k<16;k++){ int j=S[i][k],v; if(tipo==1)v=cl(ba+T[j]*mu)*8; else {v=ba*8+4+T[j]*(mu?mu*8:1); v=v<0?0:v>2047?2047:v;} D[i*48+k]=v; } }
  }
  free(S);free(D);return cam; }

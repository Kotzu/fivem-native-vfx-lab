#pragma once
#include "ragekit/particle.h"
#include "ragekit/hash.h"
#include <algorithm>
#include <array>
#include <cmath>
#include <stdexcept>
#include <string>
#include <vector>

// Original sprite-effect authoring graph. All asset content is generated here.
// Legacy RSC7 writer; the generated graph is read back by RageKit before preview.
namespace creator {
using namespace rk;
using B=std::shared_ptr<PtxBlock>;
using V=std::array<float,4>;
inline B block(PtxType t,size_t n){auto b=std::make_shared<PtxBlock>();b->type=t;b->bytes.resize(n);return b;}
inline B str(std::string s){auto b=block(PtxType::String,s.size()+1);std::copy(s.begin(),s.end(),b->bytes.begin());return b;}
inline void link(B b,unsigned at,B to,unsigned off=0){b->links.push_back({at,to,off});}
inline void name(B b,unsigned at,std::string s){link(b,at,str(s));}
inline void counts(B b,unsigned at,unsigned n,unsigned cap){b->set<uint16_t>(at+8,n);b->set<uint16_t>(at+10,cap);}
inline void ptrs(B b,unsigned at,const std::vector<B>& items,unsigned cap=0){
 if(items.empty())return;cap=std::max<unsigned>(cap,items.size());auto a=block(PtxType::PointerArray,cap*8);
 for(unsigned i=0;i<items.size();i++)link(a,i*8,items[i]);link(b,at,a);counts(b,at,items.size(),cap);
}
inline void klist(B b,unsigned at,unsigned first,unsigned n,unsigned cap){
 auto a=block(PtxType::PointerArray,cap*8);for(unsigned i=0;i<n;i++)link(a,i*8,b,first+i*0x90);link(b,at,a);counts(b,at,n,cap);
}
inline void kfp(B b,unsigned at,const char* key,std::initializer_list<std::pair<float,V>> val){
 b->set<uint32_t>(at+0x68,joaat_lower(key));if(val.size()==0)return;
 auto a=block(PtxType::KeyframePropValues,val.size()*32);unsigned i=0;
 for(auto& [t,v]:val){a->set<float>(i*32,t);for(unsigned j=0;j<4;j++)a->set<float>(i*32+16+j*4,v[j]);i++;}
 link(b,at+0x70,a);counts(b,at+0x70,i,i);
}
inline void k(B b,unsigned at,const char* key,V v){kfp(b,at,key,{{0,v}});}
inline B behaviour(uint32_t type,size_t size){auto b=block(PtxType::Behaviour,size);b->set<uint32_t>(8,type);b->set<uint32_t>(4,1);return b;}
inline B domain(bool target,float radius,float height,float z,unsigned shape,bool relative=true,float shell=0){
 auto b=block(PtxType::Domain,0x280);b->set<uint32_t>(4,1);b->set<uint32_t>(8,target?1:0);b->set<uint8_t>(12,shape);b->set<uint8_t>(0x11,target&&relative);
 const char* keys[][4]={{"ptxCreationDomain:m_positionKFP","ptxCreationDomain:m_rotationKFP","ptxCreationDomain:m_sizeOuterKFP","ptxCreationDomain:m_sizeInnerKFP"},{"ptxTargetDomain:m_positionKFP","ptxTargetDomain:m_rotationKFP","ptxTargetDomain:m_sizeOuterKFP","ptxTargetDomain:m_sizeInnerKFP"}};
 k(b,0x18,keys[target][0],{0,0,z,0});k(b,0xa8,keys[target][1],shape==2?V{90,0,0,0}:V{0,0,0,0});k(b,0x138,keys[target][2],shape==2?V{radius,height,radius,0}:V{radius,radius,height,0});k(b,0x1c8,keys[target][3],shape==2?V{radius*shell,0,radius*shell,0}:V{radius*shell,radius*shell,height*shell,0});
 klist(b,0x260,0x18,4,16);return b;
}
// Original, deterministic volumetric-looking sprites. No ripped textures, no film frames.
// Multi-octave turbulence is baked into grayscale/alpha, so the exact same art is in the YPT.
inline float saturate(float x){return std::clamp(x,0.f,1.f);}
inline float smooth(float x){x=saturate(x);return x*x*(3-2*x);}
inline float hash2(int x,int y,uint32_t seed){uint32_t h=uint32_t(x)*0x9e3779b9u^uint32_t(y)*0x85ebca6bu^seed*0xc2b2ae35u;h^=h>>16;h*=0x7feb352du;h^=h>>15;h*=0x846ca68bu;return float(h>>8)/16777215.f;}
inline float noise(float x,float y,uint32_t seed){int i=int(std::floor(x)),j=int(std::floor(y));float a=smooth(x-i),b=smooth(y-j);return std::lerp(std::lerp(hash2(i,j,seed),hash2(i+1,j,seed),a),std::lerp(hash2(i,j+1,seed),hash2(i+1,j+1,seed),a),b);}
inline float fbm(float x,float y,uint32_t seed){float n=0,w=.53f;for(int k=0;k<5;k++){n+=w*noise(x,y,seed+57*k);float xx=1.76f*x-.97f*y,yy=.97f*x+1.76f*y;x=xx+13.2f;y=yy+7.7f;w*=.49f;}return n;}
inline Texture texture(const std::string& n,int style,unsigned seed){
 constexpr int S=128;
 Texture t;t.name=n;t.width=t.height=S;t.format=TextureFormat::A8B8G8R8;t.unk32=0x80;t.usage_data=0x88000000|16384;t.set_usage(TextureUsage::Diffuse);t.data.resize(S*S*4);
 for(int y=0;y<S;y++)for(int x=0;x<S;x++){
  float u=(x+.5f)*2/S-1,v=(y+.5f)*2/S-1,r=std::hypot(u,v),a=0,lum=1;
  float angle=std::atan2(v,u);
  float qx=fbm(u*2.7f+9,v*2.7f-4,seed),qy=fbm(u*2.7f-8,v*2.7f+9,seed+91);
  float f=fbm(u*3.1f+2.7f*qx,v*3.1f+2.7f*qy,seed+171);
  float fine=fbm(u*9,v*9,seed+47);
  if(style==0){ // roiling, non-directional charcoal smoke, no hard edge
   float edge=.71f+.33f*(f-.35f);
   float mass=smooth((edge-r)*5.5f),boundary=smooth((1-r)*9);
   a=mass*boundary*saturate(.31f+1.25f*f+.36f*fine);
   lum=.18f+.70f*saturate(f*1.38f+.25f*fine);
  } else if(style==1){ // burned, fractured soot shards: no circular rim or outline
   float du=u+.18f*(qx-.5f),dv=v+.20f*(qy-.5f);
   float shard=std::abs(du)*1.25f+std::abs(dv)*.93f;
   float cut=shard+.38f*(f-.5f)+.12f*(fine-.5f);
   float density=smooth((.79f-cut)*11.5f)*smooth((1-r)*9);
   float split=smooth((fine-.29f)*7);
   a=density*(.63f+.37f*split);
   // Pockets of reflected energy are discontinuous and internal, not an external rim.
   lum=.035f+.27f*smooth((f-.52f)*5)*smooth((fine-.38f)*5);
  } else if(style==2){ // soft arterial pulse, with turbulent falloff
   a=std::pow(saturate(1-r),1.85f)*(.77f+.23f*f);
   lum=.63f+.37f*smooth((1-r)*2);
  } else if(style==3){ // irregular stretched wisps, fragmented by turbulence; never closed spirals
   float bend=.31f*std::sin(v*3.4f+float(seed)*.23f)+.20f*(qx-.5f);
   float u2=u-bend,filament=std::exp(-std::pow((u2+.08f*std::sin(v*8))/ (.10f+.16f*f),2.f));
   float secondary=.55f*std::exp(-std::pow((u2-.24f+.10f*std::sin(v*5.7f))/ .095f,2.f));
   float taper=smooth((1-std::abs(v))*2.6f)*smooth((1-r)*6);
   a=saturate((filament+secondary)*taper*(.17f+1.15f*f)*smooth((fine-.16f)*2.9f));
   lum=saturate(.25f+.78f*f+.13f*filament);
  } else if(style==4){ // drifting ember/mote, not a sharp cross or star
   float er=std::hypot(u*1.35f,v*.72f),core=std::exp(-er*er*22.f),haze=std::exp(-er*er*5.2f);
   a=saturate(core*.87f+haze*.28f)*smooth((1-r)*7)*(0.65f+.35f*f);
   lum=.64f+.36f*core;
  } else if(style==5){ // low soft burst, fog skin with pockets of negative space
   float e=smooth((.98f-r)*4.0f),n2=smooth((f-.25f)*2.7f);
   a=saturate(e*n2*(.35f+.5f*fine));lum=.25f+.65f*f;
  } else if(style==6){ // fractured ink veil: turbulent longitudinal folds and ragged perforations.
   float bend=.28f*std::sin(v*3.1f+seed*.071f)+.17f*std::sin(v*7.7f+seed*.023f);
   float w=u-bend-.32f*(qx-.5f), wr=.33f+.26f*f+.10f*std::sin(v*5.2f);
   float tail=smooth((1-std::abs(v))*3.8f)*smooth((1-r)*9);
   float membrane=smooth((wr-std::abs(w)+.18f*(f-.5f))*5.2f);
   float tear=smooth((fbm(u*8.2f+1.3f*qx,v*3.6f+1.7f*qy,seed+293)-.26f)*5.5f);
   a=membrane*tail*tear*(.38f+.62f*smooth((fine-.18f)*2.8f));
   lum=.035f+.36f*f;
  } else if(style==7){ // liquid emerald filaments: narrow, open organic curves with a subtle luminous sheath.
   float bend=.30f*std::sin(v*3.65f+seed*.057f)+.12f*std::sin(v*8.7f+seed*.021f)+.14f*(qx-.5f);
   float w=u-bend, envelope=smooth((1-std::abs(v))*3.7f)*smooth((1-r)*8);
   float thickness=.019f+.028f*f+.014f*std::sin(v*6.4f+seed);
   float main=std::exp(-std::pow(w/std::max(.014f,thickness),2.f));
   float halo=std::exp(-std::pow(w/.105f,2.f));
   float fork=std::exp(-std::pow((w-.23f*std::sin(v*4.9f+.8f))/.027f,2.f))*.68f*smooth((v+.7f)*1.3f)*smooth((.68f-v)*3);
   float trace=std::exp(-std::pow((w+.15f+.065f*std::sin(v*10.f))/.018f,2.f))*.45f;
   a=saturate((main+fork+trace+.25f*halo)*envelope*(.66f+.34f*fine));
   lum=.50f+.50f*saturate(main+fork+trace);
  } else if(style==8){ // irregular dark-matter flecks, mottled and open; never ring-shaped.
   float bend=.27f*(qx-.5f)+.12f*std::sin(v*5.0f+seed*.11f);
   float d=std::hypot((u-bend)*1.2f,v*.77f), mask=smooth((.74f-d+.26f*(f-.5f))*7.5f);
   float cloud=fbm(u*18+2.5f*qx,v*15+2.5f*qy,seed+381);
   float pockets=smooth((cloud-.40f)*11.f);
   a=mask*pockets*smooth((1-r)*7)*(0.55f+0.45f*f);
   lum=.05f+.27f*smooth((cloud-.5f)*4.0f);
  } else if(style==9){ // spectral ribbon, translucent membrane with thin wrinkled energy strata.
   float bend=.33f*std::sin(v*3.0f+seed*.023f)+.09f*std::sin(v*9.f+seed*.17f)+.15f*(qx-.5f);
   float w=u-bend, taper=smooth((1-std::abs(v))*3.5f)*smooth((1-r)*7);
   float width=.23f+.2f*f+.06f*std::sin(v*6.2f);
   float folds=smooth((width-std::abs(w))*5.6f);
   float stria=std::pow(saturate(.5f+.5f*std::sin(34.f*w+11.f*f+v*2.9f)),5.f);
   float discontinuity=smooth((fine-.23f)*5.5f);
   a=folds*taper*discontinuity*(.16f+.65f*stria);
   lum=.26f+.74f*stria;
  } else if(style==10){ // Short forked electrical discharges; no ribbons or continuous orbit.
   // Fixed points per sprite, deterministic per seed, with angular kinks and small branches.
   std::array<std::array<float,2>,6> pts;
   for(int k=0;k<6;k++){pts[k]={-.26f+.52f*hash2(k,11,seed),-.76f+.304f*k};}
   auto dseg=[&](auto A,auto B){float dx=B[0]-A[0],dy=B[1]-A[1];float t=saturate(((u-A[0])*dx+(v-A[1])*dy)/(dx*dx+dy*dy+.00001f));return std::hypot(u-A[0]-t*dx,v-A[1]-t*dy);};
   float dist=2,branch=2;
   for(int k=0;k<5;k++)dist=std::min(dist,dseg(pts[k],pts[k+1]));
   for(int k:{1,3}){float side=k==1?1.f:-1.f;
    std::array<float,2> tip={pts[k][0]+side*.25f,pts[k][1]+.17f},tip2={tip[0]-side*.10f,tip[1]+.18f};
    branch=std::min({branch,dseg(pts[k],tip),dseg(tip,tip2)});
   }
   float core=std::max(std::exp(-std::pow(dist/.025f,2.f)),.67f*std::exp(-std::pow(branch/.018f,2.f)));
   float glow=std::exp(-std::pow(std::min(dist,branch)/.10f,2.f));
   a=saturate(core+.27f*glow)*smooth((1-r)*9);
   lum=.43f+.57f*core;
  } else { // Billowing multi-lobed smoke: folded turbulent density with softly eroded edges.
   const float wu=u+.28f*(qx-.5f),wv=v+.28f*(qy-.5f);
   float mass=0;
   for(int k=0;k<5;k++){
    float theta=6.283185f*(float(k)/5.f+hash2(k,39,seed)*.10f);
    float rad=.20f+.23f*hash2(k,41,seed);
    float cx=std::cos(theta)*rad,cy=std::sin(theta)*rad;
    float rr=.39f+.19f*hash2(k,43,seed);
    mass=std::max(mass,smooth((rr-std::hypot(wu-cx,wv-cy)+.18f*(f-.5f))*5.8f));
   }
   float folds=fbm(u*6.6f+2.4f*qx,v*6.6f+2.4f*qy,seed+551);
   float pores=smooth((folds-.21f)*3.9f);
   a=mass*pores*smooth((1-r)*7)*(.60f+.40f*fine);
   lum=.25f+.75f*smooth((f*.75f+folds*.25f-.15f)*1.6f);
  }
  auto i=(y*S+x)*4;t.data[i]=t.data[i+1]=t.data[i+2]=uint8_t(saturate(lum)*255);t.data[i+3]=uint8_t(saturate(a)*255);
 }return t;
}
inline PtxRuleList dictionary(PtxType type,std::vector<B> rules,unsigned nameAt){
 PtxRuleList out;std::sort(rules.begin(),rules.end(),[&](B a,B b){return joaat_lower(a->string_at(nameAt))<joaat_lower(b->string_at(nameAt));});out.rules=rules;
 auto b=block(type,0x40);b->set<uint32_t>(4,1);b->set<uint64_t>(0x18,1);auto hashes=block(PtxType::Raw,rules.size()*4);
 for(unsigned i=0;i<rules.size();i++){auto h=joaat_lower(rules[i]->string_at(nameAt));hashes->set<uint32_t>(i*4,h);out.hashes.push_back(h);}
 link(b,0x20,hashes);counts(b,0x20,rules.size(),rules.size());ptrs(b,0x30,rules);out.dictionary=b;return out;
}
// Input per layer: kind,count,life,delay,radius,height,z,speed,size0,size1,R,G,B,A,R2,G2,B2,A2,shape.
constexpr int stride=32; // + peak, aspect, spin, lift, variance, phase, emit window, target mode, dampening, fade in
inline Bytes create(const std::string& n,const float* rows,int num,float dur){
 if(num<2||num>16||!rows||n.empty()||n.size()>48||n.find_first_not_of("abcdefghijklmnopqrstuvwxyz0123456789_")!=std::string::npos)throw std::runtime_error("Invalid effect name or layer count");
 if(!std::isfinite(dur)||dur<.1f||dur>4)throw std::runtime_error("Duration must be .1–4 s");
 ParticleDictionary d;d.name=n;d.textures.emplace();std::vector<B> particles,emitters,effects;
 for(int phase=1;phase<=2;phase++){std::vector<B> events;
 std::string effectName=n+(phase==1?"_departure":"_arrival");
 auto e=block(PtxType::EffectRule,0x3c0);e->set<uint32_t>(4,1);e->set<uint32_t>(0x30,0x4060e3e8);e->set<uint32_t>(0x34,1);e->set<uint32_t>(0x9c,0x7f800001);name(e,0x20,effectName);link(e,0x28,block(PtxType::Root,0));e->set<int>(0x50,1);for(int i=0;i<2;i++){e->set<float>(0x78+4*i,dur);e->set<float>(0x80+4*i,1);}
 const char* ekeys[]={"ptxEffectRule:m_colourTintMinKFP","ptxEffectRule:m_colourTintMaxKFP","ptxEffectRule:m_zoomScalarKFP","ptxEffectRule:m_dataSphereKFP","ptxEffectRule:m_dataCapsuleKFP"};
 for(int i=0;i<5;i++){float v=i<2?1:i==2?100:0;k(e,0xc0+i*0x90,ekeys[i],{v,v,v,v});}klist(e,0x390,0xc0,5,16);
 for(int i=0;i<num;i++){
  const float* f=rows+i*stride;for(int j=0;j<stride;j++)if(!std::isfinite(f[j]))throw std::runtime_error("Non-finite layer");
  auto cl=[&](int j,float lo,float hi){return std::clamp(f[j],lo,hi);};
  if(int(cl(24,1,2))!=phase)continue;
  int kind=int(cl(0,0,11));float count=cl(1,1,400),life=cl(2,.05,4),delay=cl(3,0,dur-.035f),radius=cl(4,0,4),height=cl(5,0,4),z=cl(6,-2,4),speed=cl(7,0,12),size0=cl(8,.01,4),size1=cl(9,.01,4);
  float peak=cl(19,.01,4),aspect=cl(20,.25,3),spin=cl(21,0,720),lift=cl(22,-6,8),variance=cl(23,0,.65f),window=cl(25,0,.4f),damping=cl(27,0,12),attack=cl(28,0,.5f);int motion=int(cl(26,0,2));float shell=cl(29,0,.98f),angleSpread=cl(30,0,180),peakAt=cl(31,.08f,.7f);
  window=std::min(window,dur-delay);if(window<.02f)window=0;
  V a{cl(10,0,1),cl(11,0,1),cl(12,0,1),cl(13,0,1)},c{cl(14,0,1),cl(15,0,1),cl(16,0,1),cl(17,0,1)};
  std::string pName=n+"_p"+std::to_string(i),emName=n+"_e"+std::to_string(i),tName=n+"_t"+std::to_string(i);d.textures->add(texture(tName,kind,31+i*131));
  auto p=block(PtxType::ParticleRule,0x240);p->set<uint32_t>(4,1);name(p,0x120,pName);p->set<uint32_t>(0x1b0,0x40605c50);p->set<uint32_t>(0x1d8,0x40605b48);p->set<uint32_t>(0x1b4,1);p->set<uint32_t>(0x1dc,1);p->set<uint32_t>(0x200+8,joaat_lower("ptfx_sprite"));name(p,0x1b8,"ptfx_sprite");name(p,0x1c0,"RGBA_lit");p->set<uint8_t>(0x1e8,1);p->set<uint8_t>(0x10d,1);p->set<uint8_t>(0x10e,1);
  auto age=behaviour(0xF5B33BAA,0x30),vel=behaviour(0x6C0719BC,0x30),sz=behaviour(0x38B60240,0x280),co=behaviour(0x164AEA72,0x1F0),sp=behaviour(0x68FA73F5,0x70),rot=behaviour(0x1EE64552,0x280),acc=behaviour(0xD63D9F1B,0x170),damp=behaviour(0x052B1293,0x170);
  for(unsigned j=0;j<2;j++){float mult=j?(1+variance):(1-variance);auto v=[&](float x)->V{return {x*mult*aspect,x*mult,x*mult,0};};kfp(sz,0x30+j*0x90,j?"ptxu_Size:m_whdMaxKFP":"ptxu_Size:m_whdMinKFP",{{0,v(size0)},{peakAt,v(peak)},{std::max(.75f,peakAt+.05f),v(std::lerp(peak,size1,.65f))},{1,v(size1)}});}
  // Sprite angle and angular velocity vary by particle; upward acceleration rolls the fog.
  k(rot,0x30,"ptxu_Rotation:m_initialAngleMinKFP",{-angleSpread,0,0,0});k(rot,0xc0,"ptxu_Rotation:m_initialAngleMaxKFP",{angleSpread,0,0,0});
  kfp(rot,0x150,"ptxu_Rotation:m_angleMinKFP",{{0,{-spin,0,0,0}},{1,{-spin*.24f,0,0,0}}});kfp(rot,0x1e0,"ptxu_Rotation:m_angleMaxKFP",{{0,{spin,0,0,0}},{1,{spin*.24f,0,0,0}}});klist(rot,0x10,0x30,4,16);rot->set<uint8_t>(0x278,1);
  k(acc,0x30,"ptxu_Acceleration:m_xyzMinKFP",{-.22f,-.22f,lift*.75f,0});k(acc,0xc0,"ptxu_Acceleration:m_xyzMaxKFP",{.22f,.22f,lift*1.25f,0});klist(acc,0x10,0x30,2,16);
  k(damp,0x30,"ptxu_Dampening:m_xyzMinKFP",{damping,damping,damping*.6f,0});k(damp,0xc0,"ptxu_Dampening:m_xyzMaxKFP",{damping,damping,damping*.6f,0});klist(damp,0x10,0x30,2,16);
  k(sz,0x150,"ptxu_Size:m_tblrScalarKFP",{1,1,1,1});k(sz,0x1e0,"ptxu_Size:m_tblrVelScalarKFP",{0,0,0,0});klist(sz,0x10,0x30,4,16);
  for(unsigned j=0;j<2;j++){auto key=j?"ptxu_Colour:m_rgbaMaxKFP":"ptxu_Colour:m_rgbaMinKFP";if(attack>.001f)kfp(co,0x30+j*0x90,key,{{0,{a[0],a[1],a[2],0}},{attack,a},{.65f,c},{1,{c[0],c[1],c[2],0}}});else kfp(co,0x30+j*0x90,key,{{0,a},{.65f,c},{1,{c[0],c[1],c[2],0}}});}
  k(co,0x150,"ptxu_Colour:m_emissiveIntensityKFP",{0,0,0,0});klist(co,0x10,0x30,3,16);sp->set<float>(0x38,1);sp->set<float>(0x44,.5f);sp->set<float>(0x48,.5f);sp->set<float>(0x4c,0);sp->set<float>(0x50,100);
  ptrs(p,0x128,{age,acc,vel,rot,sz,damp,co,sp});ptrs(p,0x138,{age,acc,vel,rot,sz,damp,co});ptrs(p,0x148,{age,acc,vel,rot,sz,damp,co});ptrs(p,0x168,{sp});
  auto v=block(PtxType::ShaderVar,0x40);v->set<uint32_t>(4,1);v->set<uint32_t>(0x10,joaat_lower("DiffuseTex2"));v->set<uint8_t>(0x14,6);v->textures.push_back({0x28,tName});name(v,0x30,tName);v->set<uint32_t>(0x38,joaat_lower(tName));ptrs(p,0x1f0,{v});particles.push_back(p);
  auto em=block(PtxType::EmitterRule,0x630);em->set<uint32_t>(4,1);name(em,0x20,emName);link(em,0x38,domain(false,radius,height,z,unsigned(cl(18,0,2)),true,shell));if(motion==1)link(em,0x48,domain(true,.12f,.18f,1.0f,1,false));else if(motion==2)link(em,0x48,domain(true,2.1f,1.55f,.08f,1));else link(em,0x48,domain(true,.74f,.85f,.25f,1));em->set<uint8_t>(0x628,window==0);
  const char* keys[]={"ptxEmitterRule:m_spawnRateOverTimeKFP","ptxEmitterRule:m_spawnRateOverDistKFP","ptxEmitterRule:m_particleLifeKFP","ptxEmitterRule:m_playbackRateScalarKFP","ptxEmitterRule:m_speedScalarKFP","ptxEmitterRule:m_sizeScalarKFP","ptxEmitterRule:m_accnScalarKFP","ptxEmitterRule:m_dampeningScalarKFP","ptxEmitterRule:m_matrixWeightScalarKFP","ptxEmitterRule:m_inheritVelocityKFP"};
  float rate=window>0?count/window:count;V values[]={{rate,rate,0,0},{0,0,0,0},{life*(1-variance*.28f),life*(1+variance*.28f),0,0},{1,1,1,1},{speed*(1-variance*.5f),speed*(1+variance*.5f),0,0},{100,100,100,100},{100,100,100,100},{100,100,100,100},{100,100,100,100},{0,0,0,0}};
  for(int j=0;j<10;j++)k(em,0x78+j*0x90,keys[j],values[j]);klist(em,0x618,0x78,10,10);emitters.push_back(em);
  auto ev=block(PtxType::EventEmitter,0x70);ev->set<uint32_t>(4,1);ev->set<uint32_t>(8,events.size());ev->set<float>(0x10,delay/dur);ev->set<float>(0x14,window>0?(delay+window)/dur:1);name(ev,0x30,emName);name(ev,0x38,pName);link(ev,0x40,em);link(ev,0x48,p);for(int j=0;j<4;j++)ev->set<float>(0x50+j*4,1);ev->set<uint32_t>(0x60,0xffffffff);ev->set<uint32_t>(0x64,0xffffffff);events.push_back(ev);
 }
 if(events.empty()||events.size()>8)throw std::runtime_error("Each phase needs 1–8 active layers");ptrs(e,0x38,events,32);effects.push_back(e);}
 d.effect_rules=dictionary(PtxType::EffectRuleDictionary,effects,0x20);d.particle_rules=dictionary(PtxType::RuleDictionary,particles,0x120);d.emitter_rules=dictionary(PtxType::EmitterRuleDictionary,emitters,0x20);
 Bytes out=write_ypt(d,Game::Legacy);auto graph=d.blocks();for(auto& b:graph)b->links.clear();return out;
}
}

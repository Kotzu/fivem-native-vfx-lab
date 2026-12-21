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
inline B domain(bool target,float radius,float height,float z,unsigned shape){
 auto b=block(PtxType::Domain,0x280);b->set<uint32_t>(4,1);b->set<uint32_t>(8,target?1:0);b->set<uint8_t>(12,shape);b->set<uint8_t>(0x11,target);
 const char* keys[][4]={{"ptxCreationDomain:m_positionKFP","ptxCreationDomain:m_rotationKFP","ptxCreationDomain:m_sizeOuterKFP","ptxCreationDomain:m_sizeInnerKFP"},{"ptxTargetDomain:m_positionKFP","ptxTargetDomain:m_rotationKFP","ptxTargetDomain:m_sizeOuterKFP","ptxTargetDomain:m_sizeInnerKFP"}};
 k(b,0x18,keys[target][0],{0,0,z,0});k(b,0xa8,keys[target][1],shape==2?V{90,0,0,0}:V{0,0,0,0});k(b,0x138,keys[target][2],shape==2?V{radius,height,radius,0}:V{radius,radius,height,0});k(b,0x1c8,keys[target][3],{0,0,0,0});
 klist(b,0x260,0x18,4,16);return b;
}
inline Texture texture(const std::string& n,int style){
 Texture t;t.name=n;t.width=t.height=64;t.format=TextureFormat::A8B8G8R8;t.unk32=0x80;t.usage_data=0x88000000|16384;t.set_usage(TextureUsage::Diffuse);t.data.resize(64*64*4);
 for(int y=0;y<64;y++)for(int x=0;x<64;x++){
  float u=(x+.5f)/32-1,v=(y+.5f)/32-1,r=std::hypot(u,v),a=0;
  if(style==0){float angle=std::atan2(v,u);float edge=.76f+.10f*std::sin(angle*5+1)+.07f*std::cos(angle*9);a=std::pow(std::clamp(1-r/edge,0.f,1.f),.85f)*(.73f+.27f*std::sin(u*18+v*13));}
  else if(style==1){float ang=std::atan2(v,u);float edge=.70f+.15f*std::sin(ang*3+0.6f)+.10f*std::cos(ang*5+1.4f)+.055f*std::sin(ang*9);a=std::clamp((edge-r)*26,0.f,1.f);}
  else {a=std::pow(std::max(0.f,1-r),2.6f);}
  auto i=(y*64+x)*4;t.data[i]=t.data[i+1]=t.data[i+2]=255;t.data[i+3]=uint8_t(std::clamp(a,0.f,1.f)*255);
 }return t;
}
inline PtxRuleList dictionary(PtxType type,std::vector<B> rules,unsigned nameAt){
 PtxRuleList out;std::sort(rules.begin(),rules.end(),[&](B a,B b){return joaat_lower(a->string_at(nameAt))<joaat_lower(b->string_at(nameAt));});out.rules=rules;
 auto b=block(type,0x40);b->set<uint32_t>(4,1);b->set<uint64_t>(0x18,1);auto hashes=block(PtxType::Raw,rules.size()*4);
 for(unsigned i=0;i<rules.size();i++){auto h=joaat_lower(rules[i]->string_at(nameAt));hashes->set<uint32_t>(i*4,h);out.hashes.push_back(h);}
 link(b,0x20,hashes);counts(b,0x20,rules.size(),rules.size());ptrs(b,0x30,rules);out.dictionary=b;return out;
}
// Input per layer: kind,count,life,delay,radius,height,z,speed,size0,size1,R,G,B,A,R2,G2,B2,A2,shape.
constexpr int stride=19;
inline Bytes create(const std::string& n,const float* rows,int num,float dur){
 if(num<1||num>8||!rows||n.empty()||n.size()>48||n.find_first_not_of("abcdefghijklmnopqrstuvwxyz0123456789_")!=std::string::npos)throw std::runtime_error("Invalid effect name or layer count");
 if(!std::isfinite(dur)||dur<.1f||dur>4)throw std::runtime_error("Duration must be .1–4 s");
 ParticleDictionary d;d.name=n;d.textures.emplace();std::vector<B> particles,emitters,events;
 auto e=block(PtxType::EffectRule,0x3c0);e->set<uint32_t>(4,1);e->set<uint32_t>(0x30,0x4060e3e8);e->set<uint32_t>(0x34,1);e->set<uint32_t>(0x9c,0x7f800001);name(e,0x20,n);link(e,0x28,block(PtxType::Root,0));e->set<int>(0x50,1);for(int i=0;i<2;i++){e->set<float>(0x78+4*i,dur);e->set<float>(0x80+4*i,1);}
 const char* ekeys[]={"ptxEffectRule:m_colourTintMinKFP","ptxEffectRule:m_colourTintMaxKFP","ptxEffectRule:m_zoomScalarKFP","ptxEffectRule:m_dataSphereKFP","ptxEffectRule:m_dataCapsuleKFP"};
 for(int i=0;i<5;i++){float v=i<2?1:i==2?100:0;k(e,0xc0+i*0x90,ekeys[i],{v,v,v,v});}klist(e,0x390,0xc0,5,16);
 for(int i=0;i<num;i++){
  const float* f=rows+i*stride;for(int j=0;j<stride;j++)if(!std::isfinite(f[j]))throw std::runtime_error("Non-finite layer");
  auto cl=[&](int j,float lo,float hi){return std::clamp(f[j],lo,hi);};
  int kind=int(cl(0,0,2));float count=cl(1,1,400),life=cl(2,.05,4),delay=cl(3,0,dur-.035f),radius=cl(4,0,4),height=cl(5,0,4),z=cl(6,-2,4),speed=cl(7,0,12),size0=cl(8,.01,4),size1=cl(9,.01,4);
  V a{cl(10,0,1),cl(11,0,1),cl(12,0,1),cl(13,0,1)},c{cl(14,0,1),cl(15,0,1),cl(16,0,1),cl(17,0,1)};
  std::string pName=n+"_p"+std::to_string(i),emName=n+"_e"+std::to_string(i),tName=n+"_t"+std::to_string(i);d.textures->add(texture(tName,kind));
  auto p=block(PtxType::ParticleRule,0x240);p->set<uint32_t>(4,1);name(p,0x120,pName);p->set<uint32_t>(0x1b0,0x40605c50);p->set<uint32_t>(0x1d8,0x40605b48);p->set<uint32_t>(0x1b4,1);p->set<uint32_t>(0x1dc,1);p->set<uint32_t>(0x200+8,joaat_lower("ptfx_sprite"));name(p,0x1b8,"ptfx_sprite");name(p,0x1c0,"RGBA_lit");p->set<uint8_t>(0x1e8,1);p->set<uint8_t>(0x10d,1);p->set<uint8_t>(0x10e,1);
  auto age=behaviour(0xF5B33BAA,0x30),vel=behaviour(0x6C0719BC,0x30),sz=behaviour(0x38B60240,0x280),co=behaviour(0x164AEA72,0x1F0),sp=behaviour(0x68FA73F5,0x70);
  for(unsigned j=0;j<2;j++)kfp(sz,0x30+j*0x90,j?"ptxu_Size:m_whdMaxKFP":"ptxu_Size:m_whdMinKFP",{{0,{size0,size0,size0,0}},{1,{size1,size1,size1,0}}});
  k(sz,0x150,"ptxu_Size:m_tblrScalarKFP",{1,1,1,1});k(sz,0x1e0,"ptxu_Size:m_tblrVelScalarKFP",{0,0,0,0});klist(sz,0x10,0x30,4,16);
  for(unsigned j=0;j<2;j++)kfp(co,0x30+j*0x90,j?"ptxu_Colour:m_rgbaMaxKFP":"ptxu_Colour:m_rgbaMinKFP",{{0,a},{.65f,c},{1,{c[0],c[1],c[2],0}}});
  k(co,0x150,"ptxu_Colour:m_emissiveIntensityKFP",{0,0,0,0});klist(co,0x10,0x30,3,16);sp->set<float>(0x38,1);sp->set<float>(0x4c,0);sp->set<float>(0x50,100);
  ptrs(p,0x128,{age,vel,sz,co,sp});ptrs(p,0x138,{age,vel,sz,co});ptrs(p,0x148,{age,vel,sz,co});ptrs(p,0x168,{sp});
  auto v=block(PtxType::ShaderVar,0x40);v->set<uint32_t>(4,1);v->set<uint32_t>(0x10,joaat_lower("DiffuseTex2"));v->set<uint8_t>(0x14,6);v->textures.push_back({0x28,tName});name(v,0x30,tName);v->set<uint32_t>(0x38,joaat_lower(tName));ptrs(p,0x1f0,{v});particles.push_back(p);
  auto em=block(PtxType::EmitterRule,0x630);em->set<uint32_t>(4,1);name(em,0x20,emName);link(em,0x38,domain(false,radius,height,z,unsigned(cl(18,0,2))));link(em,0x48,domain(true,1,1,.25f,1));em->set<uint8_t>(0x628,1);
  const char* keys[]={"ptxEmitterRule:m_spawnRateOverTimeKFP","ptxEmitterRule:m_spawnRateOverDistKFP","ptxEmitterRule:m_particleLifeKFP","ptxEmitterRule:m_playbackRateScalarKFP","ptxEmitterRule:m_speedScalarKFP","ptxEmitterRule:m_sizeScalarKFP","ptxEmitterRule:m_accnScalarKFP","ptxEmitterRule:m_dampeningScalarKFP","ptxEmitterRule:m_matrixWeightScalarKFP","ptxEmitterRule:m_inheritVelocityKFP"};
  V values[]={{count,count,0,0},{0,0,0,0},{life,life,0,0},{1,1,1,1},{speed,speed,0,0},{100,100,100,100},{100,100,100,100},{100,100,100,100},{100,100,100,100},{0,0,0,0}};
  for(int j=0;j<10;j++)k(em,0x78+j*0x90,keys[j],values[j]);klist(em,0x618,0x78,10,10);emitters.push_back(em);
  auto ev=block(PtxType::EventEmitter,0x70);ev->set<uint32_t>(4,1);ev->set<uint32_t>(8,i);ev->set<float>(0x10,delay/dur);ev->set<float>(0x14,1);name(ev,0x30,emName);name(ev,0x38,pName);link(ev,0x40,em);link(ev,0x48,p);for(int j=0;j<4;j++)ev->set<float>(0x50+j*4,1);ev->set<uint32_t>(0x60,0xffffffff);ev->set<uint32_t>(0x64,0xffffffff);events.push_back(ev);
 }
 ptrs(e,0x38,events,32);d.effect_rules=dictionary(PtxType::EffectRuleDictionary,{e},0x20);d.particle_rules=dictionary(PtxType::RuleDictionary,particles,0x120);d.emitter_rules=dictionary(PtxType::EmitterRuleDictionary,emitters,0x20);
 Bytes out=write_ypt(d,Game::Legacy);auto graph=d.blocks();for(auto& b:graph)b->links.clear();return out;
}
}

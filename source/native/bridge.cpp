#include "ragekit/render/particles.h"
#include "ragekit/image.h"
#include "ragekit/gltf.h"
#include "ragekit/map.h"
#include "ragekit/hash.h"
#include "creator.h"
#include <algorithm>
#include <cmath>
#include <memory>
#include <sstream>
#include <iomanip>
#include <string>
#include <vector>
#include <iostream>

using namespace rk;
using namespace rk::render;
static std::unique_ptr<EffectLibrary> lib;
static std::unique_ptr<EffectInstance> instance;
static std::shared_ptr<const EffectRule> selected;
static std::string result, error;
static Bytes image, model_export, created_ypt;
static std::vector<TextureDictionary> model_textures;
static std::vector<std::string> texnames;
static float current=0, scale=1;
static bool is_demo=true;

static std::string q(const std::string& s) {
  std::ostringstream o; o<<'"';
  for(unsigned char c:s){if(c=='"'||c=='\\') o<<'\\'<<c; else if(c<32)o<<"\\u"<<std::hex<<std::setw(4)<<std::setfill('0')<<int(c)<<std::dec;else o<<c;}
  o<<'"';return o.str();
}
static Keyframe k(Vec4 v){Keyframe f;f.fallback=v;return f;}
static Keyframe curve(std::initializer_list<float> t,std::initializer_list<Vec4> v){Keyframe f;f.times=t;f.values=v;return f;}
static std::shared_ptr<const EffectRule> demo() {
  auto e=std::make_shared<EmitterRule>(); e->name="original_blink_demo";
  e->one_shot=true;e->spawn_rate=k({140,140,0,0});e->life=k({.48,.9,0,0});e->playback_rate=k({1,1,1,1});
  e->size_scale=k({100,100,100,100});e->speed=k({1.8,2.4,0,0});
  e->acceleration_scale=k({100,100,100,100});
  Domain cr;cr.shape=DomainShape::Sphere;cr.size_outer=k({.44,.44,1.30,0});cr.position=k({0,0,.95,0});e->creation=cr;
  Domain target;target.shape=DomainShape::Sphere;target.point_relative=true;target.size_outer=k({1.2,1.2,1.4,0});target.position=k({0,0,.5,0});e->target=target;
  auto p=std::make_shared<ParticleRule>();p->name="original_void_demo_sprite";p->shader="ptfx_sprite";p->technique="demo";p->velocity=true;
  ParticleRule::Size sz;sz.min=curve({0,.5,1},{{.045,.045,.045,0},{.22,.22,.22,0},{.035,.035,.035,0}});sz.max=sz.min;sz.tblr=k({1,1,1,1});p->size=sz;
  ParticleRule::Colour c;c.min=curve({0,.24,.68,1},{{.035,.55,.13,.8},{.02,.16,.03,.87},{.009,.025,.013,.62},{0,0,0,0}});c.max=c.min;c.emissive=k({.35,0,0,0});p->colour=c;
  auto r=std::make_shared<EffectRule>();r->name="Original void demo";r->duration_min=r->duration_max=.65;r->zoom=k({1,1,1,1});r->tint_min=k({1,1,1,1});
  EventEmitter ev;ev.emitter=e;ev.particle=p;ev.zoom_min=ev.zoom_max=100;r->events.push_back(ev);return r;
}
static void reset_instance(){
  instance=std::make_unique<EffectInstance>(selected,*lib,42);instance->set_scale(scale,1);instance->set_ground(0);current=0;
}
extern "C" {
const char* rk_error(){return error.c_str();}
int rk_demo(){
 try{instance.reset();selected.reset();lib=std::make_unique<EffectLibrary>();selected=demo();is_demo=true;scale=1;reset_instance();error.clear();return 1;}catch(const std::exception& e){error=e.what();return 0;}
}
int rk_load(const unsigned char* ptr,int count){
 try{
  if(!ptr||count<16||count>100*1024*1024)throw std::runtime_error("Invalid YPT size");
  auto next=std::make_unique<EffectLibrary>();next->add(std::make_shared<ParticleDictionary>(read_ypt(std::span<const uint8_t>(ptr,count))));
  auto names=next->effect_names();if(names.empty())throw std::runtime_error("No effect rules found");
  auto rule=next->effect(names.front());instance.reset();selected=rule;lib=std::move(next);is_demo=false;scale=1;reset_instance();error.clear();return 1;
 }catch(const std::exception& e){error=e.what();return 0;}catch(...){error="Unknown YPT parsing failure";return 0;}
}
int rk_create(const char* name,const float* rows,int count,float duration){
 try{auto data=creator::create(name?name:"",rows,count,duration);
 if(!rk_load(data.data(),static_cast<int>(data.size())))return 0;
 created_ypt=std::move(data);return static_cast<int>(created_ypt.size());
 }catch(const std::exception& e){error=e.what();return 0;}catch(...){error="Native authoring failed";return 0;}
}
const unsigned char* rk_created_data(){return created_ypt.data();}
const char* rk_names(){
 std::ostringstream o;o<<"[";if(is_demo)o<<q("Original void demo");else{bool first=true;for(const auto& n:lib->effect_names()){if(!first)o<<",";first=false;o<<q(n);}}o<<"]";result=o.str();return result.c_str();
}
int rk_select(const char* name){
 try{auto rule=is_demo?demo():lib->effect(name?name:"");if(!rule)throw std::runtime_error("Effect not found");selected=rule;reset_instance();error.clear();return 1;}catch(const std::exception& e){error=e.what();return 0;}
}
int rk_seek(float seconds,float zoom){
 try{
  if(!instance)return 0;seconds=std::clamp(seconds,0.f,8.f);zoom=std::clamp(zoom,.05f,4.f);
  if(seconds<current||std::abs(zoom-scale)>.0001f){scale=zoom;reset_instance();}
  while(current+0.00001f<seconds){float dt=std::min(seconds-current,1.f/60.f);instance->update(dt);current+=dt;}return 1;
 }catch(const std::exception& e){error=e.what();return 0;}
}
const char* rk_frame(){
 std::ostringstream o;o<<std::setprecision(6)<<"[";bool first=true;int count=0;if(instance)for(const auto* b:instance->all_batches()){
  if(b->rule->draw_type!=0)continue;
  for(const auto& p:b->particles){if(++count>2500)break;if(!first)o<<",";first=false;
    // [x,y,z, width,height, angle, rgba, frame, cols, rows, flipU, flipV, texture, blend]
    o<<"["<<p.position.x<<","<<p.position.y<<","<<p.position.z<<","<<p.size.x<<","<<p.size.y<<","<<p.angle<<","<<p.colour.x<<","<<p.colour.y<<","<<p.colour.z<<","<<p.colour.w<<","<<p.frame<<","<<b->grid.columns<<","<<b->grid.rows<<","<<(p.flip_u?1:0)<<","<<(p.flip_v?1:0)<<","<<q(b->rule->texture)<<","<<b->rule->blend_set<<"]";
  }if(count>2500)break;
 }o<<"]";result=o.str();return result.c_str();
}
int rk_texture(const char* name){
 try{image.clear();auto* t=lib->texture(name?name:"");if(!t)return 0;auto decoded=decode_texture(*t);if(decoded.width>4096||decoded.height>4096)return 0;image=write_png(decoded);return static_cast<int>(image.size());}catch(...){image.clear();return 0;}
}
const unsigned char* rk_image(){return image.data();}
void rk_model_clear_textures(){model_textures.clear();}
int rk_model_add_texture(const unsigned char* ptr,int count){
 try{if(!ptr||count<16||count>100*1024*1024)throw std::runtime_error("Invalid YTD size");
 model_textures.push_back(read_ytd(std::span<const uint8_t>(ptr,count)));error.clear();return 1;
 }catch(const std::exception& e){error=e.what();return 0;}catch(...){error="YTD parsing failed";return 0;}
}
int rk_model_convert(const unsigned char* ptr,int count,int type,int index){
 try{model_export.clear();if(!ptr||count<16||count>100*1024*1024)throw std::runtime_error("Invalid model size");
 auto data=std::span<const uint8_t>(ptr,count);GltfOptions opt;
 opt.find_texture=[](std::string_view n)->const Texture*{for(const auto& d:model_textures)if(const auto* t=d.find(n))return t;return nullptr;};
 if(type==0)model_export=write_glb(read_ydr(data),opt);
 else if(type==1){auto dd=read_ydd(data);if(index<0||size_t(index)>=dd.drawables.size())throw std::runtime_error("YDD drawable index exceeds dictionary size: "+std::to_string(dd.drawables.size()));model_export=write_glb(dd.drawables[size_t(index)],opt);}
 else if(type==2)model_export=write_glb(read_yft(data),opt);
 else throw std::runtime_error("Unsupported drawable type");
 if(model_export.size()>200*1024*1024)throw std::runtime_error("GLB output > 200 MB");
 error.clear();return int(model_export.size());
 }catch(const std::exception& e){model_export.clear();error=e.what();return 0;}catch(...){model_export.clear();error="Model conversion failed";return 0;}
}
const unsigned char* rk_model_data(){return model_export.data();}
const char* rk_map_read(const unsigned char* ptr,int count,int types){
 try{if(!ptr||count<16||count>100*1024*1024)throw std::runtime_error("Invalid map size");
 auto data=std::span<const uint8_t>(ptr,count);std::ostringstream o;o<<std::setprecision(10)<<"[";bool first=true;
 if(types){for(const auto& a:read_ytyp(data).archetypes){if(!first)o<<",";first=false;o<<"["<<a.name<<","<<a.asset_name<<","<<a.drawable_dictionary<<","<<a.asset_type<<"]";}}
 else{for(const auto& e:read_ymap(data).entities){if(!first)o<<",";first=false;o<<"["<<e.archetype_name<<","<<e.position.x<<","<<e.position.y<<","<<e.position.z<<","<<e.rotation.x<<","<<e.rotation.y<<","<<e.rotation.z<<","<<e.rotation.w<<","<<e.scale_xy<<","<<e.scale_z<<","<<e.lod_level<<","<<(e.is_mlo_instance?1:0)<<"]";}}
 o<<"]";result=o.str();error.clear();return result.c_str();
 }catch(const std::exception& e){error=e.what();return nullptr;}catch(...){error="Map parsing failed";return nullptr;}
}
uint32_t rk_model_hash(const char* n){return hash_or_name(n?n:"");}
}
#ifndef __EMSCRIPTEN__
int main(){
 if(!rk_demo()||!rk_seek(.15f,1)){std::cerr<<rk_error()<<"\n";return 1;}
 std::string frame=rk_frame();std::cout<<frame.substr(0,200)<<"\n";
 if(frame.size()<10)return 2;
 if(!rk_seek(.05f,1)||std::string(rk_frame()).size()<10)return 3;
 // Negative and malformed input must be handled.
 unsigned char bad[16]={};if(rk_load(bad,16))return 4;
 std::cout<<"RageKit demo / seek / invalid YPT: OK\n";return 0;
}
#endif

const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),web=path.join(root,'web'),p=require(path.join(web,'void-preset.js')),make=require(path.join(web,'native-export.js'));
const files=make(p,1),dest=process.argv[2];if(!dest)throw Error('output folder required');
fs.mkdirSync(path.join(dest,'stream'),{recursive:true});fs.writeFileSync(path.join(dest,'fxmanifest.lua'),files.manifest);fs.writeFileSync(path.join(dest,'client.lua'),files.lua);fs.writeFileSync(path.join(dest,'README.txt'),files.readme);fs.writeFileSync(path.join(dest,'project.json'),JSON.stringify(p,null,2));fs.copyFileSync(path.join(web,p.name+'.ypt'),path.join(dest,'stream',p.name+'.ypt'));

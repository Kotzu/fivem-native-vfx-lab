import fs from 'node:fs/promises';
const commit='cda393ef2224dd36b1f2959c7e1c13acc90a697e';
for(const sex of ['male','female']){
 const response=await fetch(`https://raw.githubusercontent.com/gtax-dev/gtav-tattoo-editor/${commit}/public/peds/freemode_${sex}.glb`,{signal:AbortSignal.timeout(45000)});
 if(!response.ok)throw Error(`Freemode ${sex}: HTTP ${response.status}`);
 const data=Buffer.from(await response.arrayBuffer());
 if(data.length>50*1024*1024||data.toString('ascii',0,4)!=='glTF')throw Error(`Invalid Freemode ${sex} GLB`);
 await fs.writeFile(new URL(`${sex}.glb`,import.meta.url),data);
 console.log(`Saved ${sex}.glb (${data.length} bytes)`);
}

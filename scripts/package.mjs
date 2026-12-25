import { cpSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
const out=resolve(process.argv[2]||'build/Night-Run');
mkdirSync(out,{recursive:true});
if(readdirSync(out).length)throw Error('Choose an empty release folder.');
for(const part of ['index.html','assets','audio'])cpSync('dist/'+part,join(out,part),{recursive:true});
for(const script of ['Play.cmd','launch.mjs'])cpSync('scripts/'+script,join(out,script));
const text=readFileSync('README.md','utf8');
writeFileSync(join(out,'PLAY.txt'),'ANTCARTS  //  POCKET EDITION\n\n'+
'Windows   Open Play.cmd in the extracted folder.\n'+
'Other systems   Run node launch.mjs in this folder.\n'+
'Use Node 22.18+ and a WebGL 2 browser. Keep the terminal open.\n'+
'If the browser does not open, follow the local address printed in the terminal.\n'+
'Close the terminal to stop the local game server.\n\n'+text.slice(text.indexOf('| Input'),text.indexOf('## Source guide')));
const names=['three/LICENSE','cannon-es/LICENSE','meshoptimizer/LICENSE.md'];
writeFileSync(join(out,'CREDITS.txt'),[
'AntCarts by goldbar123467  /  Pocket edition',
'Original game repository   https://github.com/goldbar123467/AntCart',
'Original meshes and textures built with Blender and Three.js. Logo generated with OpenAI ImageGen.',
'Original soundtrack and new audio generated with Sound. Existing CC0 pickup cues are credited in audio/README.md.',
'Basis Universal transcoder, Apache License 2.0. See assets/basis/README.md and LICENSE.txt.',
'Barlow and Barlow Condensed via Fontsource. See assets/*-OFL.txt.',
...names.map(file=>file.split('/')[0]+'\n'+readFileSync('node_modules/'+file,'utf8'))
].join('\n\n'));
console.log(out);

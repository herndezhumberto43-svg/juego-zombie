import { encodeToKTX2 } from 'ktx2-encoder'; import fs from 'fs'; import path from 'path';
const B='/tmp/claude-0/s/506338123662/scratchpad/gfx/rl/bk/';
const enc=async(f,S,o)=>{ const d=new Uint8Array(fs.readFileSync(B+f)); const t=Date.now(); const r=await encodeToKTX2(d,{ imageDecoder:async()=>({data:d,width:S,height:S}), generateMipmap:true, ...o}); console.log(f,JSON.stringify(o),(r.length/1024).toFixed(0)+' KB',Date.now()-t,'ms'); return r; };
await Promise.all([0]); const which=process.argv[2];
if(which==='c'){ await enc('v01.c.2048',2048,{isUASTC:false,qualityLevel:128,compressionLevel:1,isPerceptual:true}); }
if(which==='c2'){ await enc('v01.c.2048',2048,{isUASTC:false,qualityLevel:200,compressionLevel:2,isPerceptual:true}); }
if(which==='n'){ await enc('v01.n.1024',1024,{isUASTC:false,qualityLevel:200,compressionLevel:2,isPerceptual:false,isNormalMap:true}); await enc('v01.n.1024',1024,{isUASTC:true,needSupercompression:true,enableRDO:true,rdoQualityLevel:2,isPerceptual:false,isNormalMap:true}); await enc('v01.o.1024',1024,{isUASTC:false,qualityLevel:128,compressionLevel:2,isPerceptual:false}); }

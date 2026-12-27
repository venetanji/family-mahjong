const fs=require('node:fs'),{execFileSync}=require('node:child_process');
execFileSync('rustc',['--edition=2021','--target','wasm32-unknown-unknown','--crate-type','cdylib','-C','panic=abort','-C','opt-level=s','-C','strip=symbols','src/lib.rs','-o','lion.wasm'],{stdio:'inherit'});
fs.writeFileSync('docs/engine.js','const wasmCode="'+fs.readFileSync('lion.wasm').toString('base64')+'";');

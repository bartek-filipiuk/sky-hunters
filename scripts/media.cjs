'use strict';
// Extra tools only. Runtime and basic tests use Node's built-ins.
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const venv=path.join(root,'.venv',process.platform==='win32'?'Scripts/python.exe':'bin/python');
const python=process.env.SKY_PYTHON || (fs.existsSync(venv)?venv:(process.platform==='win32'?'python':'python3'));
const node=process.execPath;
const current=process.argv[2];
const env={...process.env,PYTHONUTF8:'1',PYTHONDONTWRITEBYTECODE:'1',PYTHONOPTIMIZE:'0'};
function run(cwd,exe,...args){
  const child=spawnSync(exe,args,{cwd,env,stdio:'inherit'});
  if(child.error)throw child.error;
  if(child.status!==0)throw new Error('Błąd podczas wykonywania '+args.join(' '));
}
function compare(src,base,dir){
  let count=0,changed=0;
  for (const e of fs.readdirSync(path.join(src,dir),{withFileTypes:true})){
    const name=path.join(dir,e.name);
    if(e.isDirectory()){
      const sub=compare(src,base,name);count+=sub.count;changed+=sub.changed;
    }else if(e.isFile()&&name!==path.join('dist','model.js')){
      count++;
      if(!fs.existsSync(path.join(base,name)) ||
         !fs.readFileSync(path.join(src,name)).equals(fs.readFileSync(path.join(base,name)))){
        changed++;console.log('Nowy lub zmieniony plik:',name);
      }
    }
  }
  return {count,changed};
}
function rebuild(){
  const work=path.join(root,'.work');
  const temp=path.join(work,'tmp');
  const dst=path.join(temp,'sky-terrain','cache');
  const tiles=path.join(root,'sources','terrain');
  fs.mkdirSync(dst,{recursive:true});
  const names=fs.readdirSync(tiles).filter(f=>/^\d+-\d+-\d+\.png$/.test(f));
  for (const name of names)fs.copyFileSync(path.join(tiles,name),path.join(dst,name));
  const out=fs.mkdtempSync(path.join(work,'build-'));
  console.log('Kopie danych wysokościowych:',names.length,'\nKatalog wynikowy:',out);
  for (const k of ['TMPDIR','TMP','TEMP'])env[k]=temp;
  fs.mkdirSync(path.join(out,'dist'),{recursive:true});
  fs.copyFileSync(path.join(root,'dist','model.js'),path.join(out,'dist','model.js'));
  for(const name of ['relief.cjs','vistas.cjs','terrain/sites.json']){
    const file=path.join(out,'scripts',name);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.copyFileSync(path.join(root,'scripts',name),file);
  }
  const pyscript=name=>path.join(root,'scripts','terrain',name+'.py');
  const profile=path.join(out,'dist','assets','terrain');
  run(out,python,pyscript('terrain'),profile);
  run(out,python,pyscript('validate'),profile);
  run(out,node,'scripts/relief.cjs');
  run(out,python,pyscript('polar'),profile);
  run(out,node,'scripts/vistas.cjs');
  const {count,changed}=compare(out,root,'dist');
  console.log('Porównano '+count+' plików. Różnice: '+changed+'.');
  console.log('Gotowe. Gra w głównym dist/ pozostaje bez zmian. Wynik:',out);
}
try {
  if(current==='verify'){
    run(root,python,'scripts/terrain/validate.py');
    run(root,node,'scripts/test-vistas.cjs');
    run(root,python,'scripts/test-discover.py');
  }else if(current==='rebuild'){
    rebuild();
  }else throw new Error('Wybierz npm run test:full albo npm run terrain.');
}catch(error){
  console.error(error.message);
  console.error('Sprawdź zależności narzędzi opisane w README.md.');
  process.exitCode=1;
}


from pathlib import Path
import os,re,subprocess,json,xml.etree.ElementTree as ET
os.chdir(Path(__file__).resolve().parent)
root=Path('../../..')
version=subprocess.run(['mmdc','--version'],capture_output=True,text=True,check=True).stdout.strip()
blocks=[]
for p in [root/'README.md',root/'HANDOFF.md',*sorted((root/'docs').rglob('*.md'))]:
 for ordinal,body in enumerate(re.findall(rb'^```mermaid[ \t]*\r?\n(.*?)^```[ \t]*\r?$',p.read_bytes(),re.M|re.S),1):
  blocks.append((str(p.relative_to(root)),ordinal,body))
assert len(blocks)==72
for n,(_,_,body) in enumerate(blocks,1):
 Path(f'{n}.mmd').write_bytes(body)
success=0
with open('render-log.jsonl','a') as log:
 for n,(source,ordinal,_) in enumerate(blocks,1):
  cmd=f'mmdc -i {n}.mmd -o {n}.svg'
  result=subprocess.run(cmd.split(),capture_output=True,text=True)
  valid=False
  if result.returncode==0:
   try:valid=ET.parse(f'{n}.svg').getroot().tag.split('}')[-1]=='svg'
   except (OSError,ET.ParseError):pass
  success+=valid
  print(json.dumps(dict(number=n,source=source,ordinal=ordinal,command=cmd,mmdc=version,exit=result.returncode,svg=valid,stdout=result.stdout,stderr=result.stderr)),file=log,flush=True)
  if n==1:print(version,cmd,result.returncode,result.stderr[:850],flush=True)
print(success,'of 72 valid SVGs')
raise SystemExit(int(success!=72))

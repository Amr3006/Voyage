"""Check the Voyage documentation for consistency.

Run from the repository root with assertions enabled.
    python3 tools/verification/check_documentation.py

The checks compare identifiers across requirements, rules, use cases, stories,
acceptance criteria, test cases and sprint assignments. They reconcile API
operation names and SQL table names, resolve local Markdown links and check
document count, minimum size and balanced code fences.

Output in order
    1. Use cases, stories with acceptance criteria, test cases and a count of
       functional requirements per sprint. The dash marks unscheduled work.
    2. Test rows before section 1, then requirement-derived, cross-cutting,
       non-functional and database cases, in document order.
    3. Distinct matrix operations, OpenAPI operation count, identifiers found
       on only one side and the number of OpenAPI path lines.
    4. Operations absent from the individual contract indexes. The combined
       check also includes GET operations documented in API Standards.
    5. SQL table count and names found only in SQL or only in the schema guide.
    6. Internal link occurrences, distinct broken (source filename, target)
       pairs and their sorted list. For example, 552 0 [] means 552 links
       checked and no unresolved targets.
    7. Release counts in R1, R2, R3 and R4+ order.
    8. Local MVP status counts and linked cases, then OK after all assertions.

The script asserts 365 total test cases and all 22 database scenario IDs.
It checks the release split and story assignments. Test section counts, API
path count and link total are diagnostic values. It checks links
matched by its Markdown patterns, not external URLs. It does not validate
OpenAPI semantics, run SQL or tests, render diagrams, inspect PDFs or prove
that the documented behaviour is correct.
"""

from pathlib import Path
import re,urllib.parse as u,collections
def read(g):return next(Path('docs').glob(g)).read_text()
def rows(g,p):
 r=[list(map(str.strip,l.split('|')[1:-1])) for l in read(g).splitlines() if l.startswith('| '+p+'-')]
 assert len(r)==len(set(x[0] for x in r))
 return {x[0]:x for x in r}
rt='01*/Req*Mat*'
fr=rows(rt,'FR');tc=rows('07*/Test_Cases*','TC');br=rows(rt,'BR');nf=rows(rt,'NFR')
assert set(fr)==set(rows('01*/Soft*','FR')) and set(br)==set(rows('01*/Soft*','BR')) and set(nf)==set(rows('01*/Non*','NFR'))
assert len(fr)==112 and len(br)==42 and len(nf)==43
ac=rows('07*/Acceptance*','US')
assert set(ac)==set(re.findall('^### (US-\\S+)',read('01*/User*'),re.M))==set(rows('06*/Product*','US'))
uc=rows('01*/Req*Cases*','UC')
print(len(uc),len(ac),len(tc),collections.Counter(v[8] for v in fr.values()))
ops=set()
for k,r in fr.items():
 assert k in uc[r[3]][2] and r[4]=='US'+k[2:] and r[7]==ac[r[4]][4],k
 for t in r[7].split(', '):assert tc[t][1]==k
 ops.update(re.findall('`(\\w+)`',r[5]))
for k,r in nf.items():assert tc[r[3]][1]==k
for k,r in br.items():
 fs=[fr[x] for x in r[2].split(', ')]
 for i,j in [(3,3),(5,8)]:assert set(r[i].split(', '))=={f[j] for f in fs}
 assert set(r[4].split(', '))<=tc.keys()
assert sorted(x[2] for x in tc.values() if x[0].startswith('TC-DB-'))==['T%02d'%n for n in range(1,23)]
print([len(re.findall('^\\| TC-',s,re.M)) for s in re.split('^## \\d\\.',read('07*/Test_Cases*'),flags=re.M)])
api=read('03-api/openapi.yaml')
o=re.findall('^ +operationId: (\\w+)',api,re.M)
contracts='\n'.join(f.read_text() for f in Path('docs').glob('03*/API_Contract*'))
print(len(ops),len(o),set(o)^ops,len(re.findall('^  /',api,re.M)))
print([x for x in o if '['+chr(96)+x+chr(96)+']' not in contracts])
tables=set(re.findall('^CREATE TABLE (\\w+)',read('02*/schema.sql'),re.M))
print(len(tables),tables^set(re.findall('^### `(\\w+)`',read('02*/Data*'),re.M)))
markdown = [Path('README.md'), *Path('docs').rglob('*.md'), *Path('design reference').rglob('*.md')]
handoff = Path('HANDOFF.md')
if handoff.exists():
    markdown.append(handoff)
n=0;bad=set()
for p in markdown:
 for href in re.findall(r'\]\((<[^>]*>|[^)\n]*)\)',p.read_text()):
  href=u.unquote(href.strip('<>'))
  if re.match('^\\w+:',href):continue
  n+=1
  path,_,a=href.partition('#');target=p.parent/path if path else p
  if not target.exists():bad.add((p.name,href))
  elif a and ("id="+chr(34)+a+chr(34)) not in target.read_text() and a not in [re.sub(r'[^\w -]','',h.lower()).replace(' ','-') for h in re.findall('^#+ (.*)',target.read_text(),re.M)]:bad.add((p.name,href))
print(n,len(bad),sorted(bad))
assert not bad
assert len(o)==len(ops)==130 and set(o)==ops
assert set(o)==set(re.findall(r'\| \[`(\w+)`\]',contracts))|set(re.findall(r'\| `(\w+)` \| GET',read('03*/API_Stand*')))
assert len(tables)==32 and tables==set(re.findall('^### `(\\w+)`',read('02*/Data*'),re.M))
assert len(tc)==365 and len(uc)==26
sprint='—'
for line in read('06*/Product*').splitlines():
 if line.startswith('## '):sprint=line.split()[1] if re.match('## S[0-9]',line) else '—'
 if line.startswith('| US-'):
  a=line.split('|')[1].strip()
  assert fr['FR'+a[2:]][8]==sprint,(a,sprint)
assert len(markdown) >= 83 + int(handoff.exists())
for p in markdown:
 assert p.stat().st_size>300 and len(re.findall('^```',p.read_text(),re.M))%2==0,p
# Check the release policy across the planning, requirements and HTTP views.
scope = rows('01*/Soft*', 'FR')
backlog = rows('06*/Product*', 'US')
story_fields = dict(re.findall(
    r'^- Requirement: (FR-[^ ]+) · Priority: (.+?) · Size:',
    read('01*/User*'), re.M))
expected = {'R1': 32, 'R2': 16, 'R3': 16, 'R4+': 48}
counts = collections.Counter(r[2] for r in scope.values())
assert counts == expected, counts
first_release = {}
for key, row in fr.items():
    priority, release = scope[key][1:3]
    code, label = {'R1': ('M','MVP'), 'R2': ('M','MVP'),
                   'R3': ('A','Flagship'), 'R4+': ('I','Improvement')}[release]
    story, target = row[4], row[8]
    assert row[2] == f'{code}/{release}' and ac[story][2] == release, key
    assert priority == label == backlog[story][3] and backlog[story][4] == key, key
    assert story_fields[key] == f'{priority} · Release: {release} · Sprint: {target}', key
    assert (target == '—') == (release == 'R4+'), key
    for operation in re.findall(r'`(\w+)`', row[5]):
        first_release[operation] = min(first_release.get(operation, 'R4+'), release)

plans = [read('06*/Sprint*')]
if handoff.exists():
    plans.append(handoff.read_text())
for plan in plans:
    targets = {}
    for sprint_id, release, keys in re.findall(
            r'^\| (S\d+) \| (R\d) \| [^|]+ \| (.+) \|$', plan, re.M):
        for short in keys.split(', '):
            assert short not in targets, short
            targets[short] = (sprint_id, release)
    assert targets == {k[3:]: (r[8], scope[k][2]) for k,r in fr.items() if r[8] != '—'}

assert first_release == dict(re.findall(
    r'operationId: (\w+)\n +x-voyage-release: (R\d\+?)', api))
for operation, release in first_release.items():
    if operation in ('getHealth','getReadiness','getClientConfig'):
        continue
    assert re.search(rf'^\| \[`{operation}`.*\| {re.escape(release)} \|$', contracts, re.M), operation
    assert re.search(rf'^## {operation}\n\n[^\n]+\n\nAccess: .*Release: {re.escape(release)}$', contracts, re.M), operation
print([counts[r] for r in expected])

# Verify the closure review against both sources of acceptance criteria.
reviews = re.findall(r'^\| (S\d+) \| (US-\S+) \| (Pass|Partial|Gap) \|',
                     read('07*/MVP_Closure.md'), re.M)
mvp = {key for key, row in ac.items() if row[2] in ('R1', 'R2')}
assert len(reviews) == len(mvp) == 48 and {r[1] for r in reviews} == mvp
criteria = dict(re.findall(r'^### (US-\S+).*?^- \*\*Acceptance:\*\* ([^\n]+)',
                           read('01*/User*'), re.M | re.S))
for sprint, story, status in reviews:
    requirement = fr['FR' + story[2:]]
    assert criteria[story] == ac[story][3], story
    assert requirement[8] == sprint, story
    assert requirement[9] == ('Local pass' if status == 'Pass' else status), story
print('MVP', collections.Counter(r[2] for r in reviews),
      sum(len(ac[key][4].split(', ')) for key in mvp), 'linked cases')
portfolio = re.findall(
    r'^\| (S\d+) \| (US-\S+) \| [^|]+ \| ([^|]+) \| (Verified|Limited|Blocked|Deferred) \| (.+) \|$',
    read('07*/Portfolio_Review.md'), re.M)
scope = {key for key, row in ac.items() if row[2] in ('R1', 'R2', 'R3')}
assert len(portfolio) == len(scope) == 64 and {row[1] for row in portfolio} == scope
for sprint, story, baseline, result, evidence in portfolio:
    requirement = fr['FR' + story[2:]]
    assert criteria[story] == ac[story][3], story
    assert (sprint, baseline) == tuple(requirement[8:10]), story
    assert '(QA_Audit_Log.md)' in evidence or 'Product_Backlog.md' in evidence, story
print('Portfolio', collections.Counter(row[3] for row in portfolio),
      sum(len(ac[key][4].split(', ')) for key in scope), 'linked cases')
print('OK')

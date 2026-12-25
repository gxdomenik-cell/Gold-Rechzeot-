import json,re
AB=dict(o='obst_gemuese',b='brot',k='kuehlregal',f='fleisch_fisch',t='tiefkuehl',v='vorrat',g='gewuerze')
HE=dict(p='pflanzlich',v='vegetarisch',f='fisch',m='fleisch')
AL=dict(gl='gluten',mi='milch',ei='eier',so='soja',er='erdnuesse',nu='schalenfruechte',fi='fisch',kr='krebstiere',we='weichtiere',se='sellerie',sf='senf',sa='sesam',su='sulfite',lu='lupinen')
GR={'schwein','rind','gefluegel','hack','fisch','ei','reis','huelsenfruechte','tofu','kokos','scharf','kohl','kaese','alkohol'}
zeilen=[]; namen={}; gewicht={}; preise={}
def merke(id,g,n):
    if g:
        assert re.fullmatch(r'\d+(\.\d+)?',g),(id,g); gewicht[id]=float(g) if '.' in g else int(g)
    for x in filter(None,n.split(';')):
        assert re.match(r'[A-ZÄÖÜ]',x),(id,x); assert x not in namen,(x,id,namen[x]); namen[x]=id
q=lambda s:"'"+s.replace("'","\\'")+"'"
for l in open('data/quelle/zutaten.txt',encoding='utf8'):
    l=l.rstrip('\n')
    if not l or l[0]=='#': continue
    t=l.split('|'); id,name,e,menge,art,cent,ab,he,al,un,gr=t[:11]; rest=t[11:]
    while len(rest)>3 and rest[0]=='': rest=rest[1:]
    if len(rest)==2: rest=['']+rest
    assert len(rest)==3,(l,rest)
    merkmal,g,n=rest
    assert re.fullmatch(r'(G|A|F\d+|)',merkmal),(id,merkmal); assert e in('g','ml','stk') and n,(id,e,n)
    assert all(a in GR for a in filter(None,gr.split(','))),(id,gr)
    if id=='seelachs_wiki': merke('seelachs_tk','120',n); continue
    x=[]
    if he!='p': x.append(f"herkunft: '{HE[he]}'")
    if al: x.append('allergene: ['+', '.join(f"'{AL[a]}'" for a in al.split(','))+']')
    if un: x.append('allergeneUnklar: ['+', '.join(f"'{AL[a]}'" for a in un.split(','))+']')
    if gr: x.append('gruppen: ['+', '.join(f"'{a}'" for a in gr.split(','))+']')
    if merkmal=='G': x.append('grundvorrat: true')
    if merkmal=='A': x.append('abtropf: true')
    if merkmal[:1]=='F': x.append(f'frischTage: {merkmal[1:]}')
    m=float(menge) if '.' in menge else int(menge)
    zeilen.append(f"  z({q(id)}, {q(name)}, '{e}', [[{m}, {q(art)}]], '{AB[ab]}'{', { '+', '.join(x)+' }' if x else ''}),")
    preise[id]={str(m):int(cent)}; merke(id,g,n)
for l in open('data/quelle/bekannt.txt',encoding='utf8'):
    l=l.rstrip('\n')
    if l and l[0]!='#': merke(*l.split('|'))
p='src/data/zutaten.ts'; s=open(p,encoding='utf8').read()
MARKE="\n  // Dazugekommen für die Koch-Wiki-Sammlung\n"
s=(s.split(MARKE)[0].rstrip() if MARKE in s else s.rstrip()[:-2].rstrip())
s+="\n"+MARKE+'\n'.join(zeilen)+'\n];\n'
ids=re.findall(r"^  z\('(\w+)'",s,re.M); assert len(ids)==len(set(ids)),[i for i in ids if ids.count(i)>1]
assert set(namen.values())<=set(ids),set(namen.values())-set(ids)
open(p,'w',encoding='utf8').write(s)
d=json.load(open('data/richtpreise.json',encoding='utf8')); d['preise'].update(preise)
open('data/richtpreise.json','w',encoding='utf8').write('{\n  "stand": "'+d['stand']+'",\n  "hinweis": "'+d['hinweis']+'",\n  "preise": {\n'+',\n'.join(f'    "{i}": {{ '+', '.join(f'"{k}": {v}' for k,v in d['preise'][i].items())+' }' for i in ids)+'\n  }\n}\n')
json.dump({'namen':dict(sorted(namen.items())),'gramm':gewicht},open('data/quelle/koch-wiki.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
t=open('src/domain/typen.ts',encoding='utf8').read(); t=t.replace("| 'scharf' | 'kohl' | 'kaese';","| 'scharf' | 'kohl' | 'kaese' | 'alkohol';"); open('src/domain/typen.ts','w',encoding='utf8').write(t)
t=open('src/domain/texte.ts',encoding='utf8').read(); t=t.replace("['scharf', 'Scharfes'],\n","['scharf', 'Scharfes'], ['alkohol', 'Alkohol'],\n"); open('src/domain/texte.ts','w',encoding='utf8').write(t)
print(len(ids),'Zutaten,',len(namen),'Namen')

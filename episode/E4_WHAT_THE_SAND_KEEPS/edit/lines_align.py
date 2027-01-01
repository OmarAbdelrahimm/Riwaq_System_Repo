import json,re,difflib
def norm(w):
    w=re.sub(r'[\u064B-\u0652\u0670\u0640]','',w); w=re.sub(r'[^\u0621-\u064A0-9]','',w)
    w=re.sub('[إأآا]','ا',w).replace('ى','ي').replace('ة','ه').replace('ؤ','و').replace('ئ','ي').replace('ذ','د').replace('ث','ت')
    return w
secs=json.load(open('secs.json'))
ref=[];meta=[]
for s in secs:
    for l in s['lines']:
        for k,w in enumerate(l['text'].split()):
            n=norm(w)
            if n: ref.append(n); meta.append((l['n'],w))
asr=[w for w in json.load(open('full_asr.json'))['words'] if norm(w['text'])]
hyp=[norm(w['text']) for w in asr]
sm=difflib.SequenceMatcher(None,ref,hyp,autojunk=False)
t=[None]*len(ref)
for a,b,size in sm.get_matching_blocks():
    for k in range(size): t[a+k]=(asr[b+k]['start'],asr[b+k]['end'])
# interpolate gaps
for i in range(len(ref)):
    if t[i] is None:
        j=i-1; k=i+1
        while k<len(ref) and t[k] is None: k+=1
        s0=t[j][1] if j>=0 and t[j] else 0; s1=t[k][0] if k<len(ref) else s0+1
        n=k-j; frac=(i-j)/n; tt=s0+(s1-s0)*frac; t[i]=(tt,tt+0.01)
lines={}
for i,(n,w) in enumerate(meta):
    L=lines.setdefault(n,{'n':n,'words':[]}); L['words'].append([w,round(t[i][0],2),round(t[i][1],2)])
for L in lines.values(): L['start']=L['words'][0][1]; L['end']=L['words'][-1][2]
out=[lines[k] for k in sorted(lines)]
json.dump(out,open('lines_timed.json','w'),ensure_ascii=False)
for L in out: print(L['n'],L['start'],L['end'],round(L['end']-L['start'],1))

import json, subprocess, re, sys
pdf=sys.argv[1]
n=int(re.search(r'Pages:\s+(\d+)',subprocess.run(['pdfinfo',pdf],capture_output=True,text=True).stdout).group(1))
txt=[]
for i in range(1,n+1):
    t=subprocess.run(['pdftotext','-f',str(i),'-l',str(i),'-layout',pdf,'-'],capture_output=True,text=True).stdout
    txt.append(re.sub(r'\s+',' ',t))
E=json.load(open(sys.argv[2] if len(sys.argv)>2 else 'entries.json'))
pages={}
def first_line(i): 
    return txt[i].strip()[:60]
def find_title(t):
    for i in range(n):
        if first_line(i).startswith(t): return i+1
body_start=None
for i in range(n):
    if first_line(i).startswith('CHAPTER 1'): body_start=i; break
pages['front:toc']=find_title('TABLE OF CONTENTS')
for k,t in [('front:lof','LIST OF FIGURES'),('front:lot','LIST OF TABLES'),('front:lofm','LIST OF FORMULAS')]:
    pages[k]=find_title(t)
chap=0
for h in E['headings']:
    if h['level']==1:
        if h['text'].startswith('APPENDIX'):
            tag=h['text'].split(':')[0]
            for i in range(n-1,-1,-1):
                if first_line(i).startswith(tag): pages['h:'+h['text']]=i+1; break
        elif h['text']=='REFERENCES':
            for i in range(n-1,-1,-1):
                if first_line(i).startswith('REFERENCES'): pages['h:REFERENCES']=i+1; break
        else:
            chap+=1
            for i in range(n):
                if first_line(i).startswith(f'CHAPTER {chap}'): pages['h:'+h['text']]=i+1; break
    else:
        key=re.sub(r'\s+',' ',h['text'])[:45]
        for i in range(body_start,n):
            if key in txt[i]: pages['h:'+h['text']]=i+1; break
for lst in ('figs','tabs','frms'):
    for c in E[lst]:
        lab=c['label']+':'
        for i in range(body_start,n):
            if lab in txt[i]: pages['c:'+c['label']]=i+1; break
missing=[h['text'] for h in E['headings'] if 'h:'+h['text'] not in pages]+[c['label'] for l in ('figs','tabs','frms') for c in E[l] if 'c:'+c['label'] not in pages]
json.dump(pages,open(sys.argv[3] if len(sys.argv)>3 else 'pages.json','w'),indent=1)
print('pages',n,'body starts',body_start+1,'missing',missing)

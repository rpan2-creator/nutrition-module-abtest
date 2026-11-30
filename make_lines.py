import re, json
root='/home/claude/nutrition-module-abtest-v2/src/'
coach=open(root+'content/coach.ts').read()
lines=[]
def add(i,t,**k): lines.append(dict(id=i,text=t,**k))
sl=coach[coach.index('export const SLIDE_LINES'):coach.index('export const GATE_NUDGE_MS')]
slides={}
for m in re.finditer(r'"([\w-]+):(\d+)": \{ text: "([^"]+)"[^\n]*', sl):
    lid,n,t=m.groups(); row=m.group(0)
    nd=re.search(r'nudge: "([^"]+)"',row); dn=re.search(r'done: "([^"]+)"',row)
    add(f"slide-{lid}-{n}",t); slides[(lid,int(n))]=(nd.group(1) if nd else None)
    if dn: add(f"done-{lid}-{n}",dn.group(1),ex=0.45)
intro=coach[coach.index('export const INTRO'):coach.index('export const TASK_INTRO')]
for lid,txt in re.findall(r'"([\w-]+)": "([^"]+)"', intro): add(f"intro-{lid}", txt, ex=0.45)
ti=coach[coach.index('export const TASK_INTRO'):]
for k,txt in re.findall(r'"?([\w-]+)"?: "([^"]+)"', ti): add(f"task-{k}", txt)
les=open(root+'components/module/lessons.tsx').read()
for m in re.finditer(r'id: "(i\d-[a-z]+|w-wrap)",', les):
    lid=m.group(1); start=m.end()
    nxt=re.search(r'\n    id: "', les[start:]); block=les[start: start+nxt.start() if nxt else len(les)]
    sl2=block[block.index('slides: ['):]; idx=-1
    for t in re.finditer(r'\n        title: "|\n        gate: "([^"]+)"', sl2):
        if t.group(0).startswith('\n        title'): idx+=1
        else:
            add(f"nudge-{lid}-{idx}", slides.get((lid,idx)) or t.group(1)+".")
fixed=[("gate-open","Nice. Press Next when you're ready."),("slides-done","You've seen all the slides. Press Try it yourself when you're ready."),("try-start","Your turn. Make your best guess first. You'll see why after."),("explain","Before you see how it went, tell me which idea you used, and why."),("right-1","Yes, that's it. Here's why it works."),("right-2","There it is. Here's why that works."),("show-answer","Let's look at it together. Here's the answer, and why."),("hint","Not quite yet. Here's a hint."),("shelf-4","Nice. Your nutrient guide is open now, in the corner."),("sim-clear","No warnings. Jamie has fuel for class and practice."),("demo-drag","Like this: press, drag, and let go over a box."),("task-idle","Take your time. Try one change, and see what happens.")]
for i,t in fixed: add(i,t, ex=0.5 if i.startswith("right") else 0.4)
for n in range(1,7): add(f"sim-{n}", f"One fewer warning. {['','One','Two','Three','Four','Five','Six'][n]} to go.")
seen=set(); out=[]
for l in lines:
    if l['id'] in seen: continue
    seen.add(l['id']); out.append(l)
json.dump({"prefix":"c-","lines":out}, open('lines_all.json','w'), indent=0)
print(len(out)); print([l['id'] for l in out if l['id'].startswith('task')])

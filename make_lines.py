import re, json
root='/home/claude/nutrition-module-abtest-v2/src/'
coach=open(root+'content/coach.ts').read()
lines=[]
def add(i,t,**k):
    lines.append(dict(id=i,text=t,**k))
for key,txt in re.findall(r'"([\w-]+:\d+)": \{ text: "([^"]+)"', coach):
    lid,n=key.split(':'); add(f"slide-{lid}-{n}", txt)
intro=coach[coach.index('export const INTRO'):]
for lid,txt in re.findall(r'"([\w-]+)": "([^"]+)"', intro):
    add(f"intro-{lid}", txt, ex=0.45)
les=open(root+'components/module/lessons.tsx').read()
for m in re.finditer(r'id: "(i\d-[a-z]+|w-wrap)",', les):
    lid=m.group(1); start=m.end()
    nxt=re.search(r'\n    id: "', les[start:]); block=les[start: start+nxt.start() if nxt else len(les)]
    sl=block[block.index('slides: ['):]
    idx=-1
    for t in re.finditer(r'\n        title: "|\n        gate: "([^"]+)"', sl):
        if t.group(0).startswith('\n        title'): idx+=1
        else: add(f"gate-{lid}-{idx}", t.group(1)+".")
fixed=[("gate-open","Nice. Press Next when you're ready."),("slides-done","You've seen all the slides. Press Try it yourself when you're ready."),("try-start","Your turn. Make your best guess first. You'll see why after."),("explain","Before you see how it went, tell me why you chose that."),("right-1","Yes, that's it. Here's why it works."),("right-2","There it is. Here's why that works."),("show-answer","Let's look at it together. Here's the answer, and why."),("hint","Not quite yet. Here's a hint."),("shelf-4","Nice. Your nutrient guide is open now, in the corner."),("sim-clear","No warnings. Jamie has fuel for class and practice.")]
for i,t in fixed: add(i,t, ex=0.5 if i.startswith("right") else 0.4)
for n in range(1,7): add(f"sim-{n}", f"One fewer warning. {["","One","Two","Three","Four","Five","Six"][n]} to go.")
json.dump({"prefix":"bo-","lines":lines}, open('lines.json','w'), indent=0)
print(len(lines))
for l in lines[:3]+lines[-12:]: print(l['id'],'|',l['text'])

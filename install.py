import json, os, shutil
d=json.load(open('/home/claude/ttsdrop/lines.json'))
dst='/home/claude/nutrition-module-abtest-v2/public/voice'
os.makedirs(dst, exist_ok=True)
ids={}; texts={}
for L in d['lines']:
    src=f"/home/claude/ttsdrop/slow/t-{L["id"]}.mp3"
    if not os.path.exists(src): print("missing", L['id']); continue
    fn=f"{L['id']}.mp3"; shutil.copy(src, f"{dst}/{fn}")
    ids[L['id']]=fn; texts[L['text']]=fn
json.dump({"ids":ids,"texts":texts}, open(f"{dst}/manifest.json","w"))
print(len(ids))

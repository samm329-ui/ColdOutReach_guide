import pathlib, re, json

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "docs" / "Cold Calling Playbook — Sales Team Training Manual.md"
OUT = ROOT / "src" / "lib" / "content.json"

lines = SRC.read_text(encoding="utf-8").splitlines()

def clean(s):
    return s.strip()

def strip_md(s):
    s = s.strip()
    s = s.replace("**", "")
    return s.strip()

def italic_text(s):
    s = s.strip()
    if s.startswith("*") and s.endswith("*") and len(s) > 1:
        s = s[1:-1]
    return s.strip()

def find_heading(prefix, start=0):
    for i in range(start, len(lines)):
        if lines[i].startswith(prefix):
            return i
    return -1

def section_lines(start_idx, end_idx):
    return lines[start_idx:end_idx]

def non_empty(seg):
    return [l for l in seg if l.strip()]

def parse_table_cells(line):
    cells = [c.strip() for c in line.strip().strip("|").split("|")]
    return cells

data = {}

# ---------- Front matter ----------
fm = {}
fm["title"] = lines[0].lstrip("# ").strip()
fm["tagline"] = italic_text(lines[2])
fm["builtFrom"] = italic_text(lines[4])
whats = []
for l in lines[14:29]:
    if l.strip().startswith("**Part"):
        whats.append(strip_md(l.strip().lstrip("- ").strip()))
fm["whatsInside"] = whats
practise = []
for l in lines[32:37]:
    m = re.match(r"\d+\.\s*(.*)", l.strip())
    if m:
        practise.append(m.group(1).strip())
fm["howToPractise"] = practise
fm["howToUseHeading"] = lines[8].lstrip("# ").strip()
fm["howToUseIntro"] = lines[10].strip()
fm["editorialNote"] = lines[40].strip()
data["frontMatter"] = fm

# ---------- Part 1 ----------
p1 = {}
steps = []
for l in lines[48:56]:
    cells = parse_table_cells(l)
    if len(cells) >= 3:
        steps.append({
            "n": int(re.sub(r"\D", "", cells[0]) or 0),
            "do": strip_md(cells[1]),
            "sounds": cells[2].strip().strip('"'),
        })
p1["steps"] = steps
p1["ruleHeading"] = lines[57].lstrip("# ").strip()
p1["ruleParas"] = non_empty(lines[59:62])
p1["outcomesHeading"] = lines[63].lstrip("# ").strip()
outcomes = []
for l in lines[65:68]:
    m = re.match(r"\d+\.\s*(.*)", l.strip())
    if m:
        outcomes.append(m.group(1).strip())
p1["outcomes"] = outcomes
p1["closingLine"] = lines[69].strip()
p1["intro"] = lines[44].strip()
data["part1"] = p1

# ---------- Part 2 ----------
p2 = {"intro": lines[73].strip(), "principles": []}
i = 75
while i < 131:
    m = re.match(r"### (\d+)\.\s*(.*)", lines[i])
    if m:
        num = int(m.group(1)); title = m.group(2).strip()
        j = i + 1
        paras = []
        while j < 131 and not re.match(r"### \d+\.", lines[j]) and not lines[j].startswith("## Part 3"):
            if lines[j].strip() and lines[j].strip() != "---":
                paras.append(lines[j].strip())
            j += 1
        p2["principles"].append({"n": num, "title": title, "paras": paras})
        i = j
    else:
        i += 1
data["part2"] = p2

# ---------- Part 3 ----------
p3 = {"intro": lines[133].strip(), "table": [], "recipes": []}
for l in lines[137:150]:
    cells = parse_table_cells(l)
    if len(cells) >= 4:
        p3["table"].append({"hear": cells[0], "do": cells[1], "keyLine": cells[2], "calls": cells[3]})
i = 153
while i < 241:
    m = re.match(r"#### ([A-H])\.\s*(.*)", lines[i])
    if m:
        code = m.group(1); title = m.group(2).strip()
        j = i + 1
        from_line = ""
        steps = []
        cur = None
        while j < 241 and not re.match(r"#### [A-H]\.", lines[j]) and not lines[j].startswith("## Part 4"):
            l = lines[j]
            if l.strip().startswith("*From calls"):
                from_line = italic_text(l.strip())
            elif re.match(r"\*\*Step \d+:\*\*", l.strip()):
                sm = re.match(r"\*\*(Step \d+):\*\*\s*(.*)", l.strip())
                cur = {"label": sm.group(1), "paras": [sm.group(2).strip()] if sm.group(2).strip() else []}
                steps.append(cur)
            elif l.strip() and l.strip() != "---":
                if cur is not None:
                    cur["paras"].append(l.strip())
                else:
                    # closing note paragraph after steps
                    steps.append({"label": "", "paras": [l.strip()]})
            j += 1
        p3["recipes"].append({"code": code, "title": title, "fromLine": from_line, "steps": steps})
        i = j
    else:
        i += 1
data["part3"] = p3

# ---------- Part 4 ----------
p4 = {"intro": lines[243].strip(), "categories": []}
cat_starts = [k for k in range(245, 300) if lines[k].startswith("### ")]
for n, s in enumerate(cat_starts):
    e = cat_starts[n+1] if n + 1 < len(cat_starts) else 300
    name = lines[s].lstrip("# ").strip()
    phrases = [l.strip()[2:].strip() for l in lines[s:e] if l.strip().startswith("- ")]
    p4["categories"].append({"name": name, "phrases": phrases})
data["part4"] = p4

# ---------- Part 5 ----------
p5 = {"pairs": [], "note": lines[317].strip(), "checkHeading": lines[319].lstrip("# ").strip(), "checklist": []}
for l in lines[304:316]:
    cells = parse_table_cells(l)
    if len(cells) >= 2:
        p5["pairs"].append({"do": cells[0], "dont": cells[1]})
for l in lines[321:326]:
    if l.strip().startswith("- "):
        p5["checklist"].append(l.strip()[2:].strip())
data["part5"] = p5

# ---------- Part 6 ----------
p6_idx = find_heading("## Part 6")
p7_idx = find_heading("## Part 7")
p8_idx = find_heading("## Part 8")
p6 = {"intro": [lines[p6_idx + 2].strip(), lines[p6_idx + 4].strip()], "calls": []}
call_starts = [k for k in range(p6_idx, p7_idx) if lines[k].startswith("### Call")]
for n, s in enumerate(call_starts):
    e = call_starts[n+1] if n + 1 < len(call_starts) else p7_idx
    m = re.match(r"### Call (\d+) — (.*)", lines[s])
    num = int(m.group(1)) if m else n + 1
    title = m.group(2).strip() if m else lines[s]
    use_it = ""
    blocks = []
    end_state = ""
    cur = None
    for l in lines[s+1:e]:
        t = l.strip()
        if not t or t == "---":
            continue
        if t.startswith("*Use it when"):
            use_it = italic_text(t)
            continue
        em = re.match(r"\*\*End state:\*\*\s*(.*)", t)
        if em:
            end_state = em.group(1).strip()
            cur = None
            continue
        sm = re.match(r"\*\*(Speaker .+?)(?::\*\*|\*\*:?)\s*(.*)", t)
        if sm:
            label = sm.group(1).replace("**", "").strip().rstrip(":")
            cur = {"speaker": label, "paras": []}
            if sm.group(2).strip():
                cur["paras"].append(sm.group(2).strip())
            blocks.append(cur)
            continue
        if cur is not None:
            cur["paras"].append(t)
        else:
            # unattributed line before first speaker (should not happen)
            cur = {"speaker": "", "paras": [t]}
            blocks.append(cur)
    seg_lines = e - s  # lines from heading to next heading (exclusive)
    p6["calls"].append({
        "num": num,
        "title": title,
        "useItWhen": use_it,
        "blocks": blocks,
        "endState": end_state,
        "lineStart": s + 1,       # 1-based heading line
        "lineEnd": e,             # 1-based last line of segment
        "segmentLines": seg_lines,
    })
data["part6"] = p6

# ---------- Part 7 ----------
p7 = {"intro": lines[p7_idx + 2].strip(), "drills": []}
drill_starts = [k for k in range(p7_idx, p8_idx) if lines[k].startswith("### Drill")]
for n, s in enumerate(drill_starts):
    e = drill_starts[n+1] if n + 1 < len(drill_starts) else p8_idx
    m = re.match(r"### Drill ([A-H]) — (.*)", lines[s])
    code = m.group(1) if m else chr(65+n)
    title = m.group(2).strip() if m else lines[s]
    blocks = []
    cur = None
    for l in lines[s+1:e]:
        t = l.strip()
        if not t or t == "---":
            continue
        dm = re.match(r"\*\*(Do not:?|Outcome:?)\*\*\s*(.*)", t)
        if dm:
            label = dm.group(1).rstrip(":").strip()
            cur = {"label": label, "paras": [dm.group(2).strip()] if dm.group(2).strip() else []}
            blocks.append(cur)
            continue
        im = re.match(r"\*(.+?):\*\s*(.*)", t)
        if im and not t.startswith("**"):
            label = im.group(1).strip()
            cur = {"label": label, "paras": [im.group(2).strip()] if im.group(2).strip() else []}
            blocks.append(cur)
            continue
        if cur is None:
            cur = {"label": "Goal", "paras": [t]}
            blocks.append(cur)
        else:
            cur["paras"].append(t)
    p7["drills"].append({"code": code, "title": title, "blocks": blocks})
data["part7"] = p7

# ---------- Part 8 ----------
p8 = {}
p8_lines = [l.strip() for l in lines[p8_idx + 1:] if l.strip()]
p8["intro"] = italic_text(p8_lines[0])
p8["steps"] = []
for l in lines[p8_idx:len(lines)]:
    mm = re.match(r"\d+\.\s*(.*)", l.strip())
    if mm:
        p8["steps"].append(mm.group(1).strip())
p8["objects"] = []
obj_start = find_heading("### When They Object", p8_idx)
rules_start = find_heading("### The Rules", p8_idx)
for l in lines[obj_start + 3:rules_start]:
    if l.strip().startswith("|") and "---" not in l:
        cells = parse_table_cells(l)
        if len(cells) >= 2 and cells[0].lower() != "if they say":
            p8["objects"].append({"say": cells[0], "youSay": cells[1]})
p8["rules"] = [l.strip()[2:].strip() for l in lines[rules_start:len(lines)] if l.strip().startswith("- ")]
p8["closing"] = italic_text(lines[-1].strip())
data["part8"] = p8

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")

print("steps", len(data["part1"]["steps"]))
print("principles", len(data["part2"]["principles"]))
print("p3 table", len(data["part3"]["table"]), "recipes", len(data["part3"]["recipes"]))
print("p4 phrases", sum(len(c["phrases"]) for c in data["part4"]["categories"]), [(c["name"], len(c["phrases"])) for c in data["part4"]["categories"]])
print("p5 pairs", len(data["part5"]["pairs"]), "checklist", len(data["part5"]["checklist"]))
print("calls", len(data["part6"]["calls"]), "segmentLines sum", sum(c["segmentLines"] for c in data["part6"]["calls"]))
for c in data["part6"]["calls"]:
    if not c["blocks"] or not c["endState"] or not c["useItWhen"]:
        print("CALL WARN", c["num"], len(c["blocks"]), bool(c["endState"]), bool(c["useItWhen"]))
print("drills", len(data["part7"]["drills"]), [(d["code"], len(d["blocks"])) for d in data["part7"]["drills"]])
print("p8 steps", len(data["part8"]["steps"]), "objects", len(data["part8"]["objects"]), "rules", len(data["part8"]["rules"]))
print("wrote", OUT)

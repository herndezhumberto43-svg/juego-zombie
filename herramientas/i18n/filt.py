import json,re,sys
raw=json.load(open('raw.json'))
keep={}
def human(s):
    if re.search(r'https?:|\.js$|\.png|\.glb|\.mp3|rgba?\(|hsla?\(|var\(--|^#[0-9a-f]{3,8}$|\d+px|=>|^[\w.-]+$(?<![A-ZÁÉÍÓÚ].{2})', s): 
        if not re.search(r'[áéíóúñ¿¡]', s) and not re.match(r'^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}$|^[A-ZÁÉÍÓÚÑ]{3,}$', s): return False
    if re.search(r'[{};]\s*[a-z-]+\s*:', s) and '<' not in s: return False  # css
    if re.match(r'^[a-z][a-zA-Z0-9_]*$', s): return False  # identifiers
    if re.match(r'^[\[\]().,:;\s\d#%+\-*/=<>!?|&{}·•×]*$', s): return False
    if not re.search(r'[A-Za-zÁÉÍÓÚáéíóúñÑ]{2,}', s): return False
    if re.match(r'^(Key|Digit|Arrow|Shift|Control|Escape|Enter|Space|Tab|Backspace|Numpad)\w*$', s): return False
    return True
for s,f in raw:
    if '<' in s and '>' in s:
        for part in re.split(r'<[^>]*>', s):
            part=part.strip()
            if part and human(part): keep.setdefault(part,f)
    elif human(s): keep.setdefault(s,f)
json.dump(keep,open('keep.json','w'),ensure_ascii=False,indent=0)
print(len(keep))

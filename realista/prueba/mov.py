# une las animaciones en un solo archivo: [largo u32][json][int16]
import json, base64, struct, sys
O = {'clips': {}, 'grips': {}}; data = b''
for w in 'mfz':
    J = json.load(open(f'{sys.argv[1]}/{w}.json')); O['bones'] = J['bones']; O['par'] = J['par']; base = len(data) // 2
    for c in J['clips']:
        n = c.pop('n'); c['o'] += base; O['clips'][n] = c
    if 'grip.' + w in J: O['grips'][w] = J['grip.' + w]
    data += base64.b64decode(J['b64'])
h = json.dumps(O, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<I', len(h)) + h + data); print(len(h) >> 10, len(data) >> 10, 'KB')

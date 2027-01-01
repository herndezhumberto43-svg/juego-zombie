import struct,json,sys
D='/home/user/juego-zombie/juego/real/'
for f in sys.argv[1:]:
    b=open(D+f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); A=j['accessors']
    ex=(j['scenes'][0].get('extras') or {}); print('==',f,len(b)//1024,'KB', {k:(v if len(str(v))<160 else str(v)[:80]) for k,v in ex.items()})
    for nd in j['nodes']:
        if 'mesh' not in nd: continue
        m=j['meshes'][nd['mesh']]
        for p in m['primitives']:
            a=A[p['attributes']['POSITION']]; mt=j['materials'][p['material']] if 'material' in p else {}
            print('  ',nd['name'],[round(x,3) for x in nd.get('translation',[])],[round(x,4) for x in nd.get('scale',[])],'tri',A[p['indices']]['count']//3 if 'indices' in p else 0,'v',a['count'],list(p['attributes']),json.dumps({k:v for k,v in mt.items()})[:420])
    print('   img',[ (i.get('name'),i.get('mimeType'),j['bufferViews'][i['bufferView']]['byteLength']//1024) for i in j.get('images',[])])

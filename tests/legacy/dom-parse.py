import sys,json
from lxml import html
s=sys.argv[1] if len(sys.argv)>1 else sys.stdin.read()
root=html.fromstring('<div id="app">'+s+'</div>')
nodes=list(root.iter());ids={id(n):i for i,n in enumerate(nodes)}
print(json.dumps([{'tag':e.tag,'attrs':dict(e.attrib),'text':e.text_content(),'parent':ids.get(id(e.getparent()),None),'children':[ids[id(c)] for c in e if isinstance(c.tag,str)]} for e in nodes if isinstance(e.tag,str)]))

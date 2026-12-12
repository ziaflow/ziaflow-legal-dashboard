from lxml import html,etree
from pathlib import Path
import json,gzip,base64
def xml(s): return html.fragment_fromstring(s)
templates={}
for key,path in [('matter','index'),('evidence','evidence'),('queue','review')]:
 doc=html.parse(f'dist/{path}.html')
 def node(n):
  x=doc.xpath(f'//*[@data-node-id="{n}"]')
  assert len(x)==1,(key,n,len(x))
  return x[0]
 def text(n,t):
  e=node(n)
  for c in list(e): e.remove(c)
  e.text=t
 def link(n,label,url):
  e=node(n); a=etree.SubElement(e,'a',href=url,attrib={'class':'demo-link'}); 
  for c in list(e):
   if c is not a:e.remove(c)
  e.text=None; a.text=label
 def button(n,verb,disabled=None):
  e=node(n)
  f=etree.Element('form',method='post',action=f'@@ACTION_{verb}@@')
  f.set('class','figma-action')
  e.addprevious(f); f.append(e); e.tag='button';e.set('type','submit')
  if disabled: e.set('data-gate',f'@@{disabled}@@')
  for child in e.iterdescendants():
   if child.tag in ('div','p'):
    if child.tag=='p': child.set('class',(child.get('class','')+' demo-block').strip())
    child.tag='span'
 doc.xpath('//nav/span')[0].text='Connected walkthrough · Simulated roles · No filing or downloads'
 banner=xml('<section class="demo-state" aria-label="Morales review status"><strong>Medical Specials &amp; Damages Summary</strong><span>Revision @@REV@@ · @@ROLE@@ · @@STATE@@</span><span>@@PREVIEW@@</span></section>')
 doc.xpath('//nav')[0].addnext(banner)
 if key=='matter':
  for n,role,cond in [('5:6584','paralegal','PARA'),('5:6586','attorney','ATTY')]:button(n,role,cond)
  button('5:6652','prepare','PREPARED');button('5:6657','approve','NOAPPROVE')
  node('5:6606').set('href','@@ORIGINAL@@')
  node('5:6616').set('id','redaction-review')
  e=node('5:6601'); e.tag='a'; e.set('href','#redaction-review')
  for n,t in [('5:6597','@@TITLE@@'),('5:6599','@@NEXT@@'),('5:6622','@@COPY@@'),('5:6641','@@COPY@@'),('5:6647','@@COPYNOTE@@'),('5:6595','NEXT ACTION · MORALES')]:text(n,t)
  for n in ['5:6597','5:6599','5:6647']:
   e=node(n); e.set('class','demo-flow-text')
  for label in doc.xpath('//p[normalize-space(text())="Internal export blocked"]'):label.text='@@STATE@@'
  e=doc.xpath('//*[text()="Role: "]')[0].getparent().getparent()
  e.text='@@ROLEDESCRIPTION@@'
  for c in list(e):e.remove(c)
  e.set('class','demo-flow-text')
 if key=='evidence':
  link('5:8453','Open EX-03, page 2','@@ORIGINAL@@')
  e=node('5:8439')
  e.addnext(xml('<div class="demo-evidence-copy"><strong>EX-03-RED · Separate working copy</strong><span>@@COPY@@</span><a class="demo-link" href="/#redaction-review">Review redaction</a></div>'))
 if key=='queue':
  button('5:7022','paralegal','PARA');button('5:7024','attorney','ATTY')
  text('76:2','@@NEXT@@')
  for label in node('5:7103').xpath('.//p[normalize-space(text())="Blocked"]'):label.text='@@STATE@@'
  link('5:7117','EX-03, page 2','@@ORIGINAL@@')
  e=node('5:7103')
  e.append(xml('<div class="demo-action-row"><form method="post" action="@@ACTION_edit@@"><button type="submit" class="demo-small">Simulate draft edit</button></form><form method="post" action="@@ACTION_approve@@"><button type="submit" class="demo-small" data-gate="@@NOAPPROVE@@">Approve this revision</button></form><a class="demo-link" href="/#redaction-review">Redaction review</a></div>'))
  # The existing detail drawer is a different sample proposal. Its controls remain unwired.
  for n in ('5:7219','5:7225','5:7227'):
   node(n).set('aria-disabled','true');node(n).set('title','Not part of the connected Medical Specials walkthrough')
 templates[key]=etree.tostring(doc,encoding='unicode',method='html',doctype='<!doctype html>')
style='''
.demo-state{display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;padding:7px 16px;background:#f4f2ee;color:#142836;border-bottom:1px solid #d4d0ca;font:600 .84rem/1.4 system-ui,sans-serif}
.demo-block{display:block}.figma-action{display:contents}.figma-action button:not([disabled]){cursor:pointer}.figma-action button:disabled,.demo-small:disabled{cursor:default;opacity:.6}.figma-action button[aria-current=true]{background:#84532d;color:white}.figma-action button[aria-current=true] span{color:white!important}
.demo-link{text-decoration:underline;text-underline-offset:.15em;color:#743e32}.demo-small{border:1px solid #d4d0ca;background:#fcfbfa;border-radius:8px;padding:6px 10px;cursor:pointer;font:600 13px/1.3 system-ui,sans-serif}.demo-action-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;width:100%;font:600 12px/1.4 system-ui,sans-serif}.demo-flow-text{white-space:normal;font:400 14px/1.36 Liberation_Serif,serif;color:#43474c}.demo-evidence-copy{display:flex;gap:15px;align-items:center;padding:12px;background:#f5f3f4;color:#142836;border-top:1px solid #d4d0ca;font:14px/1.4 system-ui,sans-serif}
.demo-doc{max-width:850px;margin:3rem auto;padding:2rem;border:1px solid #d4d0ca;border-radius:8px;background:#fcfbfa;font:16px/1.5 Liberation_Serif,serif;color:#142836}.demo-doc h1{font:600 30px/1.25 Source_Serif_4,serif}.demo-doc h2{font:600 21px/1.3 Source_Serif_4,serif}.demo-doc p,.demo-doc h2{margin:1rem 0}.demo-doc li{margin:.7rem 0}.demo-watermark{padding:8px;border:1px solid #743e32;color:#743e32;font:600 13px/1.4 system-ui,sans-serif}
'''
pack={}
def packed(b):return base64.b64encode(gzip.compress(b,mtime=0)).decode()
Path('preview/templates.mjs').write_text('export default '+json.dumps({k:packed(v.encode()) for k,v in templates.items()})+';\n')
pack['/design.css']=['text/css; charset=utf-8',packed((Path('dist/design.css').read_text()+style).encode())]
for p in sorted(Path('assets').iterdir()):
 if p.name.endswith('.txt'):continue
 m={'.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf'}[p.suffix]
 pack['/assets/'+p.name]=[m,packed(p.read_bytes())]
Path('preview/assets.mjs').write_text('export default '+json.dumps(pack)+';\n')

"""Bind the connected rehearsal to stable Figma nodes, keeping the three JSX exports intact."""
import base64
import gzip
import json
from pathlib import Path

from lxml import etree, html

templates = {}


def node(number):
    key = f'5:{number}' if isinstance(number, int) else number
    matches = doc.xpath(f'//*[@data-node-id="{key}"]')
    if len(matches) != 1:
        raise ValueError(f'{key} has {len(matches)} matches in {path}')
    return matches[0]


def replace(number, markup):
    el = node(number)
    for child in list(el):
        el.remove(child)
    el.text = None
    el.append(html.fragment_fromstring(markup))
    return el


def labels(changes):
    # Keep the exported paragraph line heights even when changing its contents.
    for number, label in changes.items():
        replace(number, f'<span class="label">{label}</span>')


def anchor(number, url):
    el = node(number)
    el.tag = 'a'
    el.set('href', url)


def button(number, verb, gate=None):
    el = node(number)
    form = etree.Element('form', method='post', action=f'@@ACTION_{verb}@@')
    form.set('class', 'figma-action')
    el.addprevious(form)
    form.append(el)
    el.tag = 'button'
    el.set('type', 'submit')
    if gate:
        el.set('data-gate', f'@@{gate}@@')
    for child in el.iterdescendants():
        if child.tag in ('div', 'p'):
            if child.tag == 'p':
                child.set('class', (child.get('class', '') + ' demo-block').strip())
            child.tag = 'span'


def matter():
    button(6584, 'paralegal', 'PARA')
    button(6586, 'attorney', 'ATTY')
    button(6652, 'prepare', 'PREPARED')
    button(6657, 'approve', 'NOAPPROVE')
    node(6616).set('id', 'redaction-review')
    anchor(6601, '#redaction-review')
    anchor(6606, '@@ORIGINAL@@')
    anchor(6785, '/review.html#medical')
    labels({
        6576: '@@STATE@@', 6583: 'Simulated role', 6595: 'NEXT ACTION · MORALES',
        6597: '@@TITLE@@', 6599: '@@NEXT@@', 6605: '@@REVIEW@@',
        6610: 'Inspect EX-03, page 2', 6615: 'Review cited draft',
        6620: 'Simulated redaction · Prewritten sample only. The original stays unchanged.',
        6622: '@@COPY@@', 6641: '@@COPY@@', 6647: '@@COPYNOTE@@',
        6661: 'Simulate approval', 6684: '@@SHORT@@ · 1 sample',
        6788: 'Medical Specials &amp; Damages Summary (v@@REV@@)',
        6790: '@@SHORT@@', 6798: 'Sample only',
    })
    replace(6649, '<p>@@ROLEDESCRIPTION@@</p>').set('class', 'demo-flow-text')
    node(6590).append(html.fragment_fromstring(
        '<p class="draft-link">Draft · @@DRAFT@@ <a class="demo-link" href="@@ORIGINAL@@">EX-03, page 2</a></p>'))
    node(6646).addnext(html.fragment_fromstring('<p class="copy-detail">@@DERIVATIVE@@</p>'))


def evidence():
    labels({
        8314: 'Export unavailable', 8319: 'Demo only', 8354: 'Restricted originals',
        8365: 'EX-03 · Identifiers on p. 2', 8390: 'Use the EX-03 page link to inspect the restricted original.',
        8423: 'Sample', 8438: 'Sample',
    })
    anchor(8375, '/review.html#medical')
    replace(8453, '<a class="demo-link" href="@@ORIGINAL@@">Open EX-03, page 2</a>')
    node(8439).addnext(html.fragment_fromstring(
        '<div class="demo-evidence-copy"><strong>EX-03-RED · Separate working copy</strong>'
        '<span>@@COPY@@ · @@DERIVATIVE@@</span>'
        '<a class="demo-link" href="/#redaction-review">Review redaction</a></div>'))


def queue():
    button(7022, 'paralegal', 'PARA')
    button(7024, 'attorney', 'ATTY')
    # Select the connected proposal in the original list and detail columns.
    node(7133).set('id', 'medical')
    node(7103).set('aria-current', 'true')
    anchor(7109, '#medical')
    labels({
        7017: 'Inspect the evidence and review the exact draft and exhibit versions.',
        7021: 'Simulated role', 7030: 'Review redaction', 7035: 'Connected draft',
        7041: '1', 7046: '@@STATE@@', 7050: 'Release limit', 7056: 'Internal preview only',
        7084: 'Demo', 7086: 'Samples', 7091: 'Sample only', 7106: '@@STATE@@',
        '76:2': '@@NEXT@@', 7110: 'Medical Specials &amp; Damages Summary (v@@REV@@)',
        7121: 'Sample only', 7138: 'Medical Specials', 7140: 'Revision @@REV@@',
        7142: 'Medical Specials &amp; Damages Summary',
        7144: 'Morales v. Copper State Freight LLC · Supervising Attorney',
        7149: '@@SHORT@@', 7171: 'Simulate draft edit',
        7174: 'ER billing summary · Draft @@REV@@', 7189: 'Exhibit versions',
        7201: 'EX-01 · v1', 7203: 'Page 3', 7209: 'EX-02 · v1', 7211: 'Row 44',
        7214: '@@ROLEDESCRIPTION@@', 7217: 'Simulated approval · No durable audit record',
        7223: 'Review copy', 7226: 'Edit draft', 7231: 'Simulate approval',
    })
    anchor(7026, '/#redaction-review')
    anchor(7191, '/')
    anchor(7193, '/evidence.html')
    anchor(7219, '/#redaction-review')
    button(7167, 'edit')
    button(7225, 'edit')
    button(7227, 'approve', 'NOAPPROVE')
    replace(7117, '<a class="demo-link" href="@@ORIGINAL@@">EX-03, page 2</a>')
    replace(7156, '<div class="checklist"><p>Inspect EX-03 v1, page 2. Identifiers on the original block its inclusion.</p>'
                  '<p>@@NEXT@@</p></div>')
    replace(7175, '<p>@@DRAFT@@ <a class="citation" href="@@ORIGINAL@@">EX-03, page 2</a></p>').set('class', 'passage')
    replace(7181, '<p>@@DERIVATIVE@@</p>').set('class', 'passage')
    node(7195).addnext(html.fragment_fromstring(
        '<p class="manifest">@@MANIFEST@@ · <a href="/#redaction-review" class="demo-link">Inspect separate sample</a></p>'))
    node(7103).append(html.fragment_fromstring(
        '<div class="demo-action-row"><a class="demo-link" href="#medical">Read cited draft</a>'
        '<form method="post" action="@@ACTION_approve@@"><button type="submit" class="demo-small" '
        'data-gate="@@NOAPPROVE@@">Approve this revision</button></form></div>'))


for key, path, connect in [('matter', 'index', matter), ('evidence', 'evidence', evidence), ('queue', 'review', queue)]:
    doc = html.parse(f'dist/{path}.html')
    nav = doc.xpath('//nav')[0]
    nav[0].text = 'ZiaFlow · Fictional demo'
    nav[-1].text = 'Simulated identity, redaction and approval · No filing or downloads'
    nav.addnext(html.fragment_fromstring(
        '<section class="demo-state" aria-label="Morales review status"><strong>Medical Specials &amp; Damages Summary</strong>'
        '<span>Revision @@REV@@ · @@ROLE@@ · @@STATE@@</span><span>@@PREVIEW@@</span></section>'))
    connect()
    templates[key] = etree.tostring(doc, encoding='unicode', method='html', doctype='<!doctype html>')


def packed(data):
    return base64.b64encode(gzip.compress(data, mtime=0)).decode()


def bundle(name, obj):
    Path(f'preview/{name}.mjs').write_text('export default ' + json.dumps(obj) + ';\n')


bundle('templates', {key: packed(markup.encode()) for key, markup in templates.items()})
styles = Path('dist/design.css').read_bytes() + Path('src/connected.css').read_bytes()
assets = {'/design.css': ['text/css; charset=utf-8', packed(styles)]}
for asset in sorted(Path('assets').iterdir()):
    mime = {'.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8'}[asset.suffix]
    assets['/assets/' + asset.name] = [mime, packed(asset.read_bytes())]
bundle('assets', assets)

"""Resolve project paths on a case-sensitive filesystem before publishing."""
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT=Path(__file__).resolve().parents[1]
SITE=ROOT/'docs'


def local(file,src):
    p=urlsplit(src)
    assert not (p.netloc or p.scheme or p.path.startswith('/')),(file,src)
    item=(file.parent/unquote(p.path)).resolve()
    assert item.is_relative_to(SITE) and item.exists(),(file,src)
    if item.is_dir():
        assert (item/'index.html').is_file(),(file,src)


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids=set()
        self.links=[]

    def handle_starttag(self,tag,attrs):
        for key,value in attrs:
            if key=='id':
                assert value not in self.ids,value
                self.ids.add(value)
            if key in ('href','src','poster') and value:
                self.links.append((tag,value))


def main():
    assert (SITE/'.nojekyll').exists()
    for file in SITE.rglob('*.html'):
        page=Page()
        page.feed(file.read_text())
        for tag,value in page.links:
            p=urlsplit(value)
            if p.netloc:
                assert tag=='a' and p.scheme=='https',(file,value)
            elif value.startswith('#'):
                assert p.fragment in page.ids,(file,value)
            else:
                local(file,value)
        print(file.relative_to(SITE),len(page.links),'links and media references')
    for file in SITE.rglob('*.css'):
        for src in re.findall(r'''url\(\s*["']?([^)'"]+)''',file.read_text()):
            local(file,src)
    for file in SITE.rglob('*.mjs'):
        for src in re.findall(r'''(?m)^import\b.*?from\s*["'](.+?)["']''',file.read_text()):
            local(file,src)
    for file in [ROOT/'README.md',ROOT/'notes/PRODUCTION.md',ROOT/'notes/QA.md']:
        for ref in re.findall(r'\]\(([^)]+)\)',file.read_text()):
            u=urlsplit(ref)
            assert u.netloc or (file.parent/unquote(u.path)).exists(),ref
    print('Page, stylesheet, module and documentation links passed.')


if __name__=='__main__':
    main()

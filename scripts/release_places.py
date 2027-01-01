"""Apply a local review export to the static catalogue. No deployment or Git writes."""
import json
from pathlib import Path
import re
from tempfile import TemporaryDirectory
from urllib.parse import quote

from PIL import Image

import discover as d

PUBLIC = d.ROOT / 'dist' / 'places'


def read(path):
    if path.stat().st_size > 5_000_000:
        raise ValueError('Review or catalogue too large')
    return json.loads(path.read_text(encoding='utf8'))


def decide(live, drafts, changes):
    current = {p['id']: p for p in live}
    pool = {p['id']: p for p in live + drafts}
    seen = set()
    for entry in changes:
        qid = entry['source']['id']
        status = entry['status']
        if qid in seen or entry['source'] != pool.get(qid) or entry['previous'] != current.get(qid):
            raise ValueError('Duplicate or stale review for '+qid)
        seen.add(qid)
        if status == 'remove':
            if not entry['reason'].strip() or qid not in current:
                raise ValueError('Removal requires a published place and a reason')
            del current[qid]
        elif status == 'approved':
            place = pool[qid].copy()
            if qid in d.REVIEW['exclude']:
                raise ValueError('Editorial exclusion for '+qid)
            for field, limit in [('name', 60), ('kind', 42), ('text', 350)]:
                value = entry[field].strip()
                if not 0 < len(value) <= limit or re.search(r'[<>\x00-\x1f]', value):
                    raise ValueError('Invalid '+field+' for '+qid)
                place[field] = value
            current[qid] = place
        elif status not in ('fix', 'rejected'):
            raise ValueError('Unknown decision')
    result = list(current.values())
    if any(p.get('commercialUse') is not False for p in result):
        raise ValueError('Third-party photos are for free sightseeing only')
    if len(result) > 1000 or len({p['photo']['sha1'] for p in result}) != len(result):
        raise ValueError('Catalogue limit or duplicate photo')
    return result


def credits(places):
    lines = ['Sky Hunters · Atlas', 'Kopie WebP i miniatury po zmianie rozmiaru na wskazanych licencjach.',
             'Zgłoszenia i poprawki · https://devince.dev/contact']
    for place in places:
        photo = place['photo']
        author = photo['author']
        if 'authorSite' in photo:
            author += ' ('+photo['authorSite']+')'
        lines.extend(['', place['name']+' · https://www.wikidata.org/wiki/'+place['id'],
                      author+' · '+photo['file'],
                      'https://commons.wikimedia.org/wiki/File:'+quote(photo['file'], safe=''),
                      photo['license']+' · https://creativecommons.org/'+photo['licensePath']+'/'])
    return '\n'.join(lines)+'\n'


def check(photos, stage):
    expected = {p['file']: p for p in photos}
    if len(expected) != len(photos):
        raise ValueError('Duplicate Commons file')
    passed = d.check_sources(expected, stage)
    if len(passed) != len(expected):
        raise ValueError('Source or rights changed for '+', '.join(sorted(expected.keys() - passed.keys())))


def release(changes):
    live = read(PUBLIC/'index.json')
    places = decide(live, read(d.OUT/'index.json'), changes)
    previous = {p['photo']['sha1']: p['photo'] for p in live}
    modified = [p['photo'] for p in places if p not in live]
    if modified:
        check(modified, 'release')
    with TemporaryDirectory(dir=d.WORK) as temp:
        stage = Path(temp)
        for place in places:
            digest = place['photo']['sha1']
            if not re.fullmatch('[a-f0-9]{40}', digest):
                raise ValueError('Invalid filename')
            for suffix, width in [('.webp', 1280), ('-sm.webp', 420)]:
                name = digest+suffix
                src = (PUBLIC if digest in previous else d.OUT)/name
                if src.is_symlink() or src.stat().st_size > 8_000_000:
                    raise ValueError('Invalid image file')
                with Image.open(src, formats=['WEBP']) as image:
                    if image.width > width or image.height > width or image.is_animated or image.getexif():
                        raise ValueError('Unexpected photo dimensions or metadata')
                    image.load()
                (stage/name).write_bytes(src.read_bytes())
        d.save(stage/'index.json', places)
        (stage/'credits.txt').write_text(credits(places), encoding='utf8')
        for path in stage.glob('*.webp'):
            path.replace(PUBLIC/path.name)
        (stage/'credits.txt').replace(PUBLIC/'credits.txt')
        (stage/'index.json').replace(PUBLIC/'index.json')
        for digest in previous.keys() - {p['photo']['sha1'] for p in places}:
            if re.fullmatch('[a-f0-9]{40}', digest):
                for suffix in ['.webp', '-sm.webp']:
                    (PUBLIC/(digest+suffix)).unlink(missing_ok=True)
    print(len(places), 'places prepared locally,', len(modified), 'source records checked')


if __name__ == '__main__':
    import sys
    if len(sys.argv) != 2:
        raise SystemExit('Pass the review JSON exported by the local panel')
    if sys.argv[1] == '--audit':
        try:
            check([p['photo'] for p in read(PUBLIC/'index.json')], 'published')
        except ValueError as exc:
            raise SystemExit(str(exc)) from exc
    else:
        release(read(Path(sys.argv[1])))

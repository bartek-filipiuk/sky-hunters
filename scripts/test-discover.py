"""Offline checks for the photo import boundary."""
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from PIL import Image

import discover as d
import release_places as release


def metadata(artist='<b>Anna</b>', license='CC BY-SA 4.0', path='licenses/by-sa/4.0', restrictions=''):
    fields = dict(Artist=artist, LicenseShortName=license, Restrictions=restrictions,
                  LicenseUrl='https://creativecommons.org/'+path+'/')
    return {'extmetadata': {k: {'value': v} for k, v in fields.items()}}


assert d.credit(metadata())['author'] == 'Anna'
assert d.credit(metadata(license='CC0', path='publicdomain/zero/1.0'))
for author in ('', 'Unknown', 'Author assumed', 'a@example.org'):
    assert not d.credit(metadata(artist=author))
assert not d.credit(metadata(license='CC BY-NC 4.0', path='licenses/by-nc/4.0'))
assert not d.credit(metadata(path='licenses/by/4.0'))
assert not d.credit(metadata(restrictions='personality rights'))
assert d.locate({'coord': 'Point(17.02 51.1)'}) == {'lat': 51.1, 'lon': 17.02}
assert not d.locate({'coord': 'Point(0 0)'})
assert not d.locate({'coord': 'Point(... -5)'})
assert not d.in_area(d.locate({'coord': 'Point(25.97 48.7)'}), 'PL')

assert set(d.COUNTRIES) == set(d.WINDOWS)
assert len(d.COUNTRIES) == len({row[0] for row in d.COUNTRIES.values()})
for code, (_, _, _, _, lat, lon) in d.COUNTRIES.items():
    assert d.in_area(dict(lat=lat, lon=lon), code), code

data = BytesIO()
Image.new('RGB', (1600, 900)).save(data, 'JPEG')
source = 'https://upload.wikimedia.org/wikipedia/commons/thumb/test.jpg'
info = dict(sha1='a'*40, thumburl=source)
with TemporaryDirectory() as tmp, patch.object(d, 'OUT', Path(tmp)), patch.object(d, 'fetch', return_value=data.getvalue()) as fetch:
    for invalid in [dict(info, sha1='../escape'), dict(info, thumburl=source.replace('.org', '.org.invalid'))]:
        try:
            d.photo(invalid)
        except ValueError:
            continue
        raise AssertionError('Invalid photo accepted')
    d.photo(info)
    d.photo(info)
    fetch.assert_called_once_with(source, 'image/jpeg')
    (d.OUT / (info['sha1']+'-sm.webp')).write_bytes(b'broken')
    d.photo(info)
    assert fetch.call_count == 2
    for suffix, width in [('.webp', 1280), ('-sm.webp', 420)]:
        with Image.open(d.OUT / (info['sha1']+suffix)) as image:
            assert image.format == 'WEBP' and image.width == width
print('Discovery credits, coordinates, source restrictions, cache and image sizes OK')

draft = dict(id='Q987654321', name='Test', kind='Lake', text='First', photo=dict(sha1='a'*40))
approval = dict(source=draft, previous=None, status='approved', name='Lake', kind='Lake', text='Reviewed')
live = release.decide([], [draft], [approval])
assert live == [dict(draft, name='Lake', text='Reviewed')]
assert release.decide(live, [], [dict(source=live[0], previous=live[0], status='remove', reason='Withdrawn')]) == []
assert release.decide([], [draft], [dict(approval, status='rejected')]) == []
for invalid in [[approval, approval], [dict(approval, text='<script>')], [dict(approval, previous=draft)],
                [dict(approval, source=dict(draft, photo=dict(sha1='b'*40)))]]:
    try:
        release.decide([], [draft], invalid)
    except ValueError:
        continue
    raise AssertionError('Invalid review accepted')
catalogue = release.read(release.PUBLIC/'index.json')
assert release.credits(catalogue) == (release.PUBLIC/'credits.txt').read_text(encoding='utf8')
print('Editorial decisions, stale export rejection, withdrawal and published credits OK')

# Check the full release path with isolated public files and no network.
with TemporaryDirectory() as tmp, patch.object(d, 'WORK', Path(tmp)), patch.object(d, 'OUT', Path(tmp)/'drafts'), patch.object(release, 'PUBLIC', Path(tmp)/'live'):
    source_photo = dict(file='Test.jpg', sha1=info['sha1'], **d.credit(metadata()))
    item = dict(draft, photo=source_photo)
    d.save(d.OUT/'index.json', [item])
    d.save(release.PUBLIC/'index.json', [])
    action = dict(approval, source=item)
    with patch.object(d, 'fetch', return_value=data.getvalue()):
        d.photo(info)
    with patch.object(d, 'image_info', return_value={}):
        try:
            release.release([action])
        except ValueError as error:
            assert 'rights changed' in str(error)
        else:
            raise AssertionError('Missing rights accepted')
    assert release.read(release.PUBLIC/'index.json') == []
    with patch.object(d, 'image_info', return_value={'Test.jpg': dict(info, **metadata())}):
        release.release([action])
    approved = release.read(release.PUBLIC/'index.json')
    assert len(approved) == 1 and len(list(release.PUBLIC.glob('*.webp'))) == 2
    release.release([dict(source=item, previous=approved[0], reason='Withdrawn', status='remove')])
    assert release.read(release.PUBLIC/'index.json') == [] and not list(release.PUBLIC.glob('*.webp'))
print('Missing rights blocked, release and rollback to empty catalogue OK')

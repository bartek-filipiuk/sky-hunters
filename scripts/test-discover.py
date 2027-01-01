"""Offline checks for the photo import boundary."""
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from PIL import Image

import discover as d
import release_places as release


def metadata(artist='<b>Anna</b>', license='CC BY-SA 4.0', path='licenses/by-sa/4.0', **extra):
    zero = license == 'CC0'
    fields = dict(Artist=artist, LicenseShortName=license, Restrictions='', Credit='Own work',
                  Categories='Mountains', License=license.lower().replace(' ', '-'),
                  AttributionRequired='false' if zero else 'true', LicenseUrl='https://creativecommons.org/'+path+'/')
    fields.update(extra)
    return dict(extmetadata={k: {'value': v} for k, v in fields.items()}, sha1='a'*40, revision=10,
                timestamp='2020-06-05T00:00:00Z', mediaId='M1', width=1600, height=900, mime='image/jpeg',
                thumburl='https://upload.wikimedia.org/wikipedia/commons/thumb/test.jpg',
                claims=dict(P275=[d.LICENCES.get(license)], P6216=['Q88088423' if zero else 'Q50423863']))


assert d.credit(metadata())[0]['author'] == 'Anna'
assert d.credit(metadata(license='CC0', path='publicdomain/zero/1.0'))[0]
for author in ('', 'Unknown', 'Author assumed', 'Agency (Photographer name)', 'a@example.org'):
    assert d.credit(metadata(artist=author)) == (None, 'unclear_author')
for denied in [metadata(license='CC BY-NC 4.0', path='licenses/by-nc/4.0'), metadata(path='licenses/by/4.0'),
               metadata(Restrictions='personality rights'), metadata(Credit=''), metadata(Credit='external site'),
               metadata(Categories='Waterfalls|Deletion requests June 2026'), metadata(AttributionRequired='false'),
               metadata(LicenseUrl='https://creativecommons.org.invalid/licenses/by-sa/4.0'),
               dict(metadata(), claims={}), dict(metadata(), revision=0), dict(metadata(), sha1='../escape'),
               metadata(artist='Agency/Photographer', Attribution='Agency')]:
    assert not d.credit(denied)[0]
reviewed = dict(metadata('ESO/José Francisco Salgado', 'CC BY 4.0', 'licenses/by/4.0', Attribution='ESO'),
                sha1='a112e77c53406122f53a5f2fe34908513ed81305', revision=1010259308)
assert d.credit(reviewed)[0]['authorSite'] == 'josefrancisco.org'
assert d.credit(dict(reviewed, revision=11)) == (None, 'review_outdated')

# A second search must recheck the same file even when the WebP pair is cached.
row = dict(image='Test.jpg', place='Q123', placeLabel='Test', type='Q8502', links='5', coord='Point(17 51)')
with TemporaryDirectory() as tmp, patch.object(d, 'WORK', Path(tmp)), patch.object(d, 'OUT', Path(tmp)/'preview'), \
        patch.object(d, 'candidates', return_value=[row]), patch.object(d, 'enrich'), patch.object(d, 'photo') as download, \
        patch.object(d, 'alternatives', return_value=[]) as alternatives:
    conflict = metadata()
    conflict['claims']['P275'] = ['Q20007257']
    with patch.object(d, 'image_info', side_effect=[{'Test.jpg': metadata()}, {'Test.jpg': conflict}]) as check:
        assert len(d.batch('PL', 1, set())) == 1
        assert d.batch('PL', 1, set()) == []
        assert check.call_count == 2 and download.call_count == 1
    reports = sorted((d.WORK/'rights').glob('*.json'))
    assert len(reports) == 2 and release.read(reports[1])['files'][0]['reason'] == 'structured_rights_mismatch'
    assert release.read(reports[0])['files'][0]['permalink'].endswith('oldid=10')
    alternatives.return_value = [dict(row, image='Other.jpg'), dict(row, image='Denied.jpg')]
    with patch.object(d, 'image_info', side_effect=[{'Test.jpg': conflict},
                                                  {'Other.jpg': metadata(), 'Denied.jpg': conflict}]):
        fallback = d.batch('PL', 1, set())
        assert len(fallback) == 1 and fallback[0]['photo']['file'] == 'Other.jpg'
        assert fallback[0]['commercialUse'] is False and download.call_count == 2
    assert alternatives.call_args.args[0] == {'Q123': row}
    good = metadata(Categories='Quality images of Poland')
    assert d.photo_rank(row, {'Test.jpg': (None, good)}) > d.photo_rank(row, {'Test.jpg': (None, metadata())})
print('Fresh search, provenance, revision and pre-download rights checks OK')

with TemporaryDirectory() as tmp, patch.object(d, 'OUT', Path(tmp)), \
        patch('sys.argv', ['discover.py', '--append', '--country', 'PL', '--limit', '1']):
    original = dict(fallback[0], id='Q111', photo=dict(sha1='b'*40))
    d.save(d.OUT/'index.json', [original])
    with patch.object(d, 'batch', side_effect=[fallback, []]) as batch:
        d.main()
        try:
            d.main()
        except SystemExit as exc:
            assert 'Incomplete batch' in str(exc)
        else:
            raise AssertionError('Incomplete batch replaced preview')
        assert {'Q111', 'Q123', 'b'*40, 'a'*40} <= batch.call_args.args[2]
    assert release.read(d.OUT/'index.json') == [original, *fallback]
print('Incremental preview and incomplete rerun OK')

assert d.locate({'coord': 'Point(17.02 51.1)'}) == {'lat': 51.1, 'lon': 17.02}
assert not d.locate({'coord': 'Point(0 0)'})
assert not d.locate({'coord': 'Point(... -5)'})
assert not d.in_area(d.locate({'coord': 'Point(25.97 48.7)'}), 'PL')

assert d.in_area(dict(lat=-17, lon=-179), 'FJ')
assert not d.in_area(dict(lat=-17, lon=0), 'FJ')
assert set(d.COUNTRIES) == set(d.WINDOWS)
assert len(d.COUNTRIES) == len({row[0] for row in d.COUNTRIES.values()})
for code, (_, _, _, _, lat, lon) in d.COUNTRIES.items():
    assert d.in_area(dict(lat=lat, lon=lon), code), code

data = BytesIO()
Image.new('RGB', (1600, 900)).save(data, 'JPEG')
info = metadata()
source = info['thumburl']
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

draft = dict(id='Q987654321', commercialUse=False, name='Test', kind='Lake', text='First', photo=dict(sha1='a'*40))
approval = dict(source=draft, previous=None, status='approved', name='Lake', kind='Lake', text='Reviewed')
for flag in (True, None, 0, 'false'):
    try:
        release.decide([dict(draft, commercialUse=flag)], [], [])
    except ValueError as exc:
        assert 'sightseeing' in str(exc)
    else:
        raise AssertionError('Invalid commercial use policy')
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
    source_photo = dict(file='Test.jpg', sha1=info['sha1'], **d.credit(info)[0])
    item = dict(draft, photo=source_photo)
    d.save(d.OUT/'index.json', [item])
    d.save(release.PUBLIC/'index.json', [])
    action = dict(approval, source=item)
    with patch.object(d, 'fetch', return_value=data.getvalue()):
        d.photo(info)
    for changed in [{}, {'Test.jpg': dict(info, sha1='b'*40)}, {'Test.jpg': metadata(artist='Eva')}]:
        with patch.object(d, 'image_info', return_value=changed):
            try:
                release.release([action])
            except ValueError as error:
                assert 'rights changed' in str(error)
            else:
                raise AssertionError('Changed or missing source accepted')
    with patch.object(d, 'fetch', side_effect=TimeoutError):
        try:
            release.release([action])
        except TimeoutError:
            pass
        else:
            raise AssertionError('Release without a live source check')
    assert release.read(release.PUBLIC/'index.json') == [] and not list(release.PUBLIC.glob('*.webp'))
    with patch.object(d, 'image_info', return_value={'Test.jpg': info}):
        release.release([action])
    approved = release.read(release.PUBLIC/'index.json')
    assert len(approved) == 1 and len(list(release.PUBLIC.glob('*.webp'))) == 2
    release.release([dict(source=item, previous=approved[0], reason='Withdrawn', status='remove')])
    assert release.read(release.PUBLIC/'index.json') == [] and not list(release.PUBLIC.glob('*.webp'))
print('Missing or changed rights and network outage blocked, release and rollback OK')

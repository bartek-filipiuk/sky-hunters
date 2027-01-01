"""Build a local, unapproved World Atlas batch from Wikidata and Commons."""
import argparse
from collections import Counter, defaultdict
from datetime import datetime, timezone
from html.parser import HTMLParser
from io import BytesIO
import json
import math
from pathlib import Path
import re
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote, unquote, urlencode, urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / '.work' / 'places'
CACHE = WORK / 'cache'
OUT = WORK / 'preview'
REVIEW = json.loads(Path(__file__).with_name('places-review.json').read_text(encoding='utf8'))
COUNTRIES = {
    'IS': ('Q189', 'Islandia', 'Europa', 'Reykjavíku', 64.15, -21.94),
    'JP': ('Q17', 'Japonia', 'Azja', 'Tokio', 35.68, 139.69),
    'PL': ('Q36', 'Polska', 'Europa', 'Warszawy', 52.23, 21.01),
    'NZ': ('Q664', 'Nowa Zelandia', 'Oceania', 'Wellington', -41.29, 174.78),
    'BR': ('Q155', 'Brazylia', 'Ameryka Południowa', 'Brasílii', -15.79, -47.88),
    'CA': ('Q16', 'Kanada', 'Ameryka Północna', 'Ottawy', 45.42, -75.7),
    'ZA': ('Q258', 'RPA', 'Afryka', 'Pretorii', -25.75, 28.19),
    'IT': ('Q38', 'Włochy', 'Europa', 'Rzymu', 41.9, 12.5),
    'AU': ('Q408', 'Australia', 'Oceania', 'Canberry', -35.28, 149.13),
    'CL': ('Q298', 'Chile', 'Ameryka Południowa', 'Santiago', -33.45, -70.67),
    'US': ('Q30', 'Stany Zjednoczone', 'Ameryka Północna', 'Waszyngtonu', 38.9, -77.04),
    'KE': ('Q114', 'Kenia', 'Afryka', 'Nairobi', -1.29, 36.82),
    'IN': ('Q668', 'Indie', 'Azja', 'Nowego Delhi', 28.61, 77.21),
    'MX': ('Q96', 'Meksyk', 'Ameryka Północna', 'miasta Meksyk', 19.43, -99.13),
    'ID': ('Q252', 'Indonezja', 'Azja', 'Dżakarty', -6.2, 106.82),
    'PE': ('Q419', 'Peru', 'Ameryka Południowa', 'Limy', -12.05, -77.04),
    'MA': ('Q1028', 'Maroko', 'Afryka', 'Rabatu', 34.02, -6.84),
    'CN': ('Q148', 'Chiny', 'Azja', 'Pekinu', 39.9, 116.4),
    'NO': ('Q20', 'Norwegia', 'Europa', 'Oslo', 59.91, 10.75),
    'AR': ('Q414', 'Argentyna', 'Ameryka Południowa', 'Buenos Aires', -34.6, -58.38),
    'TZ': ('Q924', 'Tanzania', 'Afryka', 'Dodomy', -6.16, 35.75),
    'PH': ('Q928', 'Filipiny', 'Azja', 'Manili', 14.6, 120.98),
    'TR': ('Q43', 'Turcja', 'Azja', 'Ankary', 39.93, 32.86),
    'CO': ('Q739', 'Kolumbia', 'Ameryka Południowa', 'Bogoty', 4.71, -74.07),
    'TH': ('Q869', 'Tajlandia', 'Azja', 'Bangkoku', 13.76, 100.5),
    'MG': ('Q1019', 'Madagaskar', 'Afryka', 'Antananarywy', -18.88, 47.51),
    'ES': ('Q29', 'Hiszpania', 'Europa', 'Madrytu', 40.42, -3.7),
    'VN': ('Q881', 'Wietnam', 'Azja', 'Hanoi', 21.03, 105.85),
    'ET': ('Q115', 'Etiopia', 'Afryka', 'Addis Abeby', 9.03, 38.74),
    'KZ': ('Q232', 'Kazachstan', 'Azja', 'Astany', 51.17, 71.43),
    'CR': ('Q800', 'Kostaryka', 'Ameryka Północna', 'San José', 9.93, -84.08),
    'GT': ('Q774', 'Gwatemala', 'Ameryka Północna', 'miasta Gwatemala', 14.63, -90.5),
    'PA': ('Q804', 'Panama', 'Ameryka Północna', 'miasta Panama', 8.98, -79.52),
    'CU': ('Q241', 'Kuba', 'Ameryka Północna', 'Hawany', 23.13, -82.38),
    'EC': ('Q736', 'Ekwador', 'Ameryka Południowa', 'Quito', -0.18, -78.47),
    'BO': ('Q750', 'Boliwia', 'Ameryka Południowa', 'Sucre', -19.04, -65.26),
    'EG': ('Q79', 'Egipt', 'Afryka', 'Kairu', 30.04, 31.24),
    'NA': ('Q1030', 'Namibia', 'Afryka', 'Windhuku', -22.56, 17.08),
    'BW': ('Q963', 'Botswana', 'Afryka', 'Gaborone', -24.65, 25.91),
    'UG': ('Q1036', 'Uganda', 'Afryka', 'Kampali', 0.35, 32.58),
    'GH': ('Q117', 'Ghana', 'Afryka', 'Akry', 5.56, -0.2),
    'SN': ('Q1041', 'Senegal', 'Afryka', 'Dakaru', 14.72, -17.47),
    'NP': ('Q837', 'Nepal', 'Azja', 'Katmandu', 27.72, 85.32),
    'BT': ('Q917', 'Bhutan', 'Azja', 'Thimphu', 27.47, 89.64),
    'KR': ('Q884', 'Korea Południowa', 'Azja', 'Seulu', 37.57, 126.98),
    'MY': ('Q833', 'Malezja', 'Azja', 'Kuala Lumpur', 3.14, 101.69),
    'LK': ('Q854', 'Sri Lanka', 'Azja', 'Sri Dźajawardanapury Kotte', 6.9, 79.92),
    'JO': ('Q810', 'Jordania', 'Azja', 'Ammanu', 31.95, 35.93),
    'OM': ('Q842', 'Oman', 'Azja', 'Maskatu', 23.59, 58.41),
    'FJ': ('Q712', 'Fidżi', 'Oceania', 'Suvy', -18.14, 178.44),
    'WS': ('Q683', 'Samoa', 'Oceania', 'Apii', -13.83, -171.75),
    'VU': ('Q686', 'Vanuatu', 'Oceania', 'Port Vila', -17.74, 168.32),
    'FR': ('Q142', 'Francja', 'Europa', 'Paryża', 48.86, 2.35),
    'DE': ('Q183', 'Niemcy', 'Europa', 'Berlina', 52.52, 13.4),
    'AT': ('Q40', 'Austria', 'Europa', 'Wiednia', 48.21, 16.37),
    'CH': ('Q39', 'Szwajcaria', 'Europa', 'Berna', 46.95, 7.45),
    'CZ': ('Q213', 'Czechy', 'Europa', 'Pragi', 50.08, 14.44),
    'SK': ('Q214', 'Słowacja', 'Europa', 'Bratysławy', 48.15, 17.11),
    'GR': ('Q41', 'Grecja', 'Europa', 'Aten', 37.98, 23.73),
    'PT': ('Q45', 'Portugalia', 'Europa', 'Lizbony', 38.72, -9.14),
}
# Commons structured data, P275 (licence) and P6216 (copyright status).
LICENCES = {
    'CC BY 2.0': 'Q19125117', 'CC BY 2.5': 'Q18810333', 'CC BY 3.0': 'Q14947546', 'CC BY 4.0': 'Q20007257',
    'CC BY-SA 2.0': 'Q19068220', 'CC BY-SA 2.5': 'Q19113751', 'CC BY-SA 3.0': 'Q14946043', 'CC BY-SA 4.0': 'Q18199165',
    'CC0': 'Q6938433',
}
PILOT = 'IS JP PL NZ BR CA ZA IT AU CL'.split()
KINDS = {'Q34038': 'Wodospad', 'Q8502': 'Góra', 'Q23397': 'Jezioro', 'Q8072': 'Wulkan',
         'Q23413': 'Zamek', 'Q39715': 'Latarnia morska', 'Q46169': 'Park narodowy',
         'Q23442': 'Wyspa', 'Q35509': 'Jaskinia', 'Q35666': 'Lodowiec',
         'Q40080': 'Plaża', 'Q39594': 'Zatoka', 'Q839954': 'Stanowisko archeologiczne',
         'Q150784': 'Kanion', 'Q8514': 'Pustynia', 'Q473972': 'Obszar chroniony',
         'Q43197': 'Delta rzeki', 'Q1714375': 'Rezerwat', 'Q179049': 'Rezerwat przyrody',
         'Q3042249': 'Dzong', 'Q44613': 'Klasztor', 'Q39816': 'Dolina', 'Q185113': 'Przylądek',
         'Q1161185': 'Wyspa wulkaniczna', 'Q1688297': 'Zamek pustynny', 'Q188025': 'Jezioro słone'}


# Coarse pilot windows reject geographic outliers, not border disputes.
WINDOWS = {
    'IS': (63, 67, -25, -13), 'JP': (24, 46, 122, 146), 'PL': (49, 55, 14, 24.2),
    'NZ': (-48, -34, 166, 179), 'BR': (-34, 5.4, -74, -34), 'CA': (41, 84, -141, -52),
    'ZA': (-35, -22, 16, 33), 'IT': (35, 47.2, 6, 19), 'AU': (-44, -10, 112, 154),
    'CL': (-56, -17, -76, -66),
    'US': (18, 72, -179, -66),
    'KE': (-4.8, 5.1, 33.8, 42),
    'IN': (6, 36, 68, 97.5),
    'MX': (14.4, 32.8, -118.5, -86.5),
    'ID': (-11.2, 6.1, 94.9, 141.2),
    'PE': (-18.4, 0, -81.4, -68.5),
    'MA': (27.7, 36, -13.3, -1),
    'CN': (18, 53.6, 73.5, 135.2),
    'NO': (57.9, 71.3, 4, 31.2),
    'AR': (-55.2, -21.7, -73.6, -53.6),
    'TZ': (-11.8, -0.9, 29.3, 40.5),
    'PH': (4.5, 21.2, 116.8, 127),
    'TR': (35.8, 42.2, 26, 44.9),
    'CO': (-4.3, 12.6, -79.2, -66.8),
    'TH': (5.5, 20.5, 97.3, 105.7),
    'MG': (-25.7, -11.9, 43.1, 50.6),
    'ES': (36, 43.9, -9.4, 4.4),
    'VN': (8.3, 23.5, 102, 109.6),
    'ET': (3.3, 14.9, 32.9, 48.1),
    'KZ': (40.5, 55.5, 46.4, 87.4),
    'CR': (8, 11.3, -86, -82.5),
    'GT': (13.7, 17.9, -92.3, -88.1),
    'PA': (7.1, 9.7, -83.1, -77.1),
    'CU': (19.7, 23.4, -85, -74),
    'EC': (-5.1, 1.8, -92, -75),
    'BO': (-23, -9.6, -69.7, -57.4),
    'EG': (21.9, 31.8, 24.6, 36.9),
    'NA': (-29, -16.9, 11.6, 25.3),
    'BW': (-26.91, -17.7, 19.9, 29.4),
    'UG': (-1.5, 4.3, 29.5, 35.1),
    'GH': (4.7, 11.2, -3.3, 1.3),
    'SN': (12.3, 16.7, -17.6, -11.3),
    'NP': (26.3, 30.5, 80, 88.3),
    'BT': (26.6, 28.4, 88.7, 92.2),
    'KR': (33, 38.7, 124.5, 132),
    'MY': (0.8, 7.4, 99.5, 119.4),
    'LK': (5.9, 10, 79.5, 82),
    'JO': (29.1, 33.4, 34.9, 39.4),
    'OM': (16.6, 26.5, 51.8, 60),
    'FJ': (-21, -12, 176, -178),
    'WS': (-14.1, -13.3, -172.9, -171.3),
    'VU': (-20.4, -13, 166.4, 170.3),
    'FR': (41.3, 51.2, -5.2, 9.6),
    'DE': (47.2, 55.1, 5.8, 15.1),
    'AT': (46.3, 49.1, 9.5, 17.2),
    'CH': (45.8, 47.9, 5.9, 10.5),
    'CZ': (48.5, 51.1, 12, 18.9),
    'SK': (47.7, 49.7, 16.8, 22.6),
    'GR': (34.7, 41.8, 19.3, 29.7),
    'PT': (30, 42.2, -31.4, -6.1),
}


def in_area(point, code):
    south, north, west, east = WINDOWS[code]
    lon = point['lon']
    inside = west <= lon <= east if west <= east else lon >= west or lon <= east
    return south <= point['lat'] <= north and inside


def measurements(records):
    # Only use preferred or normal statements with explicit units.
    ids = ' '.join('wd:'+p['id'] for p in records)
    query = """SELECT ?place ?elevation ?height ?area WHERE {
 VALUES ?place { %s }
 OPTIONAL { ?place p:P2044 ?s . ?s a wikibase:BestRank; psv:P2044 ?e .
            ?e wikibase:quantityUnit wd:Q11573; wikibase:quantityAmount ?elevation }
 OPTIONAL { ?place p:P2048 ?t . ?t a wikibase:BestRank; psv:P2048 ?h .
            ?h wikibase:quantityUnit wd:Q11573; wikibase:quantityAmount ?height }
 OPTIONAL { ?place p:P2046 ?v . ?v a wikibase:BestRank; psv:P2046 ?a .
            ?a wikibase:quantityUnit wd:Q712226; wikibase:quantityAmount ?area }
}""" % ids
    url = 'https://query.wikidata.org/sparql?' + urlencode(dict(format='json', query=query))
    values = defaultdict(lambda: defaultdict(set))
    for row in json.loads(fetch(url))['results']['bindings']:
        qid = row.pop('place')['value'].split('/')[-1]
        for field, cell in row.items():
            values[qid][field].add(float(cell['value']))
    return {p['id']: {k: min(v) for k,v in values[p['id']].items() if len(v)==1} for p in records}


def enrich(records, code):
    path = CACHE / (code+'-facts.json')
    facts = json.loads(path.read_text(encoding='utf8')) if path.exists() else {}
    new = [r for r in records if r['id'] not in facts]
    for i in range(0, len(new), 30):
        facts.update(measurements(new[i:i+30]))
        save(path, facts)
    for place in records:
        data = facts[place['id']]
        kind = place['kind']
        if kind in ('Góra','Wulkan') and 0 < data.get('elevation', 0) < 9000:
            place['text'] += f" Szczyt sięga {round(data['elevation'])} m n.p.m."
        elif kind in ('Wodospad','Latarnia morska') and 1 <= data.get('height', 0) <= 1000:
            place['text'] += f" Wysokość wynosi {round(data['height'])} m."
        elif kind in ('Wyspa','Jezioro','Lodowiec','Park narodowy') and 0.1 <= data.get('area', 0) < 1_000_000:
            area = str(round(data['area'])) if data['area']>=10 else f"{data['area']:.1f}".replace('.', ',')
            place['text'] += f' Powierzchnia to około {area} km².'


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix('.tmp')
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf8')
    temp.replace(path)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


opener = build_opener(NoRedirect)
last_request = 0


def fetch(url, mime='application/json'):
    global last_request
    for attempt in range(3):
        time.sleep(max(0, last_request + 1 - time.monotonic()))
        last_request = time.monotonic()
        req = Request(url, headers={'User-Agent': 'SkyHunters/0.1 (https://devince.dev/contact; photo atlas pilot)'})
        try:
            with opener.open(req, timeout=40) as res:
                if res.headers.get_content_type() not in (mime, 'application/sparql-results+json' if mime=='application/json' else mime):
                    raise ValueError('Unexpected response type')
                data = res.read(8000001)
                if len(data) > 8000000:
                    raise ValueError('Response too large')
                return data
        except HTTPError as exc:
            if exc.code not in (429, 502, 503, 504) or attempt == 2:
                raise
            delay = exc.headers.get('Retry-After', '')
            time.sleep(int(delay) if delay.isdigit() else 10 * (attempt+1))
        except (URLError, TimeoutError):
            if attempt == 2:
                raise
            time.sleep(3 * (attempt+1))


def candidates(code):
    path = CACHE / (code+'.json')
    if path.exists():
        return json.loads(path.read_text(encoding='utf8'))
    # Bound joins on large countries by starting with rarer landscape types.
    large = code in ('US', 'IN', 'CN', 'FR', 'DE')
    kinds = ('Q46169', 'Q34038', 'Q8072', 'Q39715', 'Q35509') if large else KINDS
    hint = 'hint:Query hint:optimizer "None".' if large else ''
    query = """SELECT ?place ?placeLabel ?image ?coord ?type ?links ?description WHERE {
 { SELECT ?place ?image ?coord ?type ?links WHERE {
 %s
 VALUES ?type {%s}
 ?place wdt:P31 ?type; wdt:P17 wd:%s; wdt:P625 ?coord; wdt:P18 ?image; wikibase:sitelinks ?links.
 FILTER(?links>=2)
 } ORDER BY DESC(?links) LIMIT %d }
 OPTIONAL { ?place schema:description ?description FILTER(LANG(?description)="pl") }
 SERVICE wikibase:label { bd:serviceParam wikibase:language "pl,en". }
}""" % (hint, ' '.join('wd:'+k for k in kinds), COUNTRIES[code][0], 240 if code in PILOT else 80)
    url = 'https://query.wikidata.org/sparql?' + urlencode(dict(format='json', query=query))
    results = json.loads(fetch(url))['results']['bindings']
    rows = [{k: v['value'] for k, v in row.items()} for row in results]
    if not rows:
        raise ValueError('No candidates for '+code)
    save(path, rows)
    return rows


def filename(row):
    original = unquote(row['image'].split('/')[-1]).replace('_', ' ')
    return REVIEW['photos'].get(row['place'].split('/')[-1], original)


def image_info(titles):
    pages = {}
    for i in range(0, len(titles), 40):
        names = titles[i:i+40]
        args = dict(format='json', action='query', prop='info|imageinfo',
                    titles='|'.join('File:'+t for t in names), iiurlwidth=1280,
                    iiprop='url|size|sha1|mime|timestamp|extmetadata',
                    iiextmetadatafilter='Artist|Attribution|LicenseShortName|LicenseUrl|Restrictions|License|Credit|Categories|AttributionRequired')
        url = 'https://commons.wikimedia.org/w/api.php?' + urlencode(args)
        response = json.loads(fetch(url))
        files = {'M'+str(p['pageid']): p for p in response['query']['pages'].values()
                 if p.get('imageinfo') and 'lastrevid' in p}
        if not files:
            continue
        args = dict(format='json', action='wbgetentities', props='claims', ids='|'.join(files))
        entities = json.loads(fetch('https://commons.wikimedia.org/w/api.php?'+urlencode(args)))['entities']
        for mid, page in files.items():
            statements = entities.get(mid, {}).get('statements', {})
            claims = {key: [row['mainsnak'].get('datavalue', {}).get('value', {}).get('id')
                            for row in statements.get(key, []) if row['rank'] != 'deprecated']
                      for key in ('P275', 'P6216')}
            pages[page['title'][5:]] = dict(page['imageinfo'][0], revision=page['lastrevid'],
                                             mediaId=mid, claims=claims)
    return pages


class PlainText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, text):
        self.parts.append(text)


def plain(html):
    parser = PlainText()
    parser.feed(html)
    parser.close()
    return ' '.join(' '.join(parser.parts).split())


def credit(info):
    meta = info.get('extmetadata', {})

    def field(key):
        return plain(meta.get(key, {}).get('value', ''))

    if not info:
        return None, 'missing_file'
    if (not re.fullmatch('[a-f0-9]{40}', info.get('sha1', '')) or not info.get('timestamp')
            or not info.get('revision') or not info.get('mediaId')):
        return None, 'missing_revision'
    categories = field('Categories')
    if meta.get('Restrictions', {}).get('value') != '' or not categories:
        return None, 'restrictions'
    if re.search(r'deletion request|nominated for deletion|speedy deletion|copyright violation|copyvio|'
                 r'disputed|no (?:permission|source|license)|missing (?:permission|source|license)|'
                 r'permission (?:pending|missing)|(?:license|licence) review (?:needed|failed)|'
                 r'personality rights|trademark|non-commercial|fair use', categories, re.I):
        return None, 'commons_warning'
    artist = field('Artist')
    author = field('Attribution') or artist
    author = author.removesuffix(' This file was uploaded with Commonist .')
    if not artist or not author or len(author) > 160 or re.search('unknown|anonymous|assumed|machine-readable|photographer name|your name|@', author, re.I):
        return None, 'unclear_author'
    name = field('LicenseShortName')
    if name not in LICENCES:
        return None, 'unsupported_license'
    zero = name == 'CC0'
    path = 'publicdomain/zero/1.0' if zero else 'licenses/'+name[3:].lower().replace(' ', '/')
    if (field('License') != name.lower().replace(' ', '-') or
            field('AttributionRequired') != ('false' if zero else 'true') or
            not re.fullmatch(r'https?://creativecommons\.org/'+re.escape(path)+r'(?:/(?:deed\.[a-z-]+)?)?', field('LicenseUrl'))):
        return None, 'license_mismatch'
    claims = info.get('claims', {})
    if LICENCES[name] not in claims.get('P275', []) or claims.get('P6216') != ['Q88088423' if zero else 'Q50423863']:
        return None, 'structured_rights_mismatch'
    source = field('Credit')
    if not source or re.search(r'unknown|assumed|machine-readable|no source', source, re.I):
        return None, 'missing_source'
    attribution = dict(author=author, license=name, licensePath=path)
    reviewed = REVIEW['sources'].get(info['sha1'])
    if reviewed:
        if (info['revision'] != reviewed['revision'] or name != reviewed['license'] or
                artist != reviewed['artist'] or author != reviewed.get('attribution', artist)):
            return None, 'review_outdated'
        if 'site' in reviewed:
            attribution.update(author=artist, authorSite=reviewed['site'])
        return attribution, 'source_reviewed'
    if artist.startswith(author+'/') or artist.startswith(author+' /'):
        return None, 'incomplete_credit'
    if re.match(r'own work\b', source, re.I) or 'Self-published work' in categories.split('|'):
        return attribution, 'self_published'
    if re.search(r'(?:^|\|)(?:Items with VRTS permission confirmed|Flickr images verified by UploadWizard|'
                 r'Flickr images uploaded by Flickr upload bot|(?:Flickr|Panoramio) images reviewed by [^|]+)(?:\||$)', categories):
        return attribution, 'commons_provenance'
    return None, 'check_original_source'


def check_sources(expected, stage):
    files = sorted(expected)
    pages = image_info(files)
    checked = datetime.now(timezone.utc)
    report = []
    accepted = {}
    for file in files:
        info = pages.get(file, {})
        attribution, reason = credit(info)
        photo = dict(file=file, sha1=info['sha1'], **attribution) if attribution else None
        if photo and expected[file] is not None and photo != expected[file]:
            photo, reason = None, 'source_or_credit_changed'
        if photo:
            accepted[file] = (photo, info)
        evidence = {k: info[k] for k in ('sha1', 'timestamp', 'mediaId', 'revision', 'claims') if k in info}
        if reason == 'source_reviewed':
            evidence['source'] = REVIEW['sources'][info['sha1']]['source']
        if 'revision' in evidence:
            evidence['permalink'] = 'https://commons.wikimedia.org/w/index.php?oldid='+str(info['revision'])
        report.append(dict(file=file, url='https://commons.wikimedia.org/wiki/File:'+quote(file, safe=''),
                           passed=bool(photo), reason=reason, credit=attribution, **evidence))
    path = WORK/'rights'/f"{checked:%Y%m%dT%H%M%S%fZ}-{stage}.json"
    save(path, dict(checkedAt=checked.isoformat(), files=report))
    held = Counter(row['reason'] for row in report if not row['passed'])
    print(stage, len(accepted), 'passed,', sum(held.values()), 'held', dict(held), path, flush=True)
    return accepted


def locate(row):
    coord = re.fullmatch(r'Point\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\)', row['coord'])
    if coord:
        lon, lat = map(float, coord.groups())
        if -85 <= lat <= 85 and -180 <= lon <= 180 and (lat or lon):
            return dict(lat=round(lat, 6), lon=round(lon, 6))


def describe(row, kind, point, country):
    _, _, _, city, lat, lon = country
    a, b, diff = map(math.radians, [lat, point['lat'], point['lon']-lon])
    distance = round(6371 * math.acos(min(1, max(-1, math.sin(a)*math.sin(b) +
                                                math.cos(a)*math.cos(b)*math.cos(diff)))))
    bearing = math.atan2(math.sin(diff)*math.cos(b), math.cos(a)*math.sin(b) -
                         math.sin(a)*math.cos(b)*math.cos(diff))
    directions = ['północ', 'północny wschód', 'wschód', 'południowy wschód',
                  'południe', 'południowy zachód', 'zachód', 'północny zachód']
    direction = directions[round(bearing * 4 / math.pi) % 8]
    fact = row.get('description', '').strip().rstrip('.')
    if not 10 <= len(fact) <= 180:
        fact = kind
    fact = fact[:1].upper() + fact[1:]
    return f'{fact}, około {distance} km na {direction} od {city} w linii prostej.' if distance else fact+'.'


def photo_rank(row, pages):
    _, info = pages.get(filename(row), (None, {}))
    categories = info.get('extmetadata', {}).get('Categories', {}).get('value', '').split('|')
    quality = any(c.startswith(('Featured pictures', 'Quality images', 'Valued images')) for c in categories)
    return int(row['links']) ** 0.5 + 4 * quality + min(info.get('width', 0), 4000) / 2000


def alternatives(rows):
    # Commons categories can include unrelated scenes. All substitutions still need visual review.
    args = dict(format='json', action='wbgetentities', props='sitelinks', sitefilter='commonswiki',
                ids='|'.join(rows))
    entities = json.loads(fetch('https://www.wikidata.org/w/api.php?'+urlencode(args)))['entities']
    for qid, row in rows.items():
        category = entities.get(qid, {}).get('sitelinks', {}).get('commonswiki', {}).get('title', '')
        if not category.startswith('Category:'):
            continue
        args = dict(format='json', action='query', list='categorymembers', cmtitle=category,
                    cmtype='file', cmlimit=15)
        members = json.loads(fetch('https://commons.wikimedia.org/w/api.php?'+urlencode(args)))['query']['categorymembers']
        for member in members:
            title = member['title']
            if title.startswith('File:') and title.lower().endswith(('.jpg', '.jpeg')):
                yield dict(row, image=quote(title[5:], safe=''))


def shortlist(code):
    country = COUNTRIES[code]
    rows = candidates(code)
    pages = check_sources(dict.fromkeys(filename(row) for row in rows), code)
    pool = defaultdict(list)
    excluded = Counter()
    seen = set()
    retry = {}
    ranked_rows = sorted(rows, key=lambda r: photo_rank(r, pages), reverse=True)

    def add(row):
        qid = row['place'].split('/')[-1]
        name = row['placeLabel']
        kind = KINDS[row['type'].split('/')[-1]]
        file = filename(row)
        point = locate(row)
        if not point or not in_area(point, code) or not re.fullmatch('Q[1-9][0-9]+', qid) or name == qid or len(name)>52:
            excluded['location_or_label'] += 1
            return
        if qid in REVIEW['exclude']:
            excluded['editorial'] += 1
            return
        if qid in seen or name in ('Ślęża','Kirkjufell','Fudżi','Mount Fuji'):
            excluded['duplicate'] += 1
            return
        if qid not in REVIEW['photos']:
            retry.setdefault(qid, row)
        if file not in pages:
            excluded['rights_review'] += 1
            return
        photo_record, info = pages[file]
        if (info.get('mime') != 'image/jpeg' or info['width'] < 1600 or info['height'] <= 0 or
                not 1.08 <= info['width']/info['height'] <= 2.8 or not info.get('thumburl')):
            excluded['format_or_size'] += 1
            return
        retry.pop(qid, None)
        seen.add(qid)
        place = dict(id=qid, commercialUse=False, name=name, country=country[1], continent=country[2],
                     kind=kind, point=point, text=describe(row, kind, point, country),
                     photo=photo_record)
        pool[kind].append((place, info))

    for row in ranked_rows:
        add(row)
    if retry:
        # Bound extra metadata requests per country, even if all primary sources failed.
        fallback = [r for r in alternatives(dict(list(retry.items())[:3])) if filename(r) not in pages]
        if fallback:
            pages.update(check_sources(dict.fromkeys(filename(r) for r in fallback), code+'-alternatives'))
            for row in sorted(fallback, key=lambda r: photo_rank(r, pages), reverse=True):
                add(row)
    # Rotate categories and keep the best eligible image per subject.
    ranked = [pair for i in range(len(rows)) for group in pool.values() for pair in group[i:i+1]]
    ranked.sort(key=lambda pair: pair[0]['id'] not in REVIEW['featured'])
    print(code, len(rows), 'rows,', len(ranked), 'eligible, exclusions', dict(excluded), flush=True)
    return ranked, excluded


def photo(info):
    digest = info['sha1']
    if not re.fullmatch('[a-f0-9]{40}', digest):
        raise ValueError('Invalid source fingerprint')
    src = info['thumburl']
    url = urlsplit(src)
    if (url.scheme != 'https' or url.netloc not in ('upload.wikimedia.org','thumb.wikimedia.org')
            or not url.path.startswith('/wikipedia/commons/thumb/')):
        raise ValueError('Untrusted image source')
    target = OUT / (digest+'.webp')
    thumb = OUT / (digest+'-sm.webp')
    if target.is_file() and thumb.is_file():
        try:
            for path, width in [(target, 1280), (thumb, 420)]:
                with Image.open(path, formats=['WEBP']) as cached:
                    if cached.width > width or cached.height > width:
                        raise ValueError('Invalid cached dimensions')
                    cached.load()
            return
        except (OSError, ValueError):
            pass  # Rebuild a corrupt pair from its source.
    data = fetch(src, 'image/jpeg')
    with Image.open(BytesIO(data), formats=['JPEG']) as raw:
        if not (950 <= raw.width <= 3200 and 370 <= raw.height <= raw.width):
            raise ValueError('Invalid thumbnail dimensions')
        image = ImageOps.exif_transpose(raw).convert('RGB')
        image.info.clear()
        for dest, size, quality in [(target, (1280, 1200), 83), (thumb, (420, 400), 76)]:
            image.thumbnail(size, Image.Resampling.LANCZOS)
            tmp = dest.with_suffix('.tmp')
            image.save(tmp, 'WEBP', quality=quality)
            tmp.replace(dest)


def batch(code, limit, used):
    OUT.mkdir(parents=True, exist_ok=True)
    ranked, excluded = shortlist(code)
    records = []
    for place, info in ranked:
        if len(records) >= limit:
            break
        if info['sha1'] in used or place['id'] in used:
            excluded['duplicate'] += 1
            continue
        try:
            photo(info)
        except (OSError, ValueError) as exc:
            if isinstance(exc, HTTPError) and exc.code == 429:
                raise
            print(code, place['id'], str(exc)[:100], flush=True)
            excluded['download'] += 1
            continue
        records.append(place)
        used.update([info['sha1'], place['id']])
        if len(records)%10 == 0:
            print(code, len(records), 'photos', flush=True)
    enrich(records, code)
    save(WORK / (code+'-batch.json'), dict(places=records, excluded=excluded))
    return records


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--country', choices=COUNTRIES, nargs='+')
    cli.add_argument('--append', action='store_true', help='Keep the existing preview and skip known places and photos')
    cli.add_argument('--limit', type=int, default=30)
    args = cli.parse_args()
    if not 1 <= args.limit <= 100:
        cli.error('Choose 1 to 100 places per country')
    prior = []
    used = set()
    if args.append:
        if (OUT/'index.json').exists():
            prior = json.loads((OUT/'index.json').read_text(encoding='utf8'))
        published = json.loads((ROOT/'dist/places/index.json').read_text(encoding='utf8'))
        used = {key for p in prior + published for key in (p['id'], p['photo']['sha1'])}
    all_places = []
    codes = list(dict.fromkeys(args.country or PILOT))
    if len(prior)+args.limit*len(codes) > 1000:
        cli.error('Choose at most 1,000 places per preview')
    for code in codes:
        try:
            all_places.extend(batch(code, args.limit, used))
        except (OSError, ValueError, KeyError) as exc:
            raise SystemExit(f'{code} failed: {exc}') from exc
    if len(all_places) != len(codes)*args.limit:
        raise SystemExit('Incomplete batch. Check the per-country reports and retry.')
    # Alternate countries so the first screen already spans the world.
    groups = [[p for p in all_places if p['country']==COUNTRIES[code][1]] for code in codes]
    save(OUT / 'index.json', prior + [p for row in zip(*groups) for p in row])
    print(len(all_places), 'places staged at', OUT)


if __name__ == '__main__':
    main()

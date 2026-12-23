"""Prints user/page for the Black Silo page among this itch.io account's games."""
import json, sys
from urllib.parse import urlparse
games = json.load(open(sys.argv[1])).get('games') or []
mine = [g for g in games if 'black silo' in g.get('title', '').lower()] or (games if len(games) == 1 else [])
if len(mine) != 1:
    sys.exit(f'Cannot tell which page is Black Silo: {len(games)} pages, {len(mine)} with that name')
u = urlparse(mine[0]['url'])
print(f"{u.hostname.split('.')[0]}/{u.path.strip('/')}")

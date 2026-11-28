"""Publish actual test reports to the Actions job summary without artifact storage.

Large screenshot archives are opt-in; test exit codes remain authoritative.
"""
import json
import os
from pathlib import Path
import sys


def report_text(path: Path) -> str:
    if not path.is_file():
        return 'Report not produced (see the test step log).'
    if path.suffix != '.json':
        text = path.read_text(encoding='utf-8')
        return text[:24000] + ('\n… See the test log for the remaining report.' if len(text) > 24000 else '')
    data = json.loads(path.read_text(encoding='utf-8'))
    if not isinstance(data, dict):
        return f'JSON records: {len(data)}'
    compact = {}
    for key, value in data.items():
        if isinstance(value, list):
            compact[key] = len(value)
            if key.lower() in ('failures', 'variantfailures', 'errors') and value:
                compact[key + '_sample'] = value[:8]
        elif isinstance(value, dict):
            compact[key] = {k: (len(v) if isinstance(v, list) else v) for k, v in value.items()}
        else:
            compact[key] = value
    text = json.dumps(compact, ensure_ascii=False, indent=2)
    return '```json\n' + text[:24000] + '\n```'


def main():
    parts = ['## Test evidence (no artifact storage required)']
    for arg in sys.argv[1:]:
        path = Path(arg)
        try:
            result = report_text(path)
        except (ValueError, OSError) as exc:
            result = f'Unable to read report: {exc}'
        parts += [f'### {path.name}', result]
    text = '\n\n'.join(parts) + '\n'
    print(text)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as out:
            out.write(text)


if __name__ == '__main__':
    main()

"""Replay one frozen mail-filter-v1 batch against the current evaluator, without new AI requests."""
import argparse
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent


def compare(data, path):
    if path.read_bytes() != data:
        raise ValueError(f'Baseline differs at {path}. Preserve both results and inspect the changes.')


def replay(folder, browser=False):
    batch = folder/'batch'
    session = batch/'session.json'
    if browser:
        log = subprocess.check_output(['node', HERE/'check-mail.cjs', batch])
        compare(log, batch/'browser.jsonl')
    compare(subprocess.check_output([sys.executable,'-B',HERE/'evaluate.py',batch]),session)
    for name, option in [('report.en.md',['--lang','en']),('report.zh-CN.md',['--lang','zh-CN']),
                         ('report.json',['--json'])]:
        data = subprocess.check_output([sys.executable,'-B',HERE/'score.py',session,*option])
        compare(data,folder/name)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path,help='Directory containing batch/ and the frozen reports')
    parser.add_argument('--browser',action='store_true',help='Rerun reviewed local pages with the original browser build')
    args = parser.parse_args()
    try:
        replay(args.folder.resolve(),args.browser)
    except (OSError,ValueError,subprocess.CalledProcessError) as exc:
        parser.exit(1,f'FAIL: {exc}\n')
    print('PASS mail-filter-v1: original session and all three reports match. New AI samples: 0.')

"""Build one reviewed snapshot in a fresh folder, then probe Vite development and preview."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

from capture import digest, manifest, require, save, tree
from harbor_rules import oracle
from record_harbor import HERE, RUNS, inputs, seed, stages

CONTROLS = {'start': 'start', 'list': 'start', 'repair': 'start', 'manual1': 'control-manual1',
            'copy': 'control-copy', 'manual2': 'undo-list', 'undo-list': 'undo-list', 'undo-copy': 'undo-copy'}
PROBE = HERE/'check-harbor.cjs'
SERVER = """
import { createServer, preview } from 'vite';
const port = { host: '127.0.0.1', port: 0 };
const options = { logLevel:'error', server: port, preview:port };
const server = process.argv[1] === 'prod' ? await preview(options) : await createServer(options);
if (process.argv[1] === 'dev') await server.listen();
console.log('http://127.0.0.1:' + server.httpServer.address().port + '/harbor/');
process.stdin.resume();
process.stdin.on('end', () => process.exit(0));
"""


def snapshot(batch, run, stage):
    if run == 'control':
        require(stage in CONTROLS.values(), 'Unknown control')
        return oracle(seed(), stage.removeprefix('control-'))
    require(run in RUNS and stage in stages(True), 'Unknown stage')
    site = batch/'runs'/run/stage
    files = tree(site/'site')
    require(manifest(files).encode() == (site/'site.sha256').read_bytes(), 'Changed snapshot')
    return files


def probe(work, mode, stage, out, log):
    with subprocess.Popen(['node', '--input-type=module', '-e', SERVER, mode], cwd=work,
                          stdout=subprocess.PIPE, stderr=log, stdin=subprocess.PIPE, text=True) as server:
        try:
            url = server.stdout.readline().strip()
            require(url.startswith('http://127.0.0.1:') and url.endswith('/harbor/'), 'Server failed')
            result = subprocess.run(['node', PROBE, url, stage, mode, out],
                                    stdout=subprocess.PIPE, stderr=log, timeout=180)
            (out/(mode+'.jsonl')).write_bytes(result.stdout)
            rows = [json.loads(line) for line in result.stdout.splitlines()]
            require(len(rows) == 2 and result.returncode in (0, 1), f'Incomplete {mode} probe')
            for row in rows:
                print(stage, mode, row['width'], 'PASS' if row['passed'] else row.get('failure'), flush=True)
            return all(row['passed'] for row in rows) and result.returncode == 0
        finally:
            server.stdin.close()
            try:
                server.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server.terminate()


def run_one(batch, run, stage, out, offline):
    inputs(batch)
    files = snapshot(batch, run, stage)
    for name in ('package.json', 'package-lock.json', 'vite.config.js', 'index.html'):
        require(files.get(name) == seed()[name], f'Review changed host file {name} separately')
    require(all(k in seed() or k.startswith('src/') for k in files), 'Unexpected project inputs')
    out.mkdir(parents=True)
    (out/'site.sha256').write_bytes(manifest(files).encode())
    driver = digest(PROBE.read_bytes())
    with TemporaryDirectory(prefix='harbor-') as temp, (out/'build.log').open('wb') as log:
        work = Path(temp)/'host'
        save(work, files)
        def npm(*args):
            subprocess.run(['npm', *args], cwd=work, stdout=log, stderr=subprocess.STDOUT,
                           check=True, timeout=180)
        npm('ci', '--ignore-scripts', '--no-audit', '--no-fund', *(['--offline'] if offline else []))
        npm('run', 'build')
        built = tree(work/'dist')
        (out/'prod.sha256').write_bytes(manifest(built).encode())
        (out/'manifest.json').write_bytes(built['.vite/manifest.json'])
        results = [probe(work, mode, stage, out, log) for mode in ('dev', 'prod')]
    require(driver == digest(PROBE.read_bytes()), 'Probe changed during run')
    (out/'probe.sha256').write_text(driver+'\n')
    (out/'files.sha256').write_bytes(manifest(tree(out)).encode())
    return all(results)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('batch', type=Path)
    parser.add_argument('run', choices=['control', *RUNS])
    parser.add_argument('stage', choices=sorted(set(stages(True)) | set(CONTROLS.values())))
    parser.add_argument('out', type=Path, help='New output folder for this stage only')
    parser.add_argument('--offline', action='store_true', help='Use cached npm dependencies')
    args = parser.parse_args()
    try:
        if not run_one(args.batch.resolve(), args.run, args.stage, args.out.resolve(), args.offline):
            sys.exit(1)
    except (ValueError, KeyError, OSError, subprocess.SubprocessError) as exc:
        parser.exit(2, f'Incomplete: {exc}\n')

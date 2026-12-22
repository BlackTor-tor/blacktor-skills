import argparse
import json
import os
import re
import secrets
import sys
import tempfile
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit, urljoin
from urllib.request import Request, build_opener, HTTPRedirectHandler, ProxyHandler

PLAN = 'https://token-plan.cn-beijing.maas.aliyuncs.com'
HOSTS = {PLAN: ('dashscope', 'TOKEN_PLAN_API_KEY'),
         'https://dashscope.aliyuncs.com': ('dashscope', 'DASHSCOPE_API_KEY'),
         'https://dashscope-intl.aliyuncs.com': ('dashscope', 'DASHSCOPE_API_KEY'),
         'https://api.openai.com': ('openai', 'OPENAI_API_KEY'),
         'https://ark.cn-beijing.volces.com': ('ark', 'ARK_API_KEY')}
ROUTES = {'dashscope': ('/api/v1', '/services/aigc/video-generation/video-synthesis', '/tasks'),
          'openai': ('/v1', '/videos', '/videos'),
          'ark': ('/api/v3', '/contents/generations/tasks', '/contents/generations/tasks')}
LEGACY_KEYS = {'dashscope': 'DASHSCOPE_API_KEY', 'openai': 'OPENAI_API_KEY', 'ark': 'ARK_API_KEY'}
GENERIC_KEY = 'VIDEO_API_KEY'
PLAN_KEY = 'TOKEN_PLAN_API_KEY'
ENV_NAME = re.compile(r'[A-Za-z_][A-Za-z0-9_]*')
SKILL_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = SKILL_DIR / '.env'


class Stop(Exception):
    pass


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


client = build_opener(ProxyHandler({}), NoRedirect())


def load_dotenv(path):
    if not path.exists():
        return {}
    try:
        text = path.read_text(encoding='utf-8-sig')
    except (OSError, UnicodeDecodeError):
        raise Stop('Unable to read local .env file')
    values = {}
    for lineno, raw in enumerate(text.splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith('#'):
            continue
        if re.match(r'^export\s+', line) and '=' in line:
            line = re.sub(r'^export\s+', '', line, count=1)
        if '=' not in line:
            raise Stop(f'Invalid syntax in local .env line {lineno}')
        key, val = line.split('=', 1)
        key = key.strip()
        if not ENV_NAME.fullmatch(key):
            raise Stop(f'Invalid variable name in local .env line {lineno}')
        val = val.strip()
        if val and val[0] in ('"', "'"):
            quote = val[0]
            chars = []
            i = 1
            closed = False
            while i < len(val):
                ch = val[i]
                if quote == '"' and ch == '\\' and i + 1 < len(val) and val[i + 1] in ('"', '\\'):
                    chars.append(val[i + 1])
                    i += 2
                    continue
                if ch == quote:
                    closed = True
                    rest = val[i + 1:].strip()
                    if rest and not rest.startswith('#'):
                        raise Stop(f'Invalid syntax in local .env line {lineno}')
                    val = ''.join(chars)
                    break
                chars.append(ch)
                i += 1
            if not closed:
                raise Stop(f'Invalid quoted value in local .env line {lineno}')
        elif val.startswith('#'):
            val = ''
        else:
            val = re.split(r'\s+#', val, maxsplit=1)[0].strip()
        if val:
            values[key] = val
        else:
            values.pop(key, None)
    return values


def route(base, model, protocol):
    base = base.rstrip('/')
    if not re.fullmatch(r'https://[a-zA-Z0-9.-]+(?::[0-9]+)?(?:/[a-zA-Z0-9._~-]+)*', base) or '..' in base:
        raise Stop('Use an HTTPS base URL without credentials or query')
    u = urlsplit(base)
    origin = 'https://' + u.netloc.lower()
    known, env = HOSTS.get(origin, (None, 'VIDEO_API_KEY'))
    hints = {kind for prefix, kind in [('wan', 'dashscope'), ('sora', 'openai'), ('doubao-seedance', 'ark'), ('seedance', 'ark')] if model.lower().startswith(prefix)}
    if known:
        hints.add(known)
    if u.path.endswith('/api/v3'):
        hints.add('ark')
    elif u.path.endswith('/api/v1'):
        hints.add('dashscope')
    elif u.path.endswith('/v1'):
        hints.add('openai')
    if protocol == 'auto':
        if len(hints) != 1:
            raise Stop('Ambiguous endpoint/model: specify --protocol')
        protocol = hints.pop()
    version, submit, poll = ROUTES[protocol]
    if origin == PLAN and (protocol != 'dashscope' or u.path not in ('', version)):
        raise Stop('Token Plan requires its official DashScope endpoint')
    root = origin + u.path + ('' if u.path.endswith(version) else version)
    return protocol, env, root + submit, root + poll + '/'


def select_key_env(default_env, base, requested=None, saved=None, env=None):
    source = os.environ if env is None else env
    key_env = requested if requested is not None else saved
    if key_env is not None:
        if not ENV_NAME.fullmatch(key_env):
            raise Stop('Invalid --key-env; use an environment variable name')
        if key_env == PLAN_KEY and urlsplit(base.rstrip('/')).netloc.lower() != urlsplit(PLAN).netloc.lower():
            raise Stop('TOKEN_PLAN_API_KEY is restricted to the official Token Plan endpoint')
        return key_env
    if source.get(GENERIC_KEY):
        return GENERIC_KEY
    return default_env


def saved_key_env(state):
    if not state.exists():
        return None
    try:
        value = json.loads(state.read_text(encoding='utf8')).get('key_env')
    except (OSError, ValueError, AttributeError):
        raise Stop('Invalid task state; do not resubmit automatically')
    if value is not None and (not isinstance(value, str) or not ENV_NAME.fullmatch(value)):
        raise Stop('Invalid key environment in task state')
    return value


def encode(a, kind):
    duration = a.duration if a.duration is not None else (4 if kind == 'openai' else 5)
    if not 1 <= duration <= 600:
        raise Stop('Invalid duration')
    if kind == 'openai':
        sizes = {('720P', '16:9'): '1280x720', ('720P', '9:16'): '720x1280'}
        size = a.size or sizes.get((a.resolution, a.ratio))
        if not size or not re.fullmatch('[0-9]+x[0-9]+', size):
            raise Stop('Specify --size WIDTHxHEIGHT')
        boundary = secrets.token_hex(20)
        fields = dict(model=a.model_id, prompt=a.prompt, seconds=duration, size=size)
        data = ''.join(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n' for k, v in fields.items())
        return (data + '--' + boundary + '--\r\n').encode(), {'Content-Type': 'multipart/form-data; boundary=' + boundary}
    headers = {'Content-Type': 'application/json'}
    params = dict(resolution=a.resolution, ratio=a.ratio, duration=duration)
    if kind == 'dashscope':
        headers['X-DashScope-Async'] = 'enable'
        body = dict(model=a.model_id, input=dict(prompt=a.prompt), parameters=params)
    else:
        params['resolution'] = a.resolution.lower()
        body = dict(model=a.model_id, content=[dict(type='text', text=a.prompt)], **params)
    return json.dumps(body).encode(), headers


def remaining(deadline):
    left = deadline - time.monotonic()
    if left <= 0:
        raise TimeoutError
    return min(left, 60)


def request(url, headers, deadline, data=None):
    with client.open(Request(url, data=data, headers=headers), timeout=remaining(deadline)) as response:
        return json.loads(response.read(1048576))


def download(url, headers, path, deadline):
    for _ in range(5):
        u = urlsplit(url)
        if u.scheme != 'https' or not u.hostname or u.username is not None or '\\' in url:
            raise Stop('Unsafe download URL')
        try:
            response = client.open(Request(url, headers=headers), timeout=remaining(deadline))
            break
        except HTTPError as e:
            if e.code not in (301, 302, 303, 307, 308) or not e.headers.get('Location'):
                raise
            url = urljoin(url, e.headers['Location'])
            headers = {}
    else:
        raise Stop('Too many redirects')
    with response, tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        tmp = Path(f.name)
        try:
            if response.status != 200 or response.headers.get('Content-Type', '').startswith(('text/', 'application/json')):
                raise Stop('Expected video content')
            while True:
                remaining(deadline)
                chunk = response.read1(262144)
                if not chunk:
                    break
                f.write(chunk)
            if not f.tell() or f.tell() != int(response.headers.get('Content-Length', f.tell())):
                raise Stop('Incomplete video')
            f.close()
            os.link(tmp, path)
        finally:
            f.close()
            tmp.unlink(missing_ok=True)


def run(args=None):
    parser = argparse.ArgumentParser(description='Generate or resume a video. Default: offline preview.', epilog='Example: --prompt waves. Exit 0 success, 2 invalid, 3 timeout, 4 transport/service error.')
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--prompt')
    group.add_argument('--task-id')
    parser.add_argument('--base-url', default=None)
    parser.add_argument('--model-id', default=None)
    parser.add_argument('--key-env', help='Use exactly this environment variable for the bearer key; missing means no fallback')
    parser.add_argument('--protocol', choices=['auto', *ROUTES], default=None)
    parser.add_argument('--resolution', type=str.upper, default='720P')
    parser.add_argument('--ratio', default='16:9')
    parser.add_argument('--duration', type=int)
    parser.add_argument('--size')
    parser.add_argument('--output', type=Path, default=Path('video.mp4'))
    parser.add_argument('--timeout', type=int, default=900)
    parser.add_argument('--interval', type=int, default=5)
    parser.add_argument('--execute', action='store_true', help='Allow network and potentially billable submission')
    a = parser.parse_args(args)
    local_env = load_dotenv(ENV_FILE)
    env = {**local_env, **os.environ}
    a.base_url = a.base_url if a.base_url is not None else (env.get('VIDEO_BASE_URL') or PLAN)
    a.model_id = a.model_id if a.model_id is not None else (env.get('VIDEO_MODEL_ID') or 'wan3.0-video')
    a.protocol = a.protocol if a.protocol is not None else (env.get('VIDEO_PROTOCOL') or 'auto')
    if a.protocol not in ('auto', *ROUTES):
        raise Stop('Invalid VIDEO_PROTOCOL; use auto, dashscope, openai or ark')
    kind, default_env, submit, poll = route(a.base_url, a.model_id, a.protocol)
    task = a.task_id
    state = Path(str(a.output) + '.task.json')
    saved_env = saved_key_env(state) if task is not None else None
    key_env = select_key_env(default_env, a.base_url, a.key_env, saved_env, env=env)
    if min(a.interval, a.timeout) < 1 or not a.model_id.strip() or (task is None and not a.prompt.strip()):
        raise Stop('Invalid timing, prompt or model')
    if task is None:
        data, headers = encode(a, kind)
    if not a.execute:
        if key_env in os.environ:
            cred_source = 'env' if os.environ[key_env] else 'missing'
        elif local_env.get(key_env):
            cred_source = '.env'
        else:
            cred_source = 'missing'
        print(json.dumps(dict(preview=True, protocol=kind, credential=key_env, credential_source=cred_source, operation='poll' if task is not None else 'submit')))
        return
    key = env.get(key_env)
    if not key:
        raise Stop('Set ' + key_env)
    if os.path.lexists(a.output) or not a.output.parent.is_dir():
        raise Stop('Choose an unused output in an existing directory')
    auth = {'Authorization': 'Bearer ' + key}
    deadline = time.monotonic() + a.timeout
    context = dict(endpoint=poll, protocol=kind, model=a.model_id, key_env=key_env)
    if task is None:
        try:
            with state.open('x', encoding='utf8') as f:
                json.dump(context, f)
        except FileExistsError:
            raise Stop('Submission already reserved. Check task file; never resubmit automatically')
        result = request(submit, {**headers, **auth}, deadline, data)
        task = result['output']['task_id'] if kind == 'dashscope' else result['id']
    if not isinstance(task, str) or not re.fullmatch('[A-Za-z0-9_-]{1,256}', task) or key in task:
        raise Stop('Invalid task ID; check provider before any retry')
    print(json.dumps(dict(task_id=task)), flush=True)
    if a.task_id is None:
        with state.open('w', encoding='utf8') as f:
            json.dump(dict(context, task_id=task), f)
    while True:
        result = request(poll + task, auth, deadline)
        output = result['output'] if kind == 'dashscope' else result
        status = output['task_status' if kind == 'dashscope' else 'status'].lower()
        if status in ('succeeded', 'completed', 'success'):
            if kind == 'openai':
                download(poll + task + '/content', auth, a.output, deadline)
            else:
                url = (output if kind == 'dashscope' else output['content'])['video_url']
                download(url, {}, a.output, deadline)
            print(json.dumps(dict(saved=str(a.output.resolve()))))
            return
        if status not in ('queued', 'pending', 'running', 'in_progress', 'processing', 'submitted'):
            raise Stop('Failed, cancelled or unknown status; inspect provider console')
        time.sleep(min(a.interval, remaining(deadline)))


def main(args=None):
    try:
        run(args)
        return 0
    except Stop as e:
        print(str(e), file=sys.stderr)
        return 2
    except TimeoutError:
        print('Timeout; resume with --task-id, do not submit again', file=sys.stderr)
        return 3
    except Exception as e:
        code = e.code if isinstance(e, HTTPError) else type(e).__name__
        print(f'Error {code}; check task or provider before retry', file=sys.stderr)
        return 4


if __name__ == '__main__':
    sys.exit(main())

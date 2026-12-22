import io
import json
import tempfile
import unittest
from contextlib import redirect_stdout, redirect_stderr
from pathlib import Path
from unittest.mock import patch
import video as v


def reply(value):
    r = io.BytesIO(value if isinstance(value, bytes) else json.dumps(value).encode())
    r.status = 200
    r.headers = {}
    return r


class Offline(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.dest = Path(self.tmp.name) / 'out.mp4'
        self.env_file = Path(self.tmp.name) / '.env'
        self.env_file_patch = patch.object(v, 'ENV_FILE', self.env_file)
        self.env_file_patch.start()
        self.addCleanup(self.env_file_patch.stop)
        self.log = io.StringIO()
        self.environment = patch.dict(v.os.environ, {'TOKEN_PLAN_API_KEY': 'fake-plan', 'DASHSCOPE_API_KEY': 'fake-dashscope', 'OPENAI_API_KEY': 'fake-open', 'ARK_API_KEY': 'fake-ark'}, clear=True)
        self.environment.start()
        self.addCleanup(self.environment.stop)
        self.sleep = patch.object(v.time, 'sleep')
        self.sleep.start()
        self.addCleanup(self.sleep.stop)
        self.transport_patch = patch.object(v.client, 'open')
        self.transport = self.transport_patch.start()
        self.addCleanup(self.transport_patch.stop)

    def call(self, *args):
        with redirect_stdout(self.log), redirect_stderr(self.log):
            code = v.main(['--execute','--output',str(self.dest),*args])
        self.assertNotIn('fake-', self.log.getvalue())
        return code

    def requests(self):
        return [c.args[0] for c in self.transport.call_args_list]

    def test_generic_priority_and_explicit_switch(self):
        v.os.environ.clear()
        v.os.environ.update({'TOKEN_PLAN_API_KEY': 'fake-plan', 'VIDEO_API_KEY': 'fake-generic', 'VIDEO_ALT_KEY': 'fake-alt'})
        self.transport.side_effect = [reply({'output': {'task_status': 'SUCCEEDED', 'video_url': 'https://cdn.invalid/v'}}), reply(b'video')]
        self.assertEqual(self.call('--task-id', 'G'), 0)
        self.assertEqual(self.requests()[0].get_header('Authorization'), 'Bearer fake-generic')
        self.dest = Path(self.tmp.name) / 'explicit.mp4'
        self.transport.reset_mock()
        self.transport.side_effect = [reply({'output': {'task_status': 'SUCCEEDED', 'video_url': 'https://cdn.invalid/v'}}), reply(b'video')]
        self.assertEqual(self.call('--task-id', 'E', '--key-env', 'VIDEO_ALT_KEY'), 0)
        self.assertEqual(self.requests()[0].get_header('Authorization'), 'Bearer fake-alt')
        self.dest = Path(self.tmp.name) / 'missing.mp4'
        self.transport.reset_mock()
        v.os.environ.clear()
        v.os.environ.update({'VIDEO_API_KEY': 'fake-generic'})
        self.assertEqual(self.call('--task-id', 'M', '--key-env', 'VIDEO_ALT_KEY'), 2)
        self.transport.assert_not_called()

    def test_plan_key_restricted_to_plan(self):
        self.assertEqual(self.call('--task-id', 'T', '--base-url', 'https://api.openai.com/v1', '--model-id', 'sora-2', '--key-env', 'TOKEN_PLAN_API_KEY'), 2)
        self.transport.assert_not_called()

    def test_plan(self):
        self.transport.side_effect = [reply({'output':{'task_id':'T'}}), reply({'output':{'task_status':'RUNNING'}}), reply({'output':{'task_status':'SUCCEEDED','video_url':'https://cdn.invalid/movie'}}),reply(b'video')]
        self.assertEqual(self.call('--prompt','waves'),0)
        post, poll, again, cdn = self.requests()
        self.assertEqual(post.full_url,v.PLAN+'/api/v1/services/aigc/video-generation/video-synthesis')
        self.assertEqual(post.get_header('X-dashscope-async'),'enable')
        self.assertEqual(json.loads(post.data),dict(model='wan3.0-video',input=dict(prompt='waves'),parameters=dict(resolution='720P',ratio='16:9',duration=5)))
        self.assertEqual(poll.full_url,v.PLAN+'/api/v1/tasks/T')
        self.assertEqual(again.get_header('Authorization'),'Bearer fake-plan')
        self.assertFalse(cdn.headers)
        self.assertEqual(self.dest.read_bytes(),b'video')

    def test_openai_redirect(self):
        redirect = v.HTTPError('https://api.openai.com',302,'',{'Location':'https://cdn.invalid/movie'},None)
        self.transport.side_effect = [reply({'id':'A'}),reply({'status':'completed'}),redirect,reply(b'video')]
        self.assertEqual(self.call('--prompt','waves','--base-url','https://api.openai.com/v1','--model-id','sora-2'),0)
        post, poll, content, cdn = self.requests()
        self.assertEqual(post.full_url,'https://api.openai.com/v1/videos')
        self.assertIn('multipart/form-data',post.get_header('Content-type'))
        self.assertIn(b'name="seconds"\r\n\r\n4',post.data)
        self.assertEqual(content.full_url,post.full_url+'/A/content')
        self.assertEqual(content.get_header('Authorization'),'Bearer fake-open')
        self.assertFalse(cdn.headers)

    def test_ark(self):
        self.transport.side_effect = [reply({'id':'B'}),reply({'status':'succeeded','content':{'video_url':'https://cdn.invalid/v'}}),reply(b'video')]
        self.assertEqual(self.call('--prompt','waves','--base-url','https://ark.cn-beijing.volces.com','--model-id','doubao-seedance-1-0-pro'),0)
        self.assertTrue(self.requests()[0].full_url.endswith('/api/v3/contents/generations/tasks'))

    def test_resume(self):
        self.transport.side_effect = [reply({'output':{'task_id':'T'}}),TimeoutError(),reply({'output':{'task_status':'SUCCEEDED','video_url':'https://cdn.invalid/v'}}),reply(b'video')]
        self.assertEqual(self.call('--prompt','waves'),3)
        state = Path(str(self.dest)+'.task.json').read_text()
        self.assertNotIn('fake-',state)
        self.assertEqual(self.call('--prompt','waves'),2)
        self.assertEqual(self.call('--task-id',json.loads(state)['task_id']),0)
        self.assertEqual([r.get_method() for r in self.requests()],['POST','GET','GET','GET'])

    def test_isolation(self):
        for host in [v.PLAN+'.invalid',v.PLAN+':8443',v.PLAN+'@example.invalid','http://example.invalid']:
            self.assertEqual(self.call('--prompt','waves','--base-url',host),2)
        self.transport.assert_not_called()

    def test_protocol(self):
        with self.assertRaises(v.Stop):
            v.route('https://example.invalid/v1','wan3.0-video','auto')
        self.assertEqual(v.route('https://example.invalid/v1','wan3.0-video','openai')[:2],('openai','VIDEO_API_KEY'))

    def test_download_timeout(self):
        self.transport.side_effect = [reply({'output':{'task_status':'SUCCEEDED','video_url':'https://cdn.invalid/v'}}),TimeoutError()]
        self.assertEqual(self.call('--task-id','T'),3)
        self.assertFalse(self.dest.exists())

    def test_failure(self):
        self.transport.side_effect = [reply({'output':{'task_status':'FAILED','message':'fake-plan'}})]
        self.assertEqual(self.call('--task-id','T'),2)
        self.assertEqual(self.transport.call_count,1)

    def test_dotenv_load_and_preview(self):
        self.env_file.write_text(
            '\ufeff# local config\n'
            'export VIDEO_BASE_URL="https://api.openai.com/v1" # inline comment\n'
            "VIDEO_MODEL_ID='sora-2'\n"
            'VIDEO_PROTOCOL=openai\n'
            'OPENAI_API_KEY="fake-openai-dotenv"\n'
            'VIDEO_API_KEY=\n',
            encoding='utf8',
        )
        v.os.environ.clear()
        with redirect_stdout(self.log), redirect_stderr(self.log):
            code = v.main(['--output', str(self.dest), '--prompt', 'waves'])
        self.assertEqual(code, 0)
        self.assertNotIn('fake-', self.log.getvalue())
        preview = json.loads(self.log.getvalue())
        self.assertEqual(preview, dict(preview=True, protocol='openai', credential='OPENAI_API_KEY', credential_source='.env', operation='submit'))
        self.transport.assert_not_called()
        self.log = io.StringIO()
        self.transport.side_effect = [reply({'id': 'D'}), reply({'status': 'completed'}), reply(b'video')]
        self.assertEqual(self.call('--prompt', 'waves'), 0)
        post = self.requests()[0]
        self.assertEqual(post.full_url, 'https://api.openai.com/v1/videos')
        self.assertEqual(post.get_header('Authorization'), 'Bearer fake-openai-dotenv')
        self.assertIn(b'name="model"\r\n\r\nsora-2', post.data)

    def test_env_overrides_dotenv(self):
        self.env_file.write_text(
            'VIDEO_BASE_URL=https://api.openai.com/v1\n'
            'VIDEO_MODEL_ID=sora-2\n'
            'OPENAI_API_KEY=fake-openai-dotenv\n',
            encoding='utf8',
        )
        v.os.environ.clear()
        v.os.environ.update({'VIDEO_MODEL_ID': 'sora-env', 'OPENAI_API_KEY': 'fake-openai-env'})
        self.transport.side_effect = [reply({'id': 'E1'}), reply({'status': 'completed'}), reply(b'video')]
        self.assertEqual(self.call('--prompt', 'waves'), 0)
        post = self.requests()[0]
        self.assertEqual(post.get_header('Authorization'), 'Bearer fake-openai-env')
        self.assertIn(b'name="model"\r\n\r\nsora-env', post.data)
        self.dest = Path(self.tmp.name) / 'cli.mp4'
        self.transport.reset_mock()
        self.transport.side_effect = [reply({'id': 'E2'}), reply({'status': 'completed'}), reply(b'video')]
        self.assertEqual(self.call('--prompt', 'waves', '--model-id', 'sora-cli'), 0)
        self.assertIn(b'name="model"\r\n\r\nsora-cli', self.requests()[0].data)
        v.os.environ['OPENAI_API_KEY'] = ''
        self.log = io.StringIO()
        with redirect_stdout(self.log), redirect_stderr(self.log):
            code = v.main(['--output', str(Path(self.tmp.name) / 'shadow.mp4'), '--prompt', 'waves'])
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(self.log.getvalue())['credential_source'], 'missing')

    def test_dotenv_empty_generic_does_not_override_dedicated(self):
        self.env_file.write_text('TOKEN_PLAN_API_KEY=fake-plan-dotenv\nVIDEO_API_KEY=\n', encoding='utf8')
        v.os.environ.clear()
        self.transport.side_effect = [reply({'output': {'task_status': 'SUCCEEDED', 'video_url': 'https://cdn.invalid/v'}}), reply(b'video')]
        self.assertEqual(self.call('--task-id', 'T1'), 0)
        self.assertEqual(self.requests()[0].get_header('Authorization'), 'Bearer fake-plan-dotenv')

    def test_dotenv_plan_key_still_isolated(self):
        self.env_file.write_text('TOKEN_PLAN_API_KEY=fake-plan-dotenv\n', encoding='utf8')
        v.os.environ.clear()
        self.assertEqual(self.call('--task-id', 'T', '--base-url', 'https://api.openai.com/v1', '--model-id', 'sora-2', '--key-env', 'TOKEN_PLAN_API_KEY'), 2)
        self.transport.assert_not_called()

    def test_dotenv_invalid_syntax_no_leak(self):
        self.env_file.write_text('fake-secret-token\n', encoding='utf8')
        v.os.environ.clear()
        with redirect_stdout(self.log), redirect_stderr(self.log):
            code = v.main(['--output', str(self.dest), '--prompt', 'waves'])
        self.assertEqual(code, 2)
        self.assertNotIn('fake-secret-token', self.log.getvalue())
        self.transport.assert_not_called()

    def test_dotenv_invalid_protocol(self):
        self.env_file.write_text('VIDEO_PROTOCOL=unknown\n', encoding='utf8')
        v.os.environ.clear()
        self.assertEqual(self.call('--prompt', 'waves'), 2)
        self.transport.assert_not_called()


if __name__ == '__main__':
    unittest.main()

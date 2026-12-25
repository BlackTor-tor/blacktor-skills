"""Run isolated guard and telemetry tests. All Windows write calls are mocked."""
import importlib.util
import unittest
from unittest.mock import Mock, patch
from pathlib import Path
from types import SimpleNamespace as Obj

spec=importlib.util.spec_from_file_location('relief',Path(__file__).resolve().parents[1]/'scripts/memory.py')
m=importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
def sample(ram=5000,commit=4000):
    return dict(total_mib=32000,available_mib=ram,headroom_mib=commit)
class Tests(unittest.TestCase):
    def test_thresholds(self):
        self.assertEqual(m.reasons(sample(3200,3072)),[])
        self.assertEqual(m.reasons(sample(3199,3072)),['physical'])
        self.assertEqual(m.reasons(sample(5000,1400)),['commit'])
        self.assertEqual(m.reasons(sample(1000,1400)),['physical','commit'])
    def test_changed_reason(self):
        self.assertEqual(m.decision(sample(1000),sample(5000,1000),2000),'transient')
    def test_healthy(self):
        self.assertEqual(m.decision(sample(),sample(),4000),'healthy')
    def test_cooldown(self):
        low=sample(1000)
        self.assertEqual(m.decision(low,low,1799),'cooldown')
        self.assertEqual(m.decision(low,low,1800),'review')
    def test_vm(self):
        self.assertTrue(set(m.FAMILIES).isdisjoint(['qemu-system-x86_64.exe','cage.exe','vmmemwsl.exe','svchost.exe','code.exe','powershell.exe','python.exe']))
    def test_idle(self):
        self.assertFalse(m.idle((0,0),(2,0)))
        self.assertFalse(m.idle((0,0),(0,2*m.MIB)))
        self.assertTrue(m.idle((2,2),(2,2)))
    def runner(self,first,second,active='other',apply=True,age=3600,n=1):
        row=Mock()
        row.is_running.return_value=True
        row.pid=1
        row.memory_info.return_value=Obj(rss=200*m.MIB)
        trim=Mock(return_value='trimmed')
        with patch.object(m,'psutil',Obj(Error=OSError),create=True),patch.object(m.time,'sleep'),patch.object(m,'save'),patch.object(m,'finish',lambda x:x),patch.object(m,'metrics',side_effect=[first,second]+[second]*12),patch.object(m,'foreground',side_effect=active if isinstance(active,Exception) else lambda:active),patch.object(m,'readlast',return_value={'epoch':m.time.time()-age}),patch.object(m,'candidates',return_value=([(200,'chrome.exe',row,(0,0))]*n,[])),patch.object(m,'activity',return_value=(0,0)),patch.object(m,'trim',trim):
            result=m.cycle('auto',apply)
            return result,trim.call_count
    def test_no_trim(self):
        low=sample(900)
        for args in [(low,sample()),(sample(),low),(low,low,'chrome'),(low,low,'other',False),(low,low,'other',True,10)]:
            self.assertEqual(self.runner(*args)[1],0)
    def test_sustained(self):
        low=sample(4800,1200)
        result,calls=self.runner(low,low,n=12)
        self.assertEqual(calls,8)
        self.assertEqual(result['remaining'],['commit'])
        self.assertEqual(result['headroom_delta_mib'],0)
    def test_no_foreground(self):
        self.assertEqual(self.runner(sample(900),sample(800),RuntimeError('locked'))[1],0)
if __name__=='__main__':
    unittest.main()

"""Windows user-session memory pressure relief. No elevation or process termination."""
import argparse
import ctypes as C
from ctypes import wintypes as W
import json
import os
from pathlib import Path
import sys
import time

MIB = 1024 ** 2
MIN_COMMIT = 3072
COOLDOWN = 30 * 60
MAX_TARGETS = 8
MAX_BATCH = 2048
# Application families only. Never expand this to all processes or generic runtimes.
FAMILIES = {
    'chrome.exe':'chrome', 'msedge.exe':'edge', 'firefox.exe':'firefox',
    'wechatappex.exe':'weixin', 'weixin.exe':'weixin', 'wechat.exe':'weixin',
    'baidunetdiskunite.exe':'baidu', 'baidunetdiskhost.exe':'baidu',
    'baidunetdisk.exe':'baidu', 'qq.exe':'qq', 'telegram.exe':'telegram',
    'mailmaster.exe':'mail', 'wemail.exe':'mail', 'wxworkweb.exe':'wxwork',
    'wxwork.exe':'wxwork', 'utools.exe':'utools'
}
STORE = Path(os.environ.get('LOCALAPPDATA','.')) / 'RelieveWindowsMemory'

class Perf(C.Structure):
    _fields_ = [('cb',W.DWORD)] + [(k,C.c_size_t) for k in
        'commit limit peak total available cache kernel paged nonpaged pagesize'.split()] + [
        (k,W.DWORD) for k in 'handles processes threads'.split()]

def bind():
    global psutil, kernel, psapi, user, msvcrt
    if sys.platform != 'win32':
        raise RuntimeError('Use native Windows Python, not WSL.')
    import psutil, msvcrt
    kernel,psapi,user = [C.WinDLL(x, use_last_error=True) for x in ('kernel32','psapi','user32')]
    kernel.OpenProcess.argtypes = (W.DWORD,W.BOOL,W.DWORD)
    kernel.OpenProcess.restype = W.HANDLE
    kernel.CloseHandle.argtypes = (W.HANDLE,)
    kernel.ProcessIdToSessionId.argtypes = (W.DWORD,C.POINTER(W.DWORD))
    user.GetForegroundWindow.restype = W.HWND
    user.GetWindowThreadProcessId.argtypes = (W.HWND,C.POINTER(W.DWORD))
    psapi.GetPerformanceInfo.argtypes = (C.POINTER(Perf),W.DWORD)
    psapi.EmptyWorkingSet.argtypes = (W.HANDLE,)

def metrics():
    x = Perf()
    if not psapi.GetPerformanceInfo(C.byref(x),C.sizeof(x)):
        raise C.WinError(C.get_last_error())
    if not x.total or not x.pagesize or not x.limit:
        raise RuntimeError('Windows memory counters unavailable; retry diagnostics.')
    def mb(n): return n*x.pagesize//MIB
    return dict(available_mib=mb(x.available), total_mib=mb(x.total),
                commit_mib=mb(x.commit), limit_mib=mb(x.limit),
                headroom_mib=mb(x.limit-x.commit),
                cage_3gib=mb(x.limit-x.commit)>=MIN_COMMIT)

def reasons(m):
    # Low RAM on a 32 GiB workstation is roughly 3.2 GiB. Avoid overtrimming large hosts.
    low_ram = min(4096,max(1024,m['total_mib']//10))
    return (['physical'] if m['available_mib']<low_ram else []) + (
            ['commit'] if m['headroom_mib']<MIN_COMMIT else [])

def decision(first, second, elapsed):
    if not reasons(first): return 'healthy'
    if not set(reasons(first)).intersection(reasons(second)): return 'transient'
    if 0 <= elapsed < COOLDOWN: return 'cooldown'
    return 'review'

def session(pid):
    result=W.DWORD()
    if not kernel.ProcessIdToSessionId(pid,C.byref(result)):
        raise C.WinError(C.get_last_error())
    return result.value

def foreground():
    pid=W.DWORD()
    if not user.GetWindowThreadProcessId(user.GetForegroundWindow(),C.byref(pid)) or not pid.value:
        raise RuntimeError('No foreground app; skip this cycle.')
    return FAMILIES.get(psutil.Process(pid.value).name().lower(),'other')

def activity(p):
    cpu=p.cpu_times()
    io=p.io_counters()
    return cpu.user+cpu.system, io.read_bytes+io.write_bytes

def idle(start, end):
    return 0<=end[0]-start[0]<=0.04 and 0<=end[1]-start[1]<=MIB

def candidates():
    who=psutil.Process().username()
    sid=session(os.getpid())
    if not sid: return [],[]
    totals={}
    rows=[]
    for p in psutil.process_iter(['pid','name']):
        try:
            name=(p.info['name'] or '').lower()
            if session(p.pid)!=sid or p.username()!=who: continue
            mem=p.memory_info()
            totals[name]=totals.get(name,0)+mem.private
            if (name in FAMILIES and mem.rss>=128*MIB and
                    time.time()-p.create_time()>=300):
                rows.append((mem.rss//MIB,name,p,activity(p)))
        except (psutil.Error,OSError): continue
    top=[(name,n//MIB) for name,n in sorted(totals.items(),key=lambda x:-x[1])[:6]]
    return sorted(rows,key=lambda r:-r[0]), top

def trim(p,name):
    # PROCESS_SET_QUOTA | PROCESS_QUERY_INFORMATION only. Check identity while pinned.
    h=kernel.OpenProcess(0x0500,False,p.pid)
    if not h: return 'denied'
    try:
        if not p.is_running() or p.name().lower()!=name: return 'changed'
        if FAMILIES[name]==foreground(): return 'protected'
        return 'trimmed' if psapi.EmptyWorkingSet(h) else 'denied'
    finally:
        kernel.CloseHandle(h)

def readlast():
    path=STORE/'last.json'
    if not path.exists(): return {}
    return json.loads(path.read_text(encoding='utf-8'))

def save(record):
    tmp=STORE/'last.tmp'
    tmp.write_text(json.dumps(record),encoding='utf-8')
    os.replace(tmp,STORE/'last.json')

def finish(result):
    # Only aggregate counters and outcomes are persisted. No titles, URLs or command lines.
    record={k:v for k,v in result.items() if k not in ('top_private_mib','targets')}
    save(record)
    log=STORE/'events.jsonl'
    if log.exists() and log.stat().st_size>=128*1024:
        os.replace(log,STORE/'previous.jsonl')
    with log.open('a',encoding='utf-8') as f:
        f.write(json.dumps(record)+'\n')
    return result

def cycle(mode,apply):
    before=metrics()
    result=dict(mode=mode,before=before,pressure=reasons(before))
    prev=readlast()
    if mode=='status':
        result.update(last=prev,top_private_mib=candidates()[1])
        return result
    auto=mode=='auto'
    if auto and not reasons(before):
        return dict(result,outcome='healthy')
    age=time.time()-prev.get('epoch',0)
    if auto and 0<=age<COOLDOWN:
        return dict(result,outcome='cooldown',remaining_seconds=int(COOLDOWN-age))
    try:
        protected={foreground()}
        rows,top=candidates()
        time.sleep(6 if auto else 3)
        protected.add(foreground())
    except (psutil.Error,RuntimeError,OSError):
        return dict(result,outcome='no_safe_session')
    second=metrics()
    if auto:
        what=decision(before,second,age)
        if what!='review': return dict(result,outcome=what,after=second)
    result.update(targets=[],top_private_mib=top,epoch=int(time.time()),
                  local_time=time.strftime('%Y-%m-%d %H:%M:%S'),trimmed=0,skipped=0)
    if apply: save(dict(epoch=result['epoch'],mode=mode,outcome='started'))
    budget=MAX_BATCH
    for _,name,p,start in rows:
        if len(result['targets'])>=MAX_TARGETS: break
        try:
            if not p.is_running() or FAMILIES[name] in protected or not idle(start,activity(p)):
                continue
            size=p.memory_info().rss//MIB
            if size<128 or size>budget: continue
            if auto and not set(result['pressure']).intersection(reasons(metrics())): break
            state=trim(p,name) if apply else 'preview'
            result['targets'].append([name,p.pid,size,state])
            if state in ('trimmed','preview'): budget-=size
            if state=='trimmed': result['trimmed']+=1
            elif state!='preview':result['skipped']+=1
        except (psutil.Error,OSError,RuntimeError): result['skipped']+=1
    if not apply: return dict(result,outcome='preview')
    if result['trimmed']: time.sleep(4)
    after=metrics()
    result.update(after=after,remaining=reasons(after),
                  available_delta_mib=after['available_mib']-before['available_mib'],
                  headroom_delta_mib=after['headroom_mib']-before['headroom_mib'],
                  outcome='trimmed' if result['trimmed'] else 'no_eligible_process')
    return finish(result)

def main():
    parser=argparse.ArgumentParser(description='Windows memory check and non-destructive working-set trim.',
        epilog='Example: python memory.py clean --apply. Exit 0 evaluated (inspect outcome), 1 unavailable, 2 invalid arguments.')
    parser.add_argument('mode',choices=('status','clean','auto'),help='read only, one pass, or threshold and cooldown check')
    group=parser.add_mutually_exclusive_group()
    group.add_argument('--apply',action='store_true',help='perform bounded trim; default is preview')
    group.add_argument('--dry-run',action='store_true',help='preview without modifications')
    opts=parser.parse_args()
    if opts.mode=='status' and opts.apply: parser.error('status is read only; use clean --apply')
    bind()
    if not opts.apply: return cycle(opts.mode,False)
    STORE.mkdir(exist_ok=True,parents=True)
    with (STORE/'guard.lock').open('a+b') as f:
        f.seek(0)
        try: msvcrt.locking(f.fileno(),msvcrt.LK_NBLCK,1)
        except OSError: return {'outcome':'busy'}
        try:
            result=cycle(opts.mode,True)
            if opts.mode=='auto':
                heartbeat=dict(epoch=int(time.time()),outcome=result['outcome'],before=result['before'])
                (STORE/'watch.json').write_text(json.dumps(heartbeat),encoding='utf-8')
            return result
        finally:
            f.seek(0)
            msvcrt.locking(f.fileno(),msvcrt.LK_UNLCK,1)

if __name__=='__main__':
    try:
        report=main()
        if sys.stdout: print(json.dumps(report))
    except Exception as e:
        if sys.stderr: print(f'Memory check failed: {e}. Check Windows, psutil and local log permissions.',file=sys.stderr)
        sys.exit(1)

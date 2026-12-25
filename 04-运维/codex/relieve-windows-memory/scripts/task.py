"""Manage a current-user, non-elevated task with a pinned worker path."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys

PS=r'''
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$name='RelieveWindowsMemory-' + [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$user=[Security.Principal.WindowsIdentity]::GetCurrent().Name
$exe=$env:RWM_PY
$worker=$env:RWM_WORKER
$argsText='-I -B "'+$worker+'" auto --apply'
$desc='Relieve Windows Memory v1 | per-user | foreground protected | no process termination'
function Read-ReliefTask {
    Get-ScheduledTask -TaskPath '\' | Where-Object TaskName -eq $name
}
$job=Read-ReliefTask
if ($job -and ($job.Description -ne $desc -or $job.Actions.Count -ne 1 -or $job.Actions[0].Execute -ne $exe -or $job.Actions[0].Arguments -cne $argsText -or $job.Principal.RunLevel -ne 'Limited' -or $job.Principal.LogonType -ne 'Interactive')) {
    throw "Conflicting task $name or changed interpreter. Inspect in Task Scheduler. Nothing changed."
}
$mode=$env:RWM_MODE
if ($env:RWM_APPLY -eq '1') {
  if ($mode -eq 'install' -and !$job) {
    $act=New-ScheduledTaskAction -Execute $exe -Argument $argsText -WorkingDirectory (Split-Path -Parent $worker)
    $trig=New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 2)
    $principal=New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
    $settings=New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
    Register-ScheduledTask -TaskName $name -TaskPath '\' -Description $desc -Action $act -Trigger $trig -Settings $settings -Principal $principal | Out-Null
  } elseif ($mode -eq 'uninstall' -and $job) {
    Unregister-ScheduledTask -InputObject $job -Confirm:$false
  } elseif ($mode -in @('enable','disable','test')) {
    if (!$job) {throw 'No registered task. Run install --apply first.'}
    if ($mode -eq 'enable') {Enable-ScheduledTask -InputObject $job | Out-Null}
    if ($mode -eq 'disable') {Disable-ScheduledTask -InputObject $job | Out-Null}
    if ($mode -eq 'test') {Start-ScheduledTask -InputObject $job}
  }
}
$job=Read-ReliefTask
if (!$job) {
  if ($mode -eq 'install' -and $env:RWM_APPLY -eq '1') {throw 'Task was not registered.'}
  [pscustomobject]@{name=$name;registered=$false} | ConvertTo-Json -Compress
} else {
  $info=Get-ScheduledTaskInfo -InputObject $job
  [pscustomobject]@{name=$name;registered=$true;state=[string]$job.State;interval=$job.Triggers[0].Repetition.Interval;
   next=$info.NextRunTime.ToString('s');last=$info.LastRunTime.ToString('s');result=$info.LastTaskResult;
   level=[string]$job.Principal.RunLevel;login=[string]$job.Principal.LogonType;worker=$job.Actions[0].Arguments} | ConvertTo-Json -Compress
}
'''
def main():
    parser=argparse.ArgumentParser(description='Manage the RelieveWindowsMemory task for this signed-in user.',
         epilog='Example: python task.py install --apply. Exit 0 checked, 1 task error, 2 syntax error.')
    parser.add_argument('mode',choices=['status','install','disable','enable','test','uninstall'])
    group=parser.add_mutually_exclusive_group()
    group.add_argument('--apply',action='store_true',help='perform requested action, otherwise read only')
    group.add_argument('--dry-run',action='store_true',help='inspect without changing anything')
    args=parser.parse_args()
    if args.mode=='status' and args.apply: parser.error('status is read only')
    worker=Path(__file__).resolve().with_name('memory.py')
    exe=Path(sys.executable).with_name('pythonw.exe')
    if args.mode=='install':
        if not exe.is_file(): raise RuntimeError('Use Windows Python with pythonw.exe.')
        subprocess.run([sys.executable,'-I','-B',str(worker),'status'],check=True,stdout=subprocess.DEVNULL)
    env=dict(os.environ,RWM_MODE=args.mode,RWM_APPLY='1' if args.apply else '0',RWM_PY=str(exe),RWM_WORKER=str(worker))
    host=Path(os.environ['SystemRoot'])/'System32/WindowsPowerShell/v1.0/powershell.exe'
    result=subprocess.run([str(host),'-NoProfile','-NonInteractive','-Command',PS],env=env,
                          capture_output=True,encoding='utf8',errors='replace',timeout=40)
    if result.returncode: raise RuntimeError(result.stderr.strip()[:800])
    data=json.loads(result.stdout)
    data.update(request=args.mode,apply=args.apply)
    pulse=Path(os.environ['LOCALAPPDATA'])/'RelieveWindowsMemory/watch.json'
    if pulse.is_file(): data['last_check']=json.loads(pulse.read_text(encoding='utf8'))
    print(json.dumps(data))
if __name__=='__main__':
    try: main()
    except Exception as e:
        print(f'Check Task Scheduler and current user permissions: {e}',file=sys.stderr)
        sys.exit(1)

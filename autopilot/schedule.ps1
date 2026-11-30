# Registers the autopilot jobs in Windows Task Scheduler. Called by schedule.sh, which reads the times from
# config.sh and writes them to a jobs file (name<TAB>trigger<TAB>job args per line). Run ./schedule.sh, not this.
#   -Action install  registers every job in the file and removes other tasks in the folder
#   -Action remove   removes every task in the folder
#   -Action show     lists the tasks in the folder
# Jobs run only while you are logged in; a run missed while the laptop slept starts when it wakes.
param(
    [ValidateSet('install', 'remove', 'show')][string]$Action = 'show',
    [string]$JobsFile = '',
    [string]$Bash = '',
    [string]$Folder = '\oss-autopilot\'
)

$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$vbs = Join-Path $dir 'hidden.vbs'
$days = @{ Sun = 'Sunday'; Mon = 'Monday'; Tue = 'Tuesday'; Wed = 'Wednesday'; Thu = 'Thursday'; Fri = 'Friday'; Sat = 'Saturday' }

function New-JobTrigger($spec) {
    $p = $spec -split '\s+'
    switch ($p[0]) {
        'every' {
            # Every N hours, starting at the next multiple of N (so a 4 h job runs at 00, 04, 08 ...).
            $n = [int]($p[1].TrimEnd('h'))
            $start = (Get-Date).Date.AddHours([int][math]::Ceiling((Get-Date).Hour / [double]$n) * $n)
            return New-ScheduledTaskTrigger -Once -At $start -RepetitionInterval (New-TimeSpan -Hours $n)
        }
        'daily' { return New-ScheduledTaskTrigger -Daily -At $p[1] }
        'weekly' { return New-ScheduledTaskTrigger -Weekly -DaysOfWeek $days[$p[1]] -At $p[2] }
    }
    throw "unknown trigger '$spec'"
}

function Add-Job($name, $job, $trigger) {
    $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries `
        -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 8)
    $arg = "`"$vbs`" "
    if ($Bash) { $arg += "--bash `"$Bash`" " }
    $act = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument ($arg + $job)
    Register-ScheduledTask -TaskPath $Folder -TaskName $name -Action $act -Trigger $trigger `
        -Settings $settings -Description "oss-autopilot $job" -Force | Out-Null
    Write-Output "registered $Folder$name"
}

switch ($Action) {
    'install' {
        if (-not $JobsFile -or -not (Test-Path $JobsFile)) { throw 'install needs -JobsFile (run ./schedule.sh install)' }
        $jobs = Get-Content -Encoding UTF8 $JobsFile | Where-Object { $_.Trim() } | ForEach-Object {
            $c = $_ -split "`t"
            [pscustomobject]@{ Name = $c[0]; Trigger = $c[1]; Job = $c[2] }
        }
        # Tasks in the folder that are no longer in the list (a time removed from config.sh) go away.
        Get-ScheduledTask -TaskPath $Folder -ErrorAction SilentlyContinue |
            Where-Object { $jobs.Name -notcontains $_.TaskName } |
            ForEach-Object { Unregister-ScheduledTask -TaskPath $Folder -TaskName $_.TaskName -Confirm:$false; Write-Output "removed $Folder$($_.TaskName)" }
        foreach ($j in $jobs) { Add-Job $j.Name $j.Job (New-JobTrigger $j.Trigger) }
    }
    'remove' {
        Get-ScheduledTask -TaskPath $Folder -ErrorAction SilentlyContinue |
            Unregister-ScheduledTask -Confirm:$false
        Write-Output "removed all tasks in $Folder"
    }
}
Get-ScheduledTask -TaskPath $Folder -ErrorAction SilentlyContinue | ForEach-Object {
    $i = $_ | Get-ScheduledTaskInfo
    '{0,-22} {1,-8} next {2}  last {3} ({4})' -f $_.TaskName, $_.State, $i.NextRunTime, $i.LastRunTime, $i.LastTaskResult
}

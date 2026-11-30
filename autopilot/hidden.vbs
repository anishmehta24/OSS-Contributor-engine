' Task Scheduler launcher: runs run.sh <job> from this folder in Git Bash, with no console window.
' Usage: wscript.exe hidden.vbs [--bash "C:\...\Git\bin\bash.exe"] <reviews|contribute|status|discover> [args]
' Without --bash it uses Git for Windows in Program Files. schedule.sh always passes --bash.
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
bash = sh.ExpandEnvironmentStrings("%ProgramW6432%")
If bash = "%ProgramW6432%" Then bash = sh.ExpandEnvironmentStrings("%ProgramFiles%")
bash = bash & "\Git\bin\bash.exe"
first = 0
If WScript.Arguments.Count >= 2 Then
  If WScript.Arguments(0) = "--bash" Then
    bash = WScript.Arguments(1)
    first = 2
  End If
End If
job = ""
For i = first To WScript.Arguments.Count - 1
  job = job & " " & WScript.Arguments(i)
Next
' Git Bash takes C:/... paths; quote it in case the folder has spaces.
runSh = Replace(fso.GetParentFolderName(WScript.ScriptFullName), "\", "/") & "/run.sh"
sh.Run """" & bash & """ -lc ""'" & runSh & "'" & job & """", 0, True

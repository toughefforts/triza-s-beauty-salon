Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "c:\Users\sachi\Desktop\TBS"
WshShell.Run "node scripts\local-postgres.mjs", 0, False

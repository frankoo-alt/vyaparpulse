@echo off
echo Rebuilding VyaparPulse frontend...
cd /d %~dp0..\frontend
call npm run build
if errorlevel 1 exit /b 1

echo Compiling VyaparPulse.exe launcher...
set CSC=C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe
"%CSC%" /nologo /target:winexe /optimize+ /out:"%~dp0..\VyaparPulse.exe" /win32icon:"%~dp0vyaparpulse.ico" /r:System.Windows.Forms.dll "%~dp0VyaparPulseLauncher.cs"
if errorlevel 1 exit /b 1

echo Done! Launch ..\VyaparPulse.exe

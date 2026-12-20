@echo off
rem Riwaq E3 v4.2 - lossless merge of the 6 x 1080p parts into one master file (Windows).
rem Video: the (video-only) parts are joined bit-for-bit. Audio: taken whole from E3_v4.2_MIX_master.m4a (the approved mix),
rem so there is no AAC-priming re-alignment and no offset at all. Nothing is re-encoded.
cd /d "%~dp0"
set "OUT=E3_v4.2_1080p_MASTER.mp4"
set "AUD=E3_v4.2_MIX_master.m4a"
where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo ffmpeg is not installed. Open PowerShell and run:  winget install Gyan.FFmpeg
  echo Then close and run this file again.
  pause
  exit /b 1
)
if exist parts_list.txt del parts_list.txt
for %%i in (00 01 02 03 04 05) do (
  if not exist "E3_v4.2_1080p_part%%i.mp4" (
    echo Missing E3_v4.2_1080p_part%%i.mp4 - put all 6 parts in this folder.
    if exist parts_list.txt del parts_list.txt
    pause
    exit /b 1
  )
  echo file 'E3_v4.2_1080p_part%%i.mp4'>> parts_list.txt
)
if not exist "%AUD%" (
  echo Missing %AUD% - put it in this folder too.
  del parts_list.txt
  pause
  exit /b 1
)
echo Merging 6 parts + %AUD% into %OUT% (lossless, about 1 minute)...
ffmpeg -nostdin -v error -y -f concat -safe 0 -auto_convert 0 -i parts_list.txt -i "%AUD%" -map 0:v -map 1:a -c copy -movflags +faststart "%OUT%"
if errorlevel 1 (
  echo Merge FAILED.
  pause
  exit /b 1
)
del parts_list.txt
echo Done: %OUT%  (expected length 14:01.67, 503,897,534 bytes)
pause

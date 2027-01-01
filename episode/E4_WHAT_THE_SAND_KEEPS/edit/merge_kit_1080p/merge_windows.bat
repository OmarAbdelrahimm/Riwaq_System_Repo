@echo off
rem Riwaq E4 REVIEW v2 - lossless merge of the 5 x 1080p parts into one master file (Windows).
rem Video: the (video-only) parts are joined bit-for-bit. Audio: taken whole from E4_REVIEW_v2_MIX_master.m4a (the v2 review mix),
rem so there is no AAC-priming re-alignment and no offset at all. Nothing is re-encoded.
cd /d "%~dp0"
set "OUT=E4_REVIEW_v2_1080p_MASTER.mp4"
set "AUD=E4_REVIEW_v2_MIX_master.m4a"
where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo ffmpeg is not installed. Open PowerShell and run:  winget install Gyan.FFmpeg
  echo Then close and run this file again.
  pause
  exit /b 1
)
if exist parts_list.txt del parts_list.txt
for %%i in (00 01 02 03 04) do (
  if not exist "E4_REVIEW_v2_1080p_part%%i.mp4" (
    echo Missing E4_REVIEW_v2_1080p_part%%i.mp4 - put all 5 parts in this folder.
    if exist parts_list.txt del parts_list.txt
    pause
    exit /b 1
  )
  echo file 'E4_REVIEW_v2_1080p_part%%i.mp4'>> parts_list.txt
)
if not exist "%AUD%" (
  echo Missing %AUD% - put it in this folder too.
  del parts_list.txt
  pause
  exit /b 1
)
echo Merging 5 parts + %AUD% into %OUT% (lossless, about 1 minute)...
ffmpeg -nostdin -v error -y -f concat -safe 0 -auto_convert 0 -i parts_list.txt -i "%AUD%" -map 0:v -map 1:a -c copy -movflags +faststart "%OUT%"
if errorlevel 1 (
  echo Merge FAILED.
  pause
  exit /b 1
)
del parts_list.txt
echo Done: %OUT%  (expected length 11:21.07, 383,454,797 bytes)
pause

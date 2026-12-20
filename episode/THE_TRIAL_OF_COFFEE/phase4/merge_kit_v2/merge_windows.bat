@echo off
rem Riwaq E2 - lossless merge of the 9 x 1080p parts into one master file (Windows).
rem Video is copied bit-for-bit; audio is copied and re-aligned by 1024 samples (AAC priming) - no re-encode.
cd /d "%~dp0"
set "OUT=E2_v2_FINAL_1080p_MASTER.mp4"
where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo ffmpeg is not installed. Open PowerShell and run:  winget install Gyan.FFmpeg
  echo Then close and run this file again.
  pause
  exit /b 1
)
if exist parts_list.txt del parts_list.txt
for %%i in (00 01 02 03 04 05 06 07 08) do (
  if not exist "E2_v2_FINAL_1080p_part%%i.mp4" (
    echo Missing E2_v2_FINAL_1080p_part%%i.mp4 - put all 9 parts in this folder.
    if exist parts_list.txt del parts_list.txt
    pause
    exit /b 1
  )
  echo file 'E2_v2_FINAL_1080p_part%%i.mp4'>> parts_list.txt
)
echo Merging 9 parts into %OUT% (lossless, about 1 minute)...
ffmpeg -v error -y -f concat -safe 0 -i parts_list.txt -itsoffset -0.021333 -f concat -safe 0 -i parts_list.txt -map 0:v -map 1:a -c copy -movflags +faststart "%OUT%"
if errorlevel 1 (
  echo Merge FAILED.
  pause
  exit /b 1
)
del parts_list.txt
echo Done: %OUT%  (expected length 12:25)
pause

!macro NSIS_HOOK_POSTINSTALL
  ; 1. Clean up legacy Electron installation so old taskbar/shortcuts don't launch the old app
  IfFileExists "$LOCALAPPDATA\Programs\limbus-tracker\Limbus Tracker.exe" 0 +4
    nsExec::ExecToLog 'taskkill /F /IM "Limbus Tracker.exe"'
    Sleep 400
    RMDir /r "$LOCALAPPDATA\Programs\limbus-tracker"

  ; 2. Retarget existing Taskbar pin (if present) so it launches the new Rust binary
  IfFileExists "$APPDATA\Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\Limbus Tracker.lnk" 0 +2
    CreateShortCut "$APPDATA\Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\Limbus Tracker.lnk" "$INSTDIR\limbus-tracker.exe" "" "$INSTDIR\limbus-tracker.exe" 0

  ; 3. Retarget Desktop shortcut (if present)
  IfFileExists "$DESKTOP\Limbus Tracker.lnk" 0 +2
    CreateShortCut "$DESKTOP\Limbus Tracker.lnk" "$INSTDIR\limbus-tracker.exe" "" "$INSTDIR\limbus-tracker.exe" 0

  ; 4. Auto-launch the updated Rust app after silent (/S) in-app updates
  IfSilent 0 +2
    Exec '"$INSTDIR\limbus-tracker.exe"'
!macroend

; Changes to electron-builder's standard Windows installer (tools/pack-desktop.mjs).

; A welcome page with the game's picture.
!macro customWelcomePage
  !insertmacro MUI_PAGE_WELCOME
!macroend

; Always installs for the person installing it: no question about other users, and no administrator password.
!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

; The standard check for a running copy can say the game is open when it is not. This one asks any open copy
; to close, which makes the game save first, waits a moment only if there was one, and carries on.
!macro customCheckAppRunning
  nsExec::Exec '"$SYSDIR\taskkill.exe" /im "${APP_EXECUTABLE_FILENAME}"'
  Pop $0
  ${If} $0 == 0
    Sleep 3000
  ${EndIf}
!macroend

; Older TAGASUBAYBAY versions launch updates with --updated but omit /S.
!macro customInit
  ${if} ${isUpdated}
    SetSilent silent
  ${endIf}
!macroend

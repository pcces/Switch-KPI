@echo off
set "SWITCH_KPI_ROSS=1"
set "ROSS_TSL_PORT=4492"
set "ROSS_TSL_DISPLAY=5000"
rem Optional: set ROSS_TSL_SENDER to the switcher frame IPv4 address.
start "" "%~dp0Switch KPI.exe"

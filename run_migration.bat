@echo off
echo Running QOM Migration...
set PGPASSWORD=1234
psql -U postgres -h localhost -d ptms_UAT -f add_qom_columns.sql
pause

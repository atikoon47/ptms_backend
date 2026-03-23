@echo off
echo Adding criteria_scores column...
set PGPASSWORD=1234
psql -U postgres -h localhost -d ptms_UAT -f add_criteria_scores_only.sql
pause

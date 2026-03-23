@echo off
echo Checking video data...
set PGPASSWORD=1234
psql -U postgres -h localhost -d ptms_UAT -c "SELECT id, body_part, ai_score, qom_score, criteria_scores, analyzed_at, upload_date FROM patient_video ORDER BY upload_date DESC LIMIT 5;"
pause

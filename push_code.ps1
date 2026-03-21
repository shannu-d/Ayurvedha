$env:GIT_TERMINAL_PROMPT = "0" # Disable prompts to avoid hanging
Write-Host "Staging files..."
git add .
Write-Host "Creating commit..."
git commit -m "Feat: Add Symptom Checker, Dosha Quiz, and Doctor Finder"
Write-Host "Pulling from remote..."
$pullResult = git pull origin main --rebase 2>&1
$pullResult | Out-File -FilePath pull_log.txt -Encoding utf8
if ($LASTEXITCODE -ne 0) {
    Write-Host "Pull failed or conflict detected. See pull_log.txt"
    exit $LASTEXITCODE
}
Write-Host "Pushing to remote..."
$pushResult = git push origin main 2>&1
$pushResult | Out-File -FilePath push_log.txt -Encoding utf8
if ($LASTEXITCODE -ne 0) {
    Write-Host "Push failed. See push_log.txt"
    exit $LASTEXITCODE
}
Write-Host "Success!"

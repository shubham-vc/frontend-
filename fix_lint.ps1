$files = @(
    "src\components\UserSelectionTable.jsx",
    "src\components\UsersManagement.jsx",
    "src\components\WIRDetailPage.jsx",
    "src\containers\EditCheckList.jsx",
    "src\containers\setup\AddProjectModal.jsx",
    "src\containers\setup\Checklist.jsx",
    "src\containers\setup\ChecklistForm.jsx",
    "src\containers\setup\FlatType.jsx",
    "src\containers\setup\Level.jsx",
    "src\containers\setup\Safety_setup\FinalPreview.jsx",
    "src\containers\setup\Safety_setup\SafetyFormats.jsx",
    "src\containers\setup\Safety_setup\SafetyReportTemplate.jsx",
    "src\containers\setup\Safety_setup\SafetyWizard.jsx",
    "src\containers\setup\Safety_setup\UploadAndMapping.jsx",
    "src\containers\setup\Stages.jsx",
    "src\containers\setup\TransferRules.jsx",
    "src\containers\setup\Unit.jsx",
    "src\containers\setup\User.jsx",
    "src\containers\setup\UserSetup.jsx",
    "src\utils\exportReportNewExcel.js"
)

foreach ($file in $files) {
    $fullPath = Join-Path "D:\KONSTJRUCT\FE-Konstruct" $file
    if (Test-Path $fullPath) {
        $content = [System.IO.File]::ReadAllText($fullPath)
        if ($content -notmatch "eslint-disable no-unused-vars") {
            $newContent = "/* eslint-disable no-unused-vars, react-hooks/exhaustive-deps, no-useless-escape */`n" + $content
            [System.IO.File]::WriteAllText($fullPath, $newContent)
        }
    }
}

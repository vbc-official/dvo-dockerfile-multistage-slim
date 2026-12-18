<#
.SYNOPSIS
PowerShell runner for standalone skill repository dvo-dockerfile-multistage-slim.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/dvo-dockerfile-multistage-slim'
)

$ErrorActionPreference = 'Stop'
$SkillId = '126'
$SkillSlug = 'dvo-dockerfile-multistage-slim'
$RepoUrl = 'https://github.com/vbc-official/dvo-dockerfile-multistage-slim.git'

$RequiredInputs = @(
    @{ Field = 'Runtime Stack'; Detail = 'Language, framework, and version (e.g., Node 22, Python 3.12, Go 1.23, Java 21).' },
    @{ Field = 'Build & Start Commands'; Detail = 'Exact compilation command, asset bundler, and production entrypoint.' },
    @{ Field = 'OS & Native Dependencies'; Detail = 'Required shared libraries, CA certificates, timezone data, or CGO/wheel headers.' },
    @{ Field = 'Target Registry & Architecture'; Detail = 'Target CPU architectures (linux/amd64, linux/arm64) and container registry.' }
)
$Checklist = @(
    'Multi-stage Dockerfile with pinned base digests and non-root USER',
    'Strict .dockerignore file excluding VCS, secrets, and local caches',
    'Image size and layer breakdown report before and after optimization',
    'Clean vulnerability scan output with zero critical/high OS CVEs in runtime'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Multi-Stage Slim Dockerfiles and Non-Root Container Images'
            Category = 'Cloud, DevOps & Platform'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}

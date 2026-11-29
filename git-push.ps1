param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$MessageParts
)

$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

$CommitMessage = ($MessageParts -join " ").Trim()

if ($CommitMessage) {
    node "$PSScriptRoot\scripts\git-push.mjs" $CommitMessage
} else {
    node "$PSScriptRoot\scripts\git-push.mjs"
}

import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const REPO_URL = 'https://github.com/dbutje/zipfelreisch.git';
const DEFAULT_BRANCH = 'main';
const ROOT_DIR = process.cwd();

function run(cmd, options = {}) {
  return execSync(cmd, {
    cwd: ROOT_DIR,
    stdio: options.silent ? 'pipe' : 'inherit',
    encoding: 'utf8',
    ...options,
  });
}

function runSilent(cmd) {
  try {
    return execSync(cmd, {
      cwd: ROOT_DIR,
      stdio: 'pipe',
      encoding: 'utf8',
    }).trim();
  } catch {
    return '';
  }
}

function askQuestion(query) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) =>
    rl.question(query, (ans) => {
      rl.close();
      resolve(ans.trim());
    })
  );
}

function getTimestamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
}

async function main() {
  console.log('\n========================================================');
  console.log('  OPERATION ZIPFELKRÖTENFROSCH // GITHUB SYNC UTILITY');
  console.log('========================================================\n');

  // 1. Ensure Git is initialized
  if (!fs.existsSync(path.join(ROOT_DIR, '.git'))) {
    console.log('[1/5] Initializing local Git repository on branch "main"...');
    run(`git init -b ${DEFAULT_BRANCH}`);
  } else {
    console.log('[1/5] Local Git repository detected.');
  }

  // Ensure current branch is named 'main' if unborn or on master
  let currentBranch = runSilent('git branch --show-current');
  if (!currentBranch) {
    run(`git checkout -B ${DEFAULT_BRANCH}`);
    currentBranch = DEFAULT_BRANCH;
  }

  // 2. Ensure remote 'origin' is set to https://github.com/dbutje/zipfelreisch.git
  const existingRemote = runSilent('git remote get-url origin');
  if (!existingRemote) {
    console.log(`[2/5] Adding remote origin -> ${REPO_URL}`);
    run(`git remote add origin ${REPO_URL}`);
  } else if (
    existingRemote.replace(/\.git$/, '').toLowerCase() !==
    REPO_URL.replace(/\.git$/, '').toLowerCase()
  ) {
    console.log(`[2/5] Updating remote origin (${existingRemote} -> ${REPO_URL})`);
    run(`git remote set-url origin ${REPO_URL}`);
  } else {
    console.log(`[2/5] Remote origin verified: ${existingRemote}`);
  }

  // 3. Ensure excluded/sensitive files are never staged in the index
  console.log('[3/5] Verifying .gitignore rules and staging changes...');
  runSilent('git rm -r --cached --ignore-unmatch .env dist node_modules data/*.sqlite data/*.sqlite-wal data/*.sqlite-shm');
  run('git add -A');

  const statusOutput = runSilent('git status --short');
  if (!statusOutput) {
    console.log('\n[INFO] Working tree is clean (no new file modifications to commit).');
  } else {
    console.log('\n--- Staged Changes ---');
    console.log(statusOutput);
    console.log('----------------------\n');

    // 4. Determine commit message from CLI args or interactive prompt
    const cliArgs = process.argv.slice(2).join(' ').trim();
    const defaultMsg = `Update Operation Zipfelkrötenfrosch (${getTimestamp()})`;
    let commitMsg = cliArgs;

    if (!commitMsg) {
      if (process.stdin.isTTY) {
        const answer = await askQuestion(
          `[4/5] Enter commit message (press Enter for "${defaultMsg}"): `
        );
        commitMsg = answer || defaultMsg;
      } else {
        commitMsg = defaultMsg;
      }
    } else {
      console.log(`[4/5] Using commit message: "${commitMsg}"`);
    }

    const commitRes = spawnSync('git', ['commit', '-m', commitMsg], {
      cwd: ROOT_DIR,
      stdio: 'inherit',
    });
    if (commitRes.status !== 0) {
      console.error('\n[ERROR] git commit failed.');
      process.exit(commitRes.status || 1);
    }
  }

  // 5. Push to GitHub
  console.log(`\n[5/5] Pushing branch "${currentBranch}" to ${REPO_URL}...`);
  const pushRes = spawnSync('git', ['push', '-u', 'origin', currentBranch], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });

  if (pushRes.status !== 0) {
    console.log('\n[WARN] Direct push was rejected (remote may contain commits not present locally).');
    console.log('Attempting "git pull --rebase origin ' + currentBranch + '" before retrying push...');
    const pullRes = spawnSync('git', ['pull', '--rebase', 'origin', currentBranch], {
      cwd: ROOT_DIR,
      stdio: 'inherit',
    });
    if (pullRes.status === 0) {
      const retryPush = spawnSync('git', ['push', '-u', 'origin', currentBranch], {
        cwd: ROOT_DIR,
        stdio: 'inherit',
      });
      if (retryPush.status === 0) {
        console.log('\n[SUCCESS] Changes successfully rebased and pushed to GitHub!');
        process.exit(0);
      }
    }
    console.error(
      '\n[ERROR] Push failed. Please verify your GitHub authentication and remote branch history.'
    );
    process.exit(1);
  }

  console.log('\n[SUCCESS] All changes pushed to https://github.com/dbutje/zipfelreisch!');
}

main().catch((err) => {
  console.error('\n[ERROR]', err.message || err);
  process.exit(1);
});

---
title: "Working With Multiple Git Accounts: Separate SSH Keys, Per-Folder Identity, and Pushing as the Right User"
description: "How to use a work and a personal GitHub account on the same machine: HTTPS with the GitHub CLI first, then SSH with separate keys and host aliases, folder-based git identities with includeIf, and how to make sure every commit and push goes out under the account you choose."
pubDate: 2026-10-07
tags: ["Git", "GitHub", "SSH", "Developer Setup", "Productivity"]
category: ["DevOps", "Git"]
draft: false
featured: false
readingTime: "9 min read"
---

<figure class="post-figure post-figure-hero">
  <img src="/blog/multiple-git-accounts-ssh-setup/cover.svg" alt="Two folders, work and personal, each map to their own Git identity and SSH host alias, so each repository pushes to the matching GitHub account." width="1200" height="630" />
  <figcaption>Each folder and SSH alias maps to one account, so nothing needs switching by hand.</figcaption>
</figure>

## Overview

Many developers have two GitHub accounts: one for work and one for personal projects. Git makes this harder than it should be, because it does not keep one identity per machine. Each commit carries an author name and email, and each push is authenticated with a key or token. If you do not set up both parts, you end up with commits under the wrong name, or a push that fails with `Permission denied` because GitHub received the wrong key.

This post walks through a setup that solves both problems, in two parts:

1. **HTTPS with the GitHub CLI**, the simpler option. It works well when you use one account at a time.
2. **SSH with separate keys and host aliases**, the more reliable option when you need two accounts on the same machine at once, with each repository using a fixed account.

Both parts share the same folder-based commit identity, so you set that up once.

The example uses two accounts, `work-user` and `personal-user`. Replace them with your own usernames and emails.

## Understand the two identities first

Git uses two different identities, and they are easy to confuse.

| What | Where it comes from | What it controls |
|---|---|---|
| **Commit author** | `user.name` and `user.email` in git config | The name and email written into each commit |
| **Push identity** | The HTTPS token or SSH key used for the remote | Which GitHub account is allowed to push |

They are set separately, so you can get a mismatch. For example, you might commit with your work email but push with your personal key. GitHub then accepts the push, but the commits do not link to the account you expected. For the setup to work, both identities must point to the same account. Keep that goal in mind through the steps below.

<figure class="post-figure">
  <img src="/blog/multiple-git-accounts-ssh-setup/identity-split.svg" alt="Two chains. The commit author comes from git config and is written into each commit. The push identity comes from the SSH key or token and decides which account can push." width="960" height="480" loading="lazy" />
  <figcaption>Git stores these two identities separately, so both must be set.</figcaption>
</figure>

## Part 1: HTTPS with the GitHub CLI

HTTPS uses a token instead of a key. The GitHub CLI (`gh`) stores the token for each account and gives it to Git when you push.

### Step 1: Install the GitHub CLI and log in to each account

Install `gh` from [cli.github.com](https://cli.github.com/) or with Homebrew (`brew install gh`). Then log in once for each account:

```bash
gh auth login
# Choose GitHub.com, then HTTPS, then log in with your browser.
# Sign in as work-user.

gh auth login
# Run it again and sign in as personal-user.
```

Each `gh auth login` adds another account. Confirm that both are stored and see which one is active:

```bash
gh auth status
```

### Step 2: Let Git use `gh` for credentials

Tell Git to fetch credentials from `gh` for `github.com`:

```bash
gh auth setup-git
```

After this, `git push` and `git pull` over HTTPS use the token of the active `gh` account, and you do not get a password prompt.

### Step 3: Set the commit identity for each folder

Commit identity works the same way for HTTPS and SSH, so the folder setup is covered once in [Set the commit identity for each folder](#set-the-commit-identity-for-each-folder) below. Complete that step before you continue.

### Step 4: Choose the account that pushes

With HTTPS, the active `gh` account decides who pushes, and that choice applies to every repository on the machine. Switch before you work:

```bash
gh auth switch
# Pick work-user or personal-user from the list.

gh auth status
# Check that the account marked "Active account: true" is the one you want.
```

Clone with the normal HTTPS address. The URL does not name an account, so the active account is used:

```bash
git clone https://github.com/company-org/billing-service.git
git clone https://github.com/personal-user/sammbasiva-dev-site.git
```

**Limit of this approach:** you cannot use two accounts in two repositories at the same time. If you need that, use Part 2.

## Part 2: SSH with separate keys and host aliases

SSH lets each repository reach GitHub with a fixed key, so two accounts can work side by side.

### Step 1: Create one SSH key per account

Create a separate key for each account. Use the email address of that account as the comment.

```bash
ssh-keygen -t ed25519 -C "work@company.com" -f ~/.ssh/id_ed25519_work
ssh-keygen -t ed25519 -C "personal@example.com" -f ~/.ssh/id_ed25519_personal
```

Press Enter to skip the passphrase, or set one for better security. This creates a private key (`id_ed25519_work`) and a public key (`id_ed25519_work.pub`) for each account.

Add each **public** key to the matching GitHub account under **Settings → SSH and GPG keys → New SSH key**. Make sure you are signed in to the correct account for each key. GitHub does not allow the same key on two accounts, so each account needs its own key.

Copy a public key to the clipboard if you need it:

```bash
pbcopy < ~/.ssh/id_ed25519_work.pub
```

### Step 2: Add host aliases in `~/.ssh/config`

Both accounts talk to `github.com`, so SSH needs a way to tell them apart. Give each account its own host alias that points to `github.com` with a specific key.

Open `~/.ssh/config` (create it if it does not exist) and add:

```sshconfig
# Work account
Host github-work
  HostName github.com
  User git
  IdentityFile ~/.ssh/id_ed25519_work
  IdentitiesOnly yes

# Personal account
Host github-personal
  HostName github.com
  User git
  IdentityFile ~/.ssh/id_ed25519_personal
  IdentitiesOnly yes

# Defaults for every host
Host *
  AddKeysToAgent yes
  UseKeychain yes
```

`IdentitiesOnly yes` matters. Without it, SSH may offer every key in your agent, and GitHub will accept the first one that matches an account. This is the most common cause of pushing to the wrong account. `UseKeychain` is a macOS option that stores the passphrase in the Keychain. Remove it on Linux or Windows.

Load the keys into the agent. On macOS:

```bash
ssh-add --apple-use-keychain ~/.ssh/id_ed25519_work
ssh-add --apple-use-keychain ~/.ssh/id_ed25519_personal
```

Test each alias. GitHub replies with the username that matches the key:

```bash
ssh -T git@github-work
# Hi work-user! You've successfully authenticated, but GitHub does not provide shell access.

ssh -T git@github-personal
# Hi personal-user! You've successfully authenticated, but GitHub does not provide shell access.
```

If the username in the reply is not the one you expected, the key is attached to the wrong account. Fix that before you go on.

<figure class="post-figure">
  <img src="/blog/multiple-git-accounts-ssh-setup/ssh-host-alias.svg" alt="The remote uses the alias github-work. The matching Host block points to the work key file, IdentitiesOnly offers only that key, and GitHub accepts it for work-user." width="960" height="480" loading="lazy" />
  <figcaption>The alias in the remote selects the Host block, and the block selects the key.</figcaption>
</figure>

### Step 3: Point each repository at the right host alias

When you clone, replace `github.com` with your alias. The alias tells SSH which key to use.

```bash
# Work repository
git clone git@github-work:company-org/billing-service.git

# Personal repository
git clone git@github-personal:personal-user/sammbasiva-dev-site.git
```

If you already cloned a repository with the normal `github.com` address, change its remote:

```bash
git remote set-url origin git@github-personal:personal-user/sammbasiva-dev-site.git
git remote -v
```

### Step 4: Use one account for a repository

Sometimes you want a single repository to use one account, even if it sits in a folder that normally uses another one. Set the identity and the remote for that repository only:

```bash
cd ~/work/some-open-source-project

# Commit author for this repository only
git config user.name "Personal Name"
git config user.email "personal@example.com"

# Push with the personal key for this repository only
git remote set-url origin git@github-personal:personal-user/some-open-source-project.git
```

A repository-level setting in `.git/config` overrides the global and `includeIf` values, so the rest of your projects are not affected.

If you want one account to be the default everywhere and use the other only in a few places, flip the setup: keep your main account in `~/.gitconfig` and add an `includeIf` rule for the folders that need the second account.

## Set the commit identity for each folder

Next, tell Git which name and email to use for each project. The cleanest way is to organize your projects by folder and use `includeIf` in `~/.gitconfig`. This applies to both HTTPS and SSH.

Suppose your layout looks like this:

```text
~/work/        # all work repositories
~/personal/    # all personal repositories
```

Set your default identity in `~/.gitconfig`, then include a different file for each folder:

```ini
# ~/.gitconfig
[user]
  name = Personal Name
  email = personal@example.com

[includeIf "gitdir:~/work/"]
  path = ~/.gitconfig-work

[includeIf "gitdir:~/personal/"]
  path = ~/.gitconfig-personal
```

Create the work identity file:

```ini
# ~/.gitconfig-work
[user]
  name = Work Name
  email = work@company.com
```

Create the personal identity file:

```ini
# ~/.gitconfig-personal
[user]
  name = Personal Name
  email = personal@example.com
```

Two details to get right:

- The `gitdir:` path must end with a slash (`~/work/`). Without it, the rule may not match.
- `includeIf` only applies to repositories inside that folder. A repository cloned somewhere else, such as `~/Downloads`, uses the default identity.

<figure class="post-figure">
  <img src="/blog/multiple-git-accounts-ssh-setup/includeif-folders.svg" alt="Repositories under ~/work/ match the work includeIf rule and load ~/.gitconfig-work. Repositories under ~/personal/ load ~/.gitconfig-personal. Other folders match no rule and use the default identity." width="960" height="480" loading="lazy" />
  <figcaption>The rule that matches a repository's folder decides its identity.</figcaption>
</figure>

## Check that commits and pushes use the right account

Before you commit, check the author that Git will use and where each setting comes from:

```bash
git config --show-origin user.name
git config --show-origin user.email
```

The `--show-origin` flag prints the file that supplied each value, which makes it easy to see whether `includeIf` matched.

After you commit, check the author on the commit:

```bash
git log -1 --format='Author: %an <%ae>'
```

Then check the push account, using the method you chose:

```bash
# HTTPS: the account marked "Active account: true" will push
gh auth status

# SSH: the username in the reply will be the one that pushes
git remote -v
ssh -T git@github-personal
```

If the remote shows `github-personal` and the test prints the personal username, the push will go out under that account.

## Troubleshooting

**`Permission denied (publickey)`**
The key is not loaded, or SSH is offering the wrong key. Run `ssh -vT git@github-work` to see which keys SSH tries. Confirm that `IdentitiesOnly yes` is in the matching host block and that the key is added with `ssh-add -l`.

**`Repository not found` on a repository you can see in the browser**
The remote is using the wrong alias. The key belongs to an account that does not have access to the repository. Run `git remote -v` and `ssh -T` with that alias.

**`403` or permission denied on HTTPS push**
The active `gh` account does not have access to the repository. Run `gh auth status` and switch with `gh auth switch`.

**Commits show the wrong name or email**
Run `git config --show-origin user.email`. The usual causes are a missing trailing slash in `gitdir:`, a repository cloned outside the folder you expected, or a repository-level `user.email` that was set earlier and still applies.

**GitHub says the key is already in use**
A key can belong to only one account. Generate a new key for the second account and add it to that account.

## Summary

- **HTTPS first:** log in to each account with `gh auth login`, run `gh auth setup-git`, and switch the active account with `gh auth switch`. Good for one account at a time.
- **SSH for two accounts at once:** create one SSH key per GitHub account, add each public key to the matching account, and use host aliases in `~/.ssh/config` with `IdentitiesOnly yes`.
- Use `includeIf` in `~/.gitconfig` to set the commit identity for each folder, whichever method you use.
- For a repository that must use one account under SSH, set `user.name`, `user.email`, and the remote in that repository.
- Check with `git config --show-origin`, `git log`, `gh auth status` or `ssh -T`, before you push.

With these steps, each repository has one clear account for commits and pushes, and you do not need to switch anything by hand.

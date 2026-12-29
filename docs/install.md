# Install BevelBay and build your first app

**English** · [简体中文](install.zh-CN.md)

Start in an empty project. Otherwise check your [client’s Skill directories](#which-paths-did-we-test), `.agents/skills/` and the project’s `skills-lock.json`. If you find BevelBay files, local edits or a BevelBay lock entry, [check the existing copy](#existing-projects-and-offline-installation) before installing anything.

## 1. Install from the project root

For offline installation, use the [matching source package](#existing-projects-and-offline-installation). For the public **default branch**, run this in a terminal.

```sh
npx skills add syhasnoname/bevelbay
```

To pin BevelBay **v1.2.0**, run this **instead** once the tag is public.

```sh
npx skills add syhasnoname/bevelbay@v1.2.0 --skill bevelbay
```

We tested the default branch and the `v1.0.0` tag with `skills@1.13.1` on Node.js 22.21.1. This installer requires Node.js 22.20.0 or later.

1. If npm prompts, check the package name (`skills`). Choose your assistant, **Project** scope and the default symlink option.
2. Check the destination before confirming. Leave out `--yes` and cancel any overwrite prompt. You can skip the optional `find-skills` offer.
3. Locate the installed `bevelbay/SKILL.md`. Check the source, commit and any requested tag in `skills-lock.json`. Even a cancelled install can return exit code 0.

## 2. Select BevelBay in a new chat

Check the Skill list in the same project. Try `$bevelbay` in Codex. In Claude Code or Cursor, type `/` and select `bevelbay` if listed.

If the list shows only a name or no match, check the project root and any symlinks. If the files are in place, skip reinstallation. Ask the assistant to read the file first, using the actual installed path.

> Read only `.agents/skills/bevelbay/SKILL.md`. Leave the project unchanged.

## 3. Build a counter

```text
Build a jump rope counter with BevelBay’s Teal98 theme. Start at 0.
“Add 10” counts ten more jumps per click. “Reset” returns to 0.
Put it in a counter folder so I can open index.html offline.
```

Copy only `counter/` outside the project and open `index.html` offline. Click “Add 10” twice for 20. Tab to “Reset” and press Space to return to 0.

## Existing projects and offline installation

Back up edits outside the client’s search paths before comparing and merging. Verify your ZIP against the matching `SHA256SUMS`. Extract it to a fresh directory outside the project, never over an installation.

**Manual install.** Once the 1.2.0 release files are public, download `bevelbay-1.2.0.zip` from the [release page](https://github.com/syhasnoname/bevelbay/releases/tag/v1.2.0). For a first install with no conflicts, copy the whole `bevelbay/` folder to your client’s project-level Skill directory. Check for `bevelbay/SKILL.md`.

**Offline installation from source.** Once available, extract `bevelbay-1.2.0-source.zip` from the same release. Run Python 3.9+ from the extracted `bevelbay-1.2.0/` directory. Replace `PROJECT` with the absolute path to an existing project. The v1.0.0 checker only compares files.

Upgrading from 1.1.0? Read the [upgrade and rollback notes](releases/1.2.0.md#english) first. Check your installed Skill and the files your page loads separately.

The default parent is `.agents/skills`. To use another, add the same option to every command, for example `--skills-dir .cursor/skills`. Omit the final `bevelbay/`.

**First install only.** Run separately and stop on error. Preflight checks only the selected parent, shared directory and project lock record. Installation rechecks them without changing the lock file. Use the printed path to [find the Skill](#2-select-bevelbay-in-a-new-chat).

```sh
python3 -B scripts/check_install.py "PROJECT" --preflight
python3 -B scripts/check_install.py "PROJECT" --install
```

**Already installed?** Run only this read-only comparison against the matching source. For a symlink, check the actual copy it points to.

```sh
python3 -B scripts/check_install.py "PROJECT"
```

## Why am I seeing repeated permission prompts?

Downloading the tool, installing a Skill and editing files can each require approval. Approve only what the task needs. If a prompt repeats, cancel and check the working directory, installed files and lock record. Once installed, open a new chat. Avoid blanket approvals.

## Which paths did we test?

| Client | Location in the test project | What we verified |
| --- | --- | --- |
| Codex | `.agents/skills/bevelbay/` | Read the instructions, built an app and edited it in a new chat |
| Claude Code | `.claude/skills/bevelbay/` | Listed the Skill and slash command. Invocation remains unverified |
| Cursor | `.cursor/skills/bevelbay/` | Offered the command and completed a targeted edit when asked. The read path and a build from scratch remain unverified |

Paths vary. In a separate three-client test using `skills@1.13.0` and default symlinks, Codex and Cursor shared `.agents/skills/bevelbay/`. Claude Code linked to it. Listing or reading a Skill doesn’t prove automatic invocation.

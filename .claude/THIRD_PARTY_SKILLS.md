# Third-party skills in this repo

Claude Code loads these automatically in any session opened on this repository.
Copied unchanged from their public sources on 2026-12-02. Licences are in `licenses/`.

| Skills | Source | Commit | Licence |
| --- | --- | --- | --- |
| brainstorming, writing-plans, executing-plans, subagent-driven-development, dispatching-parallel-agents, systematic-debugging, test-driven-development, verification-before-completion, requesting-code-review, receiving-code-review, finishing-a-development-branch, using-git-worktrees, writing-skills, diagnosing-superpowers, using-superpowers | [obra/superpowers](https://github.com/obra/superpowers) | 22f0b46 | MIT |
| impeccable (+ 5 agents in `agents/`) | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | 4832897 | Apache 2.0 |
| ui-ux-pro-max, design, design-system, ui-styling, brand, banner-design, slides | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | 5b829a2 | MIT |

Not included:
- Impeccable's automatic hooks (its `.claude/settings.json`), which run its script after every edit and at the end of each session. Copy that file from the source repo if you want them.
- Superpowers' session-start hook, which only works when Superpowers is installed as a plugin.
- luxury-ecommerce-engineer and dataviz, which aren't in any public source this session could reach.

To update, copy the folders again from the source repos.

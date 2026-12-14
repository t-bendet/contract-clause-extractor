# GitHub Issues

Use `gh` in this clone for issues and specs. Before filing the first issue
in a session, run `gh repo view --json nameWithOwner`. If the target differs
from `t-bendet/contract-clause-extractor`, confirm it with the user.

**PRs as a request surface: no.** Exclude external PRs from triage.
For an ambiguous number, try `gh pr view <n>` then `gh issue view <n>`.

## Working with issues

- Publish with `gh issue create --title "..." --body-file -` and supply the body on stdin.
- Fetch with `gh issue view <n> --json number,title,body,labels,comments`.
- List with `gh issue list --state open` and filter with `--label` as needed.
- Use `gh issue edit <n>` with `--add-label` or `--remove-label`.
- Explain the outcome with `gh issue comment <n> --body "..."` before running `gh issue close <n>`.

## Relationships

Use `gh issue create --parent <parent>` or `gh issue edit <parent> --add-sub-issue <child>`.
If unavailable, put `Part of #<parent>` at the top of the child and link it in the parent's task list.

Use `gh issue edit <child> --add-blocked-by <blocker>` for dependencies.
If unavailable, list blockers on a `Blocked by: #<n>, #<n>` line in the child.
Work can start when all blockers are closed.

## Wayfinding

Use one `wayfinder:map` issue with Notes, Decisions so far, and Fog sections.
Label each child `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling`, or `wayfinder:task`.
In map order, pick the first open, unassigned child with no open blockers.
Claim it with `gh issue edit <n> --add-assignee @me` before starting work.
Comment with the answer, close the child, and add a summary and link under Decisions so far.

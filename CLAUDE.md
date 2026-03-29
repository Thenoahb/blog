# CLAUDE.md

This file provides guidance for AI assistants (Claude Code and others) working in this repository.

## Repository Overview

This is the `thenoahb/blog` repository — a personal blog project. The repository is in early initialization and this document will be updated as the project structure is established.

## Branch Conventions

- **Default branch**: `main`
- **Feature branches**: `claude/<description>-<id>` for AI-assisted work, `feature/<description>` for manual work
- **Never push directly to `main`** without a pull request

## Development Workflow

1. Always develop on the designated feature branch (check task instructions for the branch name)
2. Commit with clear, descriptive messages summarizing *why* the change was made
3. Push with `git push -u origin <branch-name>`
4. Do not create a pull request unless explicitly asked

## Git Configuration

This repository uses SSH-signed commits. Do not bypass signing with `--no-gpg-sign` or `-c commit.gpgsign=false`.

## File Conventions

- Prefer editing existing files over creating new ones
- Do not create documentation files (`.md`) unless explicitly requested — this file being an exception
- Do not add comments to code unless the logic is non-obvious

## When the Project Has No Content Yet

If you are the first AI assistant working here and no source files exist yet:
1. Ask the user what framework/stack they want before scaffolding anything
2. Do not scaffold a project autonomously unless explicitly instructed
3. Common blog stacks to consider: Next.js, Astro, Hugo, Jekyll, SvelteKit

## Updating This File

When the project gains a defined structure (framework, build system, test setup, etc.), update this file to include:
- Directory structure overview
- Key scripts (`npm run dev`, `npm run build`, etc.)
- Linting/formatting tools and commands
- Testing approach and how to run tests
- Deployment process
- Any environment variables required (without values)

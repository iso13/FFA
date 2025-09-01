# Using Git for QA — FeatureForgeAI Team Guide

This guide explains the **essential Git commands** QA engineers need to work with the FeatureForgeAI repository.  
It’s designed for team members with minimal Git experience — just enough to:

- Pull the latest changes from the repo
- Create a branch for their work
- Commit updated Feature files, Scenarios, or Step Definitions
- Push changes to share with the team
- Create Pull Requests (PRs) for review

---

## 1. Prerequisites

Before starting, make sure you have:

- **Repository cloned** from Azure DevOps or GitHub  
  Example (Azure DevOps):
  ```bash
  git clone https://dev.azure.com/FMProjectPhoenix/Flight%20of%20the%20Phoenix/_git/FeatureForgeAI
  ```
- **Access permissions** to push changes

💡 *First-time setup tip:*  
```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@company.com"
```

---

## 2. Common QA Tasks in Git

| Task | Command | When to Use |
|------|---------|-------------|
| Check your current branch | `git branch` | Before starting work — make sure you’re on the right branch |
| Pull the latest changes | `git pull` | Before starting work to ensure you have the latest updates |
| Create a new branch | `git checkout -b your-branch-name` | Starting new work (e.g., `git checkout -b add-claims-feature`) |
| See file changes | `git status` | Check what’s changed before committing |
| Stage a specific file | `git add path/to/file` | When committing only selected files |
| Stage all changes | `git add .` | When committing all your changes |
| Commit your changes | `git commit -m "Short description of changes"` | Save your changes locally |
| Push your branch | `git push -u origin your-branch-name` | Upload your branch for review |
| Switch to main branch | `git checkout main` | To go back to the main branch |
| Delete a branch locally | `git branch -d your-branch-name` | After the branch is merged |
| Delete a branch remotely | `git push origin --delete your-branch-name` | After the branch is merged |

---

## 3. QA Workflow for FeatureForgeAI

### Step 1 — Pull latest updates
```bash
git checkout main
git pull
```

### Step 2 — Create a new branch
Branch names should be short and descriptive:

- Feature work: `feature/add-claims-scenarios`
- Bug fix: `fix/step-definition-auth-error`

```bash
git checkout -b feature/add-claims-scenarios
```

### Step 3 — Make your changes
For QA, this might include:

- Adding or updating `.feature` files in `src/features/`
- Editing step definitions in `src/steps/`
- Updating documentation in `README.md` or QA wiki files

### Step 4 — Stage changes
See what’s changed:
```bash
git status
```
Add all changes:
```bash
git add .
```
Or add specific files:
```bash
git add src/features/SubmitClaim.feature
```

### Step 5 — Commit changes
```bash
git commit -m "Add scenarios for Submit Auto Accident Claim"
```

### Step 6 — Push your branch
```bash
git push -u origin feature/add-claims-scenarios
```

### Step 7 — Create a Pull Request (PR)
In **Azure DevOps** or **GitHub**:

1. Open the repo in your browser  
2. Click **Create a Pull Request**  
3. Assign a reviewer (Dev lead or QA lead)  
4. Add a short description of the changes  
5. Submit for review  

---

## 4. Common Mistakes to Avoid

❌ Forgetting to pull before creating a branch  
→ May cause merge conflicts.  

❌ Committing on `main`  
→ Always create a feature branch.  

❌ Vague commit messages  
→ Be descriptive for traceability.  

❌ Pushing large test artifacts (screenshots, videos)  
→ Store in `/artifacts/` or ignore in `.gitignore` if not needed in repo.  

---

## 5. Quick Reference

```bash
# Start work
git checkout main
git pull
git checkout -b feature/my-work

# Save changes
git add .
git commit -m "Describe my changes"
git push -u origin feature/my-work

# Update your branch
git pull origin main

# Finish work
git checkout main
git pull
git branch -d feature/my-work
git push origin --delete feature/my-work
```

---

## 6. Where QA Usually Works in FeatureForgeAI

- `src/features/` → **.feature files**
- `src/steps/` → **step definitions**
- `src/support/` → **test helpers, world configuration**
- `docs/` → **QA documentation updates**

---

## 7. Helpful Git Resources

- [Git Basics – Official Docs](https://git-scm.com/doc)
- [Git Cheatsheet PDF](https://education.github.com/git-cheat-sheet-education.pdf)
- [Learn Git Branching (interactive)](https://learngitbranching.js.org/)

---

## 8. QA Git Best Practices in FeatureForgeAI

- Always start a new branch from `main`
- Commit small, meaningful chunks of work
- Use `git status` often to avoid accidental commits
- Pull before you push to avoid conflicts
- Keep feature branches short-lived — merge quickly after review

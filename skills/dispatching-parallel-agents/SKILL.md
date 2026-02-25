---
name: dispatching-parallel-agents
description: Use when you have multiple independent tasks that can be done simultaneously to speed up development through concurrent subagent workflows
---

# Dispatching Parallel Agents

## Overview
Speed up development by running independent tasks concurrently using multiple subagents.

**Core principle:** Identify independent domains → dispatch agents in parallel → integrate results.

## When to Use
- Multiple independent tasks exist (no shared state, no ordering dependencies)
- Tasks would take significant time sequentially
- Each task is well-defined and self-contained
- Integration of results is straightforward

## The Pattern

### 1. Identify Independent Domains
Before dispatching, verify tasks are truly independent:
- No shared mutable state
- No ordering dependencies (Task B doesn't need Task A's output)
- Each task can be fully specified upfront

### 2. Create Focused Agent Tasks
Each agent task must be:
- **Self-contained**: All context provided upfront
- **Specific**: Clear deliverables and success criteria
- **Isolated**: Works in its own scope without interfering with others

### 3. Dispatch in Parallel
Use Task tool to dispatch multiple agents simultaneously. Each agent gets:
- Full task description
- All necessary context
- Clear output format requirements

### 4. Review and Integrate
After all agents complete:
- Review each agent's output
- Integrate results
- Resolve any conflicts
- Verify overall coherence

## Agent Prompt Structure
```
You are implementing [specific task].

## Context
[Project context, architecture, relevant files]

## Your Task
[Specific deliverable with clear success criteria]

## Constraints
[What NOT to do, boundaries of this task]

## Output Format
[How to report results]
```

## Common Mistakes
- **Dispatching dependent tasks in parallel** - If Task B needs Task A's output, they must be sequential
- **Insufficient context** - Each agent must have everything it needs; it can't ask questions mid-task
- **Overlapping scope** - Agents editing the same files causes conflicts
- **Missing integration step** - Parallel results need to be combined and verified

## When NOT to Use
- Tasks share mutable state (database writes, same files)
- Tasks have ordering dependencies
- Integration is complex or risky
- Tasks are too small (overhead exceeds benefit)

## Real Example from Session
```
Tasks:
1. Write unit tests for auth module
2. Write unit tests for payment module  
3. Update API documentation

All independent → dispatch 3 agents in parallel
Time: 3x faster than sequential
```

## Key Benefits
- Dramatically faster for independent work
- Fresh context per agent (no pollution)
- Natural parallelism matches independent domains

## Verification
After integration:
- Run full test suite
- Verify no conflicts between agent outputs
- Check integration points work correctly

## Real-World Impact
- 3-5x speedup for independent tasks
- Eliminates sequential bottlenecks
- Scales to many parallel workstreams

# OpenSpec 说明

面向使用 OpenSpec 进行规范驱动开发的 AI 编程助手的说明。

## TL;DR 快速清单

- 搜索现有工作：`openspec spec list --long`，`openspec list`（全文搜索时才使用 `rg`）
- 确定范围：新增能力还是修改现有能力
- 选择唯一的 `change-id`：短横线命名，动词开头（`add-`、`update-`、`remove-`、`refactor-`）
- 搭建模板：`proposal.md`、`tasks.md`、`design.md`（如有需要），以及针对受影响能力的增量规范
- 编写增量：使用 `## ADDED|MODIFIED|REMOVED|RENAMED Requirements`；每个需求至少包含一个 `#### Scenario:`
- 校验：运行 `openspec validate [change-id] --strict` 并修复问题
- 请求审批：在提案获批前不要开始实施

## 三阶段工作流

### 阶段 1：创建变更
在以下场景需要创建提案：
- 添加功能或能力
- 引入破坏性变更（API、架构）
- 更改架构或模式  
- 优化性能（改变行为）
- 更新安全模式

触发示例：
- “帮我创建一个变更提案”
- “帮我规划一个变更”
- “帮我写一个提案”
- “我想创建一个规范提案”
- “我想创建一个规范”

模糊匹配指引：
- 包含 `proposal`、`change`、`spec` 中的任意词
- 同时出现 `create`、`plan`、`make`、`start`、`help` 中的任意词

以下情况可跳过提案：
- Bug 修复（恢复预期行为）
- 拼写、格式、注释
- 非破坏性的依赖更新
- 配置变更
- 对现有行为的测试

**工作流**
1. 查看 `openspec/project.md`、`openspec list` 和 `openspec list --specs` 了解当前上下文。
2. 选择唯一且动词开头的 `change-id`，在 `openspec/changes/<id>/` 下搭建 `proposal.md`、`tasks.md`、可选的 `design.md`，以及规范增量。
3. 使用 `## ADDED|MODIFIED|REMOVED Requirements` 撰写规范增量，每个需求至少包含一个 `#### Scenario:`。
4. 在分享提案前运行 `openspec validate <id> --strict` 并解决所有问题。

### 阶段 2：实施变更
将以下步骤记录为 TODO，并依次完成。
1. **阅读 proposal.md** - 了解要构建的内容
2. **阅读 design.md**（如存在）- 审视技术决策
3. **阅读 tasks.md** - 获取实施清单
4. **按顺序实施任务** - 依次完成
5. **确认完成情况** - 所有 `tasks.md` 条目完成后再更新状态
6. **更新清单** - 全部完成后，将清单项标记为 `- [x]`
7. **审批门槛** - 未获审查通过前不要开始实现

### 阶段 3：归档变更
部署后创建单独的 PR，执行以下操作：
- 将 `changes/[name]/` 移动到 `changes/archive/YYYY-MM-DD-[name]/`
- 如果能力发生变化，更新 `specs/`
- 对仅限工具的变更使用 `openspec archive [change] --skip-specs --yes`
- 运行 `openspec validate --strict` 确认归档后的变更通过检查

## 在执行任何任务之前

**上下文检查清单：**
- [ ] 阅读 `specs/[capability]/spec.md` 中的相关规范
- [ ] 检查 `changes/` 中的待定变更是否冲突
- [ ] 阅读 `openspec/project.md` 了解约定
- [ ] 运行 `openspec list` 查看活跃变更
- [ ] 运行 `openspec list --specs` 查看现有能力

**创建规范之前：**
- 始终确认该能力是否已存在
- 优先修改现有规范而非创建重复项
- 使用 `openspec show [spec]` 查看当前状态
- 如果需求不明确，搭建前先询问 1–2 个澄清问题

### 搜索指引
- 枚举规范：`openspec spec list --long`（脚本场景可用 `--json`）
- 枚举变更：`openspec list`（或使用已弃用但可用的 `openspec change list --json`）
- 查看详情：
  - 规范：`openspec show <spec-id> --type spec`（过滤时使用 `--json`）
  - 变更：`openspec show <change-id> --json --deltas-only`
- 全文搜索（使用 ripgrep）：`rg -n "Requirement:|Scenario:" openspec/specs`

## 快速入门

### CLI 命令

```bash
# 基本命令
openspec list                  # List active changes
openspec list --specs          # List specifications
openspec show [item]           # Display change or spec
openspec diff [change]         # Show spec differences
openspec validate [item]       # Validate changes or specs
openspec archive [change] [--yes|-y]      # Archive after deployment (add --yes for non-interactive runs)

# 项目管理
openspec init [path]           # Initialize OpenSpec
openspec update [path]         # Update instruction files

# 交互模式
openspec show                  # Prompts for selection
openspec validate              # Bulk validation mode

# 调试
openspec show [change] --json --deltas-only
openspec validate [change] --strict
```

### 命令标志

- `--json` - 机器可读输出
- `--type change|spec` - 区分项目
- `--strict` - 全面校验
- `--no-interactive` - 禁用交互式提示
- `--skip-specs` - 归档时不更新规范
- `--yes`/`-y` - 跳过确认提示（非交互式归档）

## 目录结构

```
openspec/
├── project.md              # Project conventions
├── specs/                  # Current truth - what IS built
│   └── [capability]/       # Single focused capability
│       ├── spec.md         # Requirements and scenarios
│       └── design.md       # Technical patterns
├── changes/                # Proposals - what SHOULD change
│   ├── [change-name]/
│   │   ├── proposal.md     # Why, what, impact
│   │   ├── tasks.md        # Implementation checklist
│   │   ├── design.md       # Technical decisions (optional; see criteria)
│   │   └── specs/          # Delta changes
│   │       └── [capability]/
│   │           └── spec.md # ADDED/MODIFIED/REMOVED
│   └── archive/            # Completed changes
```

## 创建变更提案

### 决策树

```
New request?
├─ Bug fix restoring spec behavior? → Fix directly
├─ Typo/format/comment? → Fix directly  
├─ New feature/capability? → Create proposal
├─ Breaking change? → Create proposal
├─ Architecture change? → Create proposal
└─ Unclear? → Create proposal (safer)
```

### 提案结构

1. **创建目录：** `changes/[change-id]/`（短横线命名、动词开头、唯一）

2. **编写 proposal.md：**
```markdown
## Why
[1-2 sentences on problem/opportunity]

## What Changes
- [Bullet list of changes]
- [Mark breaking changes with **BREAKING**]

## Impact
- Affected specs: [list capabilities]
- Affected code: [key files/systems]
```

3. **创建规范增量：** `specs/[capability]/spec.md`
```markdown
## ADDED Requirements
### Requirement: New Feature
The system SHALL provide...

#### Scenario: Success case
- **WHEN** user performs action
- **THEN** expected result

## MODIFIED Requirements
### Requirement: Existing Feature
[Complete modified requirement]

## REMOVED Requirements
### Requirement: Old Feature
**Reason**: [Why removing]
**Migration**: [How to handle]
```
如果影响多个能力，在 `changes/[change-id]/specs/<capability>/spec.md` 下为每个能力分别创建增量文件。

4. **创建 tasks.md：**
```markdown
## 1. Implementation
- [ ] 1.1 Create database schema
- [ ] 1.2 Implement API endpoint
- [ ] 1.3 Add frontend component
- [ ] 1.4 Write tests
```

5. **按需创建 design.md：**
若满足以下任一条件则创建 `design.md`，否则可省略：
- 跨多服务/模块或引入新架构模式的变更
- 新的外部依赖或重要的数据模型调整
- 安全、性能或迁移的复杂性
- 在编码前需要技术决策才能消除歧义

`design.md` 最小骨架：
```markdown
## Context
[Background, constraints, stakeholders]

## Goals / Non-Goals
- Goals: [...]
- Non-Goals: [...]

## Decisions
- Decision: [What and why]
- Alternatives considered: [Options + rationale]

## Risks / Trade-offs
- [Risk] → Mitigation

## Migration Plan
[Steps, rollback]

## Open Questions
- [...]
```

## 规范文件格式

### 关键：场景格式

**正确写法**（使用 #### 标题）：
```markdown
#### Scenario: User login success
- **WHEN** valid credentials provided
- **THEN** return JWT token
```

**错误写法**（不要使用列表或加粗）：
```markdown
- **Scenario: User login**  ❌
**Scenario**: User login     ❌
### Scenario: User login      ❌
```

每个需求必须至少包含一个场景。

### 需求措辞
- 对规范性需求使用 SHALL/MUST（除非明确非规范性，避免使用 should/may）

### 增量操作

- `## ADDED Requirements` - 新增能力
- `## MODIFIED Requirements` - 行为发生变化
- `## REMOVED Requirements` - 功能被移除
- `## RENAMED Requirements` - 名称变更

Headers matched with `trim(header)` - whitespace ignored.

#### 何时使用 ADDED 与 MODIFIED
- ADDED：引入能够独立成需求的新能力或子能力。若变更是正交的（如新增“斜杠命令配置”），优先使用 ADDED，而非修改现有需求语义。
- MODIFIED：更改现有需求的行为、范围或验收标准。务必粘贴完整的更新后内容（标题 + 所有场景）。归档时会用此处提供的内容替换整个需求；若仅提供部分增量会丢失细节。
- RENAMED：仅在名称变更时使用。若同时更改行为，则在新名称下使用 RENAMED（名称）与 MODIFIED（内容）。

常见陷阱：使用 MODIFIED 添加新内容却未包含原始文本，会在归档时丢失细节。如非明确修改现有需求，应在 ADDED 下新增需求。

正确撰写 MODIFIED 需求：
1）在 `openspec/specs/<capability>/spec.md` 中定位现有需求。
2）复制完整需求块（从 `### Requirement: ...` 到所有场景）。
3）将其粘贴到 `## MODIFIED Requirements` 下并编辑为新行为。
4）确保标题文本完全匹配（忽略空白），并保留至少一个 `#### Scenario:`。

RENAMED 示例：
```markdown
## RENAMED Requirements
- FROM: `### Requirement: Login`
- TO: `### Requirement: User Authentication`
```

## 故障排查

### 常见错误

**“Change must have at least one delta”**
- 检查 `changes/[name]/specs/` 是否存在 .md 文件
- 确认文件包含操作前缀（## ADDED Requirements）

**“Requirement must have at least one scenario”**
- 确认场景使用 `#### Scenario:` 格式（四个井号）
- 不要用列表或加粗作为场景标题

**场景解析静默失败**
- 必须使用精确格式：`#### Scenario: Name`
- 使用 `openspec show [change] --json --deltas-only` 调试

### 校验提示

```bash
# Always use strict mode for comprehensive checks
openspec validate [change] --strict

# 调试增量解析
openspec show [change] --json | jq '.deltas'

# 检查特定需求
openspec show [spec] --json -r 1
```

## 理想路径脚本

```bash
# 1) 探索当前状态
openspec spec list --long
openspec list
# 可选全文搜索：
# rg -n "Requirement:|Scenario:" openspec/specs
# rg -n "^#|Requirement:" openspec/changes

# 2) 选择 change id 并搭建框架
CHANGE=add-two-factor-auth
mkdir -p openspec/changes/$CHANGE/{specs/auth}
printf "## Why\n...\n\n## What Changes\n- ...\n\n## Impact\n- ...\n" > openspec/changes/$CHANGE/proposal.md
printf "## 1. Implementation\n- [ ] 1.1 ...\n" > openspec/changes/$CHANGE/tasks.md

# 3) 添加增量（示例）
cat > openspec/changes/$CHANGE/specs/auth/spec.md << 'EOF'
## ADDED Requirements
### Requirement: Two-Factor Authentication
Users MUST provide a second factor during login.

#### Scenario: OTP required
- **WHEN** valid credentials are provided
- **THEN** an OTP challenge is required
EOF

# 4) 校验
openspec validate $CHANGE --strict
```

## 多能力示例

```
openspec/changes/add-2fa-notify/
├── proposal.md
├── tasks.md
└── specs/
    ├── auth/
    │   └── spec.md   # ADDED: Two-Factor Authentication
    └── notifications/
        └── spec.md   # ADDED: OTP email notification
```

auth/spec.md
```markdown
## ADDED Requirements
### Requirement: Two-Factor Authentication
...
```

notifications/spec.md
```markdown
## ADDED Requirements
### Requirement: OTP Email Notification
...
```

## 最佳实践

### 简单为先
- 新增代码默认少于 100 行
- 在证明不足前，优先单文件实现
- 无充分理由避免引入新框架
- 选择稳妥成熟的模式

### 触发复杂度的条件
仅在以下情况下增加复杂度：
- 性能数据表明当前方案过慢
- 明确的规模需求（>1000 用户，>100MB 数据）
- 多个已验证的用例需要抽象

### 清晰引用
- 使用 `file.ts:42` 格式标注代码位置
- 规范引用为 `specs/auth/spec.md`
- 关联相关变更和 PR

### 能力命名
- 采用动词-名词形式：`user-auth`、`payment-capture`
- 每个能力仅服务单一目的
- 遵循 10 分钟可理解原则
- 若描述需要 “AND”，则拆分

### Change ID 命名
- 使用短横线命名，简短且具描述性：`add-two-factor-auth`
- 优先使用动词前缀：`add-`、`update-`、`remove-`、`refactor-`
- 确保唯一；若被占用可追加 `-2`、`-3` 等

## 工具选择指南

| Task | Tool | Why |
|------|------|-----|
| 按模式查找文件 | Glob | 快速模式匹配 |
| 搜索代码内容 | Grep | 优化的正则搜索 |
| 阅读特定文件 | Read | 直接访问文件 |
| 探索未知范围 | Task | 多步骤调查 |

## 错误恢复

### 变更冲突
1. 运行 `openspec list` 查看活跃变更
2. 检查是否存在规范重叠
3. 与变更负责人协调
4. 考虑合并提案

### 校验失败
1. 使用 `--strict` 标志运行
2. 检查 JSON 输出获取详情
3. 确认规范文件格式正确
4. 确保场景格式正确

### 缺失上下文
1. 先阅读 project.md
2. 检查相关规范
3. 查看最近归档
4. 提出澄清问题

## 快速参考

### 阶段标识
- `changes/` - 已提案，尚未构建
- `specs/` - 已构建并部署
- `archive/` - 已完成的变更

### 文件作用
- `proposal.md` - 背景与目标
- `tasks.md` - 实施步骤
- `design.md` - 技术决策
- `spec.md` - 需求与行为

### CLI 基本命令
```bash
openspec list              # What's in progress?
openspec show [item]       # View details
openspec diff [change]     # What's changing?
openspec validate --strict # Is it correct?
openspec archive [change] [--yes|-y]  # Mark complete (add --yes for automation)
```

记住：规范是事实，变更是提案。务必保持同步。

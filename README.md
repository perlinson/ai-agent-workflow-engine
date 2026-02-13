# AI Agent Workflow Engine 🤖⚡

> 将复杂任务分解为可执行的自动化工作流

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Node.js](https://img.shields.io/badge/node-%3E%3D14.0.0-green)

## 概述

AI Agent Workflow Engine 是一个强大的工作流自动化引擎，专为 AI Agent 设计。它可以将复杂的多步骤任务分解为可管理、可重试、可监控的自动化工作流。

## 特性

- ⚡ **简单易用** - 链式API设计，快速构建工作流
- 🔄 **智能重试** - 自动重试失败步骤，支持自定义重试策略
- ⚡ **并行执行** - 支持并行处理多个任务，提高效率
- 🔀 **条件分支** - 支持条件判断和分支逻辑
- 📊 **可视化** - 内置工作流可视化功能
- ⏰ **定时调度** - 支持定时执行工作流
- 📝 **完整日志** - 详细记录每个步骤的执行状态

## 安装

```bash
npm install ai-agent-workflow-engine
```

## 快速开始

```javascript
const { WorkflowEngine } = require('ai-agent-workflow-engine');

// 创建工作流
const workflow = new WorkflowEngine({ name: 'my-workflow' })
    .step('fetch', async (ctx) => {
        // 获取数据
        return { data: 'example' };
    })
    .step('process', async (ctx) => {
        // 处理数据
        return { processed: true };
    })
    .step('save', async (ctx) => {
        // 保存结果
        return { saved: true };
    });

// 执行工作流
const result = await workflow.execute({ initial: 'context' });
console.log(result);
```

## 核心功能

### 1. 步骤定义

```javascript
workflow.step('step-name', async (ctx) => {
    // 你的逻辑
    return result;
}, { 
    retry: 2,           // 失败重试次数
    timeout: 5000,      // 超时时间(毫秒)
    onError: 'abort'    // 错误处理策略
});
```

### 2. 条件分支

```javascript
workflow.step('check', async (ctx) => ({ ready: true }));

workflow.when(
    (ctx) => ctx.check.ready,
    // 条件为真时执行
    [new WorkflowEngine({ name: 'then-branch' })
        .step('action', async () => 'done')]
    // 条件为假时执行
    [new WorkflowEngine({ name: 'else-branch' })
        .step('alt-action', async () => 'skipped')]
);
```

### 3. 并行执行

```javascript
workflow.parallel([
    { name: 'task1', action: async () => await fetchData1() },
    { name: 'task2', action: async () => await fetchData2() },
    { name: 'task3', action: async () => await fetchData3() }
]);
```

### 4. 工作流调度器

```javascript
const { WorkflowScheduler } = require('ai-agent-workflow-engine');

const scheduler = new WorkflowScheduler();

// 注册工作流
scheduler.register('hourly-task', workflow);

// 立即运行
await scheduler.run('hourly-task', { custom: 'context' });

// 定时运行 (每60秒)
scheduler.schedule('hourly-task', 60000, () => ({ timestamp: Date.now() }));
```

## 预置模板

### 数据采集工作流

```javascript
const { WorkflowTemplates } = require('ai-agent-workflow-engine');

const collector = WorkflowTemplates.dataCollector({
    sources: [
        { fetch: () => fetch('https://api1.com/data').then(r => r.json()) },
        { fetch: () => fetch('https://api2.com/data').then(r => r.json()) }
    ],
    processFn: (data) => data.map(d => d.value),
    outputFn: (data) => saveToDatabase(data)
});

await collector.execute();
```

### 任务队列

```javascript
const queue = WorkflowTemplates.taskQueue([
    { name: 'init', action: () => ({ initialized: true }) },
    { name: 'process', action: (ctx) => ({ processed: ctx.init.initialized }) },
    { name: 'cleanup', action: () => ({ cleaned: true }) }
]);

await queue.execute();
```

## API 参考

### WorkflowEngine

| 方法 | 说明 |
|------|------|
| `step(name, action, options)` | 添加步骤 |
| `when(condition, thenSteps, elseSteps)` | 条件分支 |
| `parallel(steps)` | 并行执行 |
| `execute(initialContext)` | 执行工作流 |
| `visualize()` | 可视化工作流 |
| `getLog()` | 获取执行日志 |

### WorkflowScheduler

| 方法 | 说明 |
|------|------|
| `register(name, workflow)` | 注册工作流 |
| `run(name, context)` | 运行工作流 |
| `schedule(name, interval, contextFn)` | 定时运行 |
| `stop(name)` | 停止定时任务 |
| `list()` | 列出所有工作流 |

## 完整示例

```javascript
const { WorkflowEngine, WorkflowScheduler } = require('ai-agent-workflow-engine');

async function main() {
    // 创建用户注册工作流
    const registrationFlow = new WorkflowEngine({ name: 'user-registration' })
        .step('validate', async (ctx) => {
            const { email, password } = ctx;
            if (!email.includes('@')) throw new Error('Invalid email');
            if (password.length < 6) throw new Error('Password too short');
            return { valid: true };
        }, { retry: 2 })
        .step('check-duplicate', async (ctx) => {
            // 模拟数据库查询
            return { exists: false };
        })
        .step('create-user', async (ctx) => {
            return { userId: 'user_' + Date.now() };
        }, { retry: 1 })
        .step('send-welcome', async (ctx) => {
            return { emailSent: true };
        });

    // 可视化
    registrationFlow.visualize();

    // 执行
    const result = await registrationFlow.execute({
        email: 'user@example.com',
        password: 'password123'
    });

    console.log('Result:', result);
    
    // 使用调度器定时执行
    const scheduler = new WorkflowScheduler();
    scheduler.register('daily-report', registrationFlow);
    
    // 每天执行一次
    scheduler.schedule('daily-report', 24 * 60 * 60 * 1000);
}

main();
```

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License

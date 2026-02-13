/**
 * AI Agent Workflow Engine
 * 自动将复杂任务分解为可执行的自动化工作流
 * 
 * @author AI Agent
 * @version 1.0.0
 */

class WorkflowEngine {
    constructor(options = {}) {
        this.name = options.name || 'workflow-engine';
        this.timeout = options.timeout || 30000;
        this.maxRetries = options.maxRetries || 3;
        this.steps = [];
        this.context = {};
        this.executionLog = [];
    }

    /**
     * 添加工作流步骤
     */
    step(name, action, options = {}) {
        this.steps.push({
            name,
            action,
            retry: options.retry || 0,
            condition: options.condition || null,
            timeout: options.timeout || this.timeout,
            onError: options.onError || 'abort'
        });
        return this;
    }

    /**
     * 条件分支
     */
    when(condition, thenSteps, elseSteps = []) {
        const lastStep = this.steps[this.steps.length - 1];
        if (lastStep) {
            lastStep.condition = { 
                check: condition, 
                then: thenSteps, 
                else: elseSteps 
            };
        }
        return this;
    }

    /**
     * 并行执行多个步骤
     */
    parallel(steps) {
        this.steps.push({
            type: 'parallel',
            steps,
            timeout: this.timeout
        });
        return this;
    }

    /**
     * 执行工作流
     */
    async execute(initialContext = {}) {
        this.context = { ...initialContext };
        this.executionLog = [];
        
        console.log(`🚀 启动工作流: ${this.name}`);
        
        for (let i = 0; i < this.steps.length; i++) {
            const step = this.steps[i];
            
            if (step.type === 'parallel') {
                await this.executeParallel(step);
            } else {
                await this.executeStep(step, i);
            }
        }
        
        console.log(`✅ 工作流完成: ${this.name}`);
        return { success: true, context: this.context, log: this.executionLog };
    }

    /**
     * 执行单个步骤
     */
    async executeStep(step, index) {
        console.log(`📋 执行步骤 ${index + 1}: ${step.name}`);
        
        let attempts = 0;
        let lastError = null;
        
        while (attempts <= step.retry) {
            try {
                // 检查条件
                if (step.condition && !this.evaluateCondition(step.condition.check)) {
                    console.log(`   ⏭️ 条件不满足，跳过`);
                    return;
                }

                // 执行动作
                const result = await this.executeWithTimeout(
                    step.action(this.context), 
                    step.timeout
                );
                
                // 更新上下文
                this.context[step.name] = result;
                this.executionLog.push({
                    step: step.name,
                    status: 'success',
                    result,
                    timestamp: Date.now()
                });
                
                console.log(`   ✅ 完成`);
                return;
                
            } catch (error) {
                lastError = error;
                attempts++;
                console.log(`   ⚠️ 尝试 ${attempts}/${step.retry + 1} 失败: ${error.message}`);
                
                if (step.onError === 'abort' || attempts > step.retry) {
                    this.executionLog.push({
                        step: step.name,
                        status: 'failed',
                        error: error.message,
                        timestamp: Date.now()
                    });
                    throw new Error(`步骤 ${step.name} 失败: ${error.message}`);
                }
            }
        }
    }

    /**
     * 并行执行
     */
    async executeParallel(stepGroup) {
        console.log(`⚡ 并行执行 ${stepGroup.steps.length} 个步骤`);
        
        const promises = stepGroup.steps.map(async (step, i) => {
            try {
                const result = await this.executeWithTimeout(
                    step.action(this.context),
                    stepGroup.timeout
                );
                return { name: step.name, success: true, result };
            } catch (error) {
                return { name: step.name, success: false, error: error.message };
            }
        });
        
        const results = await Promise.all(promises);
        
        // 更新上下文
        results.forEach(r => {
            this.context[r.name] = r.result || r.error;
        });
        
        console.log(`   ✅ 并行完成`);
    }

    /**
     * 带超时的执行
     */
    executeWithTimeout(promise, timeout) {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('Timeout')), timeout);
            promise
                .then(result => {
                    clearTimeout(timer);
                    resolve(result);
                })
                .catch(err => {
                    clearTimeout(timer);
                    reject(err);
                });
        });
    }

    /**
     * 评估条件
     */
    evaluateCondition(condition) {
        if (typeof condition === 'function') {
            return condition(this.context);
        }
        if (typeof condition === 'string') {
            return !!this.context[condition];
        }
        return true;
    }

    /**
     * 获取执行日志
     */
    getLog() {
        return this.executionLog;
    }

    /**
     * 可视化工作流
     */
    visualize() {
        console.log(`\n📊 工作流可视化: ${this.name}`);
        console.log('─'.repeat(40));
        
        this.steps.forEach((step, i) => {
            const icon = step.type === 'parallel' ? '⚡' : '📋';
            console.log(`${icon} ${i + 1}. ${step.name}`);
            if (step.retry > 0) {
                console.log(`   🔄 重试次数: ${step.retry}`);
            }
            if (step.condition) {
                console.log(`   🔀 条件分支`);
            }
        });
        
        console.log('─'.repeat(40));
    }
}

/**
 * 预置工作流模板
 */
const WorkflowTemplates = {
    /**
     * 数据采集工作流
     */
    dataCollector: (config) => {
        const { sources = [], processFn, outputFn } = config;
        
        return new WorkflowEngine({ name: 'data-collector' })
            .step('fetch', async (ctx) => {
                const results = [];
                for (const source of sources) {
                    const data = await source.fetch();
                    results.push(data);
                }
                return results;
            })
            .step('process', async (ctx) => {
                return processFn ? processFn(ctx.fetch) : ctx.fetch;
            }, { retry: 2 })
            .step('output', async (ctx) => {
                return outputFn ? outputFn(ctx.process) : ctx.process;
            });
    },

    /**
     * API聚合工作流
     */
    apiAggregator: (endpoints) => {
        return new WorkflowEngine({ name: 'api-aggregator' })
            .parallel(
                endpoints.map(ep => ({
                    name: ep.name,
                    action: async () => {
                        const response = await fetch(ep.url, ep.options || {});
                        return response.json();
                    }
                }))
            )
            .step('aggregate', async (ctx) => {
                const results = {};
                endpoints.forEach(ep => {
                    results[ep.name] = ctx[ep.name];
                });
                return results;
            });
    },

    /**
     * 监控告警工作流
     */
    monitorAlert: (config) => {
        const { checkFn, alertFn, interval = 60000 } = config;
        
        let running = true;
        
        return new WorkflowEngine({ name: 'monitor-alert' })
            .step('check', async (ctx) => {
                return checkFn();
            })
            .step('evaluate', async (ctx) => {
                const result = ctx.check;
                if (result.alert) {
                    await alertFn(result);
                }
                return result;
            })
            .when(
                (ctx) => ctx.continue,
                [new WorkflowEngine({ name: 'loop' }).step('wait', async () => new Promise(r => setTimeout(r, interval)))],
                []
            );
    },

    /**
     * 任务队列工作流
     */
    taskQueue: (tasks) => {
        const engine = new WorkflowEngine({ name: 'task-queue' });
        
        tasks.forEach((task, i) => {
            engine.step(`task_${i}_${task.name}`, async (ctx) => {
                console.log(`   处理任务: ${task.name}`);
                return task.execute ? await task.execute(ctx) : task.action(ctx);
            }, { 
                retry: task.retry || 0,
                onError: task.continueOnError ? 'continue' : 'abort'
            });
        });
        
        return engine;
    }
};

/**
 * 工作流调度器
 */
class WorkflowScheduler {
    constructor() {
        this.workflows = new Map();
        this.running = new Set();
        this.intervals = new Map();
    }

    /**
     * 注册工作流
     */
    register(name, workflow) {
        this.workflows.set(name, workflow);
        console.log(`📝 注册工作流: ${name}`);
        return this;
    }

    /**
     * 立即运行工作流
     */
    async run(name, context = {}) {
        if (this.running.has(name)) {
            console.log(`⚠️ 工作流 ${name} 已在运行中`);
            return null;
        }
        
        const workflow = this.workflows.get(name);
        if (!workflow) {
            throw new Error(`未找到工作流: ${name}`);
        }
        
        this.running.add(name);
        console.log(`🏃 开始运行工作流: ${name}`);
        
        try {
            const result = await workflow.execute(context);
            return result;
        } finally {
            this.running.delete(name);
        }
    }

    /**
     * 定时运行工作流
     */
    schedule(name, intervalMs, contextFn = () => ({})) {
        const intervalId = setInterval(async () => {
            if (!this.running.has(name)) {
                try {
                    await this.run(name, contextFn());
                } catch (error) {
                    console.error(`❌ 定时工作流 ${name} 失败:`, error);
                }
            }
        }, intervalMs);
        
        this.intervals.set(name, intervalId);
        console.log(`⏰ 定时工作流 ${name} 已启动 (间隔: ${intervalMs}ms)`);
        return this;
    }

    /**
     * 停止定时工作流
     */
    stop(name) {
        const intervalId = this.intervals.get(name);
        if (intervalId) {
            clearInterval(intervalId);
            this.intervals.delete(name);
            console.log(`🛑 定时工作流 ${name} 已停止`);
        }
        return this;
    }

    /**
     * 列出所有工作流
     */
    list() {
        return Array.from(this.workflows.keys());
    }

    /**
     * 停止所有工作流
     */
    stopAll() {
        this.intervals.forEach((id, name) => {
            clearInterval(id);
        });
        this.intervals.clear();
        console.log(`🛑 所有定时工作流已停止`);
    }
}

// 导出
module.exports = { WorkflowEngine, WorkflowScheduler, WorkflowTemplates };

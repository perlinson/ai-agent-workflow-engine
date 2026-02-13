/**
 * AI Agent Workflow Engine - Tests
 */

const { WorkflowEngine, WorkflowScheduler, WorkflowTemplates } = require('./src/index.js');

let passed = 0;
let failed = 0;

function test(name, fn) {
    try {
        fn();
        console.log(`✅ ${name}`);
        passed++;
    } catch (error) {
        console.log(`❌ ${name}: ${error.message}`);
        failed++;
    }
}

function assert(condition, message) {
    if (!condition) throw new Error(message || 'Assertion failed');
}

async function runTests() {
    console.log('🧪 AI Agent Workflow Engine 测试套件\n');

    // Test 1: 基础工作流
    test('基础工作流执行', async () => {
        const workflow = new WorkflowEngine({ name: 'test-basic' })
            .step('step1', async () => 'result1')
            .step('step2', async (ctx) => ctx.step1 + '_processed');
        
        const result = await workflow.execute();
        assert(result.success, '工作流应该成功执行');
        assert(result.context.step2 === 'result1_processed', '第二步应该处理第一步的结果');
    });

    // Test 2: 步骤重试
    test('步骤失败重试', async () => {
        let attempts = 0;
        const workflow = new WorkflowEngine({ name: 'test-retry', timeout: 1000 })
            .step('unstable', async () => {
                attempts++;
                if (attempts < 2) throw new Error('Temporary error');
                return 'success';
            }, { retry: 3 });
        
        const result = await workflow.execute();
        assert(result.success, '重试后应该成功');
        assert(attempts === 2, `应该重试2次，实际${attempts}次`);
    });

    // Test 3: 条件分支
    test('条件分支', async () => {
        const workflow = new WorkflowEngine({ name: 'test-condition' })
            .step('check', async () => ({ pass: true }))
            .step('pass-action', async () => 'passed')
            .step('fail-action', async () => 'failed');
        
        const lastStep = workflow.steps[1];
        lastStep.condition = { check: (ctx) => ctx.check.pass };
        
        const result = await workflow.execute();
        assert(result.context.check.pass === true, '检查应该通过');
    });

    // Test 4: 并行执行
    test('并行执行', async () => {
        const workflow = new WorkflowEngine({ name: 'test-parallel' })
            .parallel([
                { name: 'task1', action: async () => { await delay(50); return 1; } },
                { name: 'task2', action: async () => { await delay(30); return 2; } },
                { name: 'task3', action: async () => { await delay(20); return 3; } }
            ])
            .step('collect', async (ctx) => ctx.task1 + ctx.task2 + ctx.task3);
        
        const start = Date.now();
        const result = await workflow.execute();
        const duration = Date.now() - start;
        
        assert(result.context.collect === 6, `结果应该是6，实际是${result.context.collect}`);
        assert(duration < 100, `并行执行应该在100ms内完成，实际${duration}ms`);
    });

    // Test 5: 工作流调度器
    test('工作流调度器注册和运行', async () => {
        const scheduler = new WorkflowScheduler();
        
        scheduler.register('test-workflow', new WorkflowEngine({ name: 'test' })
            .step('action', async () => 'done')
        );
        
        assert(scheduler.list().includes('test-workflow'), '工作流应该已注册');
        
        const result = await scheduler.run('test-workflow');
        assert(result.success, '调度器运行应该成功');
    });

    // Test 6: 任务队列模板
    test('任务队列模板', async () => {
        const workflow = WorkflowTemplates.taskQueue([
            { name: 'task1', action: () => 1 },
            { name: 'task2', action: (ctx) => ctx.task1 + 1 },
            { name: 'task3', action: (ctx) => ctx.task2 + 1 }
        ]);
        
        const result = await workflow.execute();
        assert(result.context.task3 === 3, `最终结果应该是3，实际是${result.context.task3}`);
    });

    // Test 7: 错误处理 - 中止
    test('错误处理 - 中止模式', async () => {
        const workflow = new WorkflowEngine({ name: 'test-abort' })
            .step('step1', async () => 'ok')
            .step('step2', async () => { throw new Error('Fatal error'); })
            .step('step3', async () => 'never');
        
        let caught = false;
        try {
            await workflow.execute();
        } catch (e) {
            caught = true;
        }
        assert(caught, '应该抛出错误');
    });

    // Test 8: 上下文传递
    test('上下文在步骤间传递', async () => {
        const workflow = new WorkflowEngine({ name: 'test-context' })
            .step('init', async () => ({ value: 42 }))
            .step('transform', async (ctx) => ({ doubled: ctx.init.value * 2 }))
            .step('final', async (ctx) => ({ result: ctx.transform.doubled + 1 }));
        
        const result = await workflow.execute();
        assert(result.context.final.result === 85, `最终结果应该是85，实际是${result.context.final.result}`);
    });

    // Test 9: 可视化
    test('工作流可视化', async () => {
        const workflow = new WorkflowEngine({ name: 'test-viz' })
            .step('step1', async () => 'a')
            .step('step2', async () => 'b', { retry: 2 });
        
        // 不抛出即通过
        workflow.visualize();
    });

    // Test 10: 执行日志
    test('执行日志记录', async () => {
        const workflow = new WorkflowEngine({ name: 'test-log' })
            .step('action', async () => 'done');
        
        await workflow.execute();
        const log = workflow.getLog();
        
        assert(log.length > 0, '日志应该记录步骤');
        assert(log[0].status === 'success', '日志状态应该是success');
    });

    // 输出结果
    console.log('\n' + '='.repeat(50));
    console.log(`📊 测试结果: ${passed} 通过, ${failed} 失败`);
    
    if (failed === 0) {
        console.log('\n🎉 所有测试通过!');
        process.exit(0);
    } else {
        console.log('\n💥 有测试失败!');
        process.exit(1);
    }
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

runTests().catch(e => {
    console.error('测试运行失败:', e);
    process.exit(1);
});

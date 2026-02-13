/**
 * AI Agent Workflow Engine - Demo
 * 展示各种工作流的使用方式
 */

const { WorkflowEngine, WorkflowScheduler, WorkflowTemplates } = require('./src/index.js');

async function demo() {
    console.log('🎬 AI Agent Workflow Engine Demo\n');
    console.log('='.repeat(50));

    // Demo 1: 简单数据处理工作流
    console.log('\n📌 Demo 1: 简单数据处理工作流\n');
    
    const simpleWorkflow = new WorkflowEngine({ name: 'data-processor', timeout: 5000 })
        .step('fetch', async (ctx) => {
            console.log('   模拟获取数据...');
            return { users: [1, 2, 3], timestamp: Date.now() };
        })
        .step('process', async (ctx) => {
            console.log('   模拟处理数据...');
            return {
                count: ctx.fetch.users.length,
                processed: ctx.fetch.users.map(u => u * 2)
            };
        })
        .step('save', async (ctx) => {
            console.log('   模拟保存结果...');
            return { saved: true, id: Date.now() };
        });

    simpleWorkflow.visualize();
    await simpleWorkflow.execute();

    // Demo 2: 带条件分支的工作流
    console.log('\n📌 Demo 2: 带重试的工作流\n');
    
    const retryWorkflow = new WorkflowEngine({ name: 'api-workflow', timeout: 3000 })
        .step('call-api', async (ctx) => {
            console.log('   调用外部API...');
            // 模拟可能失败（这里改为不失败以保证demo稳定）
            return { data: 'API响应', status: 'ok' };
        }, { retry: 2 })
        .step('process-result', async (ctx) => {
            console.log('   处理API结果...');
            return { processed: true };
        });

    retryWorkflow.visualize();
    await retryWorkflow.execute();

    // Demo 3: 使用模板 - 任务队列
    console.log('\n📌 Demo 3: 任务队列工作流\n');
    
    const taskWorkflow = WorkflowTemplates.taskQueue([
        { name: 'init', action: (ctx) => ({ initialized: true }) },
        { name: 'validate', action: (ctx) => ({ valid: ctx.init?.initialized ?? false }) },
        { name: 'transform', action: (ctx) => ({ transformed: 'data' }) },
        { name: 'finalize', action: (ctx) => ({ finalized: true }), retry: 1 }
    ]);

    taskWorkflow.visualize();
    await taskWorkflow.execute();

    // Demo 4: 调度器
    console.log('\n📌 Demo 4: 工作流调度器\n');
    
    const scheduler = new WorkflowScheduler();
    
    // 注册工作流
    scheduler
        .register('hourly-report', new WorkflowEngine({ name: 'hourly-report' })
            .step('collect', async () => ({ metrics: { users: 100, requests: 5000 } }))
            .step('generate', async (ctx) => ({ report: `报告生成: ${JSON.stringify(ctx.collect)}` }))
            .step('send', async () => ({ sent: true }))
        )
        .register('health-check', new WorkflowEngine({ name: 'health-check' })
            .step('check-services', async () => ({ services: ['api', 'db', 'cache'], allHealthy: true }))
        );

    console.log('已注册工作流:', scheduler.list());
    
    // 立即运行一个工作流
    const result = await scheduler.run('health-check');
    console.log('\n运行结果:', JSON.stringify(result.context, null, 2));

    // Demo 5: 复杂业务工作流
    console.log('\n📌 Demo 5: 复杂业务工作流 - 用户注册\n');
    
    const userRegistration = new WorkflowEngine({ name: 'user-registration' })
        .step('validate-input', async (ctx) => {
            const { email, password } = ctx;
            if (!email || !password) throw new Error('缺少必要字段');
            if (password.length < 6) throw new Error('密码太短');
            return { valid: true };
        })
        .step('check-duplicate', async (ctx) => {
            // 模拟检查重复
            return { exists: false };
        })
        .step('create-user', async (ctx) => {
            return { userId: 'user_' + Date.now(), created: true };
        })
        .step('send-welcome', async (ctx) => {
            return { emailSent: true };
        });

    userRegistration.visualize();
    await userRegistration.execute({ email: 'test@example.com', password: '123456' });

    console.log('\n' + '='.repeat(50));
    console.log('🎉 所有演示完成!');
}

// 运行演示
demo().catch(console.error);

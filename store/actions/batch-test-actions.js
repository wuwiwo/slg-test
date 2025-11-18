// store/actions/batch-test-actions.js
import { BattleCore } from '../../battle-core/index.js';

export const batchTestActions = {
    // 快速分层抽样测试
    async runHierarchicalBatchTest(context, options = {}) {
        const {
            maxTime = 30 * 60 * 1000, // 30分钟
            templateLimit = 100,
            quickTestRounds = 50,
            detailedTestRounds = 300,
            crossTestRounds = 150
        } = options;

        context.state.batchState = {
            running: true,
            phase: 'initializing',
            progress: 0,
            finished: false,
            startTime: Date.now(),
            estimatedRemaining: '计算中...'
        };

        try {
            // 阶段1: 快速分层 (5-10分钟)
            await context.actions.runQuickStratification(context, {
                maxTime: maxTime * 0.3, // 30%的时间用于快速分层
                templateLimit,
                testRounds: quickTestRounds
            });

            if (!context.state.batchState.running) return; // 用户取消

            // 阶段2: 精准测试 (15-20分钟)  
            await context.actions.runPrecisionTesting(context, {
                maxTime: maxTime * 0.6, // 60%的时间用于精准测试
                detailedTestRounds,
                crossTestRounds
            });

            if (!context.state.batchState.running) return;

            // 阶段3: 智能评分 (5分钟)
            await context.actions.runIntelligentScoring(context);

            context.state.batchState.finished = true;
            context.state.batchState.running = false;

        } catch (error) {
            console.error('批量测试错误:', error);
            context.state.batchState.running = false;
            context.state.batchState.error = error.message;
        }
    },

    // 阶段1: 快速分层
    async runQuickStratification(context, options) {
        const { maxTime, templateLimit, testRounds } = options;
        const startTime = Date.now();
        
        context.state.batchState.phase = 'stratification';
        context.state.batchState.phaseProgress = 0;
        context.state.batchState.currentAction = '选择基准阵容...';

        // 选择代表性基准阵容
        const benchmarkTemplates = context.actions.selectBenchmarkTemplates(context, templateLimit);
        const allTemplates = context.state.armyTemplates.slice(0, templateLimit);
        
        context.state.batchState.totalTemplates = allTemplates.length;
        context.state.batchState.testedTemplates = 0;

        // 所有阵容与基准进行快速测试
        const stratificationResults = {};
        
        for (let i = 0; i < allTemplates.length; i++) {
            if (Date.now() - startTime > maxTime) {
                throw new Error('分层阶段超时');
            }

            const template = allTemplates[i];
            context.state.batchState.currentAction = `测试 ${template.name}...`;
            
            const performance = await context.actions.testAgainstBenchmarks(
                context, template, benchmarkTemplates, testRounds
            );

            stratificationResults[template.id] = {
                template,
                performance,
                tier: context.actions.assignInitialTier(performance)
            };

            context.state.batchState.testedTemplates = i + 1;
            context.state.batchState.phaseProgress = (i + 1) / allTemplates.length * 100;
            context.state.batchState.progress = context.state.batchState.phaseProgress * 0.3;

            await new Promise(r => setTimeout(r, 0)); // 让出控制权
        }

        context.state.batchState.stratificationResults = stratificationResults;
        context.state.batchState.tiers = context.actions.createTiers(stratificationResults);
    },

    // 选择基准阵容
    selectBenchmarkTemplates(context, limit) {
        const templates = context.state.armyTemplates.slice(0, limit);
        
        if (templates.length <= 8) {
            return templates; // 如果模板数量少，全部作为基准
        }

        // 选择多样化的基准阵容
        const benchmarks = [];
        const archetypes = ['balanced', 'offensive', 'defensive', 'specialized'];
        
        archetypes.forEach(archetype => {
            const matching = templates.filter(t => 
                context.actions.getTemplateArchetype(context, t) === archetype
            );
            if (matching.length > 0) {
                benchmarks.push(matching[0]);
            }
        });

        // 如果基准数量不足，随机补充
        while (benchmarks.length < 8 && benchmarks.length < templates.length) {
            const randomTemplate = templates[Math.floor(Math.random() * templates.length)];
            if (!benchmarks.find(b => b.id === randomTemplate.id)) {
                benchmarks.push(randomTemplate);
            }
        }

        return benchmarks;
    },

    // 获取模板类型
    getTemplateArchetype(context, template) {
        const composition = context.actions.analyzeComposition(context, template.data);
        
        if (composition.unitCount === 1) return 'specialized';
        if (composition.hhi > 6000) return 'specialized';
        if (composition.offenseRatio > 0.7) return 'offensive';
        if (composition.defenseRatio > 0.7) return 'defensive';
        return 'balanced';
    },

    // 分析阵容组成
    analyzeComposition(context, armyData) {
        const units = context.state.unitTypes.filter(type => armyData[type].count > 0);
        const total = units.reduce((sum, type) => sum + armyData[type].count, 0);
        
        const offenseUnits = ['spear', 'archer', 'mage'];
        const defenseUnits = ['shield'];
        
        const offenseCount = offenseUnits.reduce((sum, type) => sum + (armyData[type].count || 0), 0);
        const defenseCount = defenseUnits.reduce((sum, type) => sum + (armyData[type].count || 0), 0);
        
        // 计算HHI
        const hhi = units.reduce((sum, type) => {
            const percentage = (armyData[type].count / total) * 100;
            return sum + Math.pow(percentage, 2);
        }, 0);

        return {
            unitCount: units.length,
            hhi,
            offenseRatio: offenseCount / total,
            defenseRatio: defenseCount / total,
            hasMage: armyData.mage.count > 0,
            hasArcher: armyData.archer.count > 0
        };
    },

    // 对阵基准测试
    async testAgainstBenchmarks(context, template, benchmarks, rounds) {
        const results = {
            wins: 0,
            losses: 0,
            draws: 0,
            totalDamage: 0,
            damageTaken: 0,
            avgRounds: 0,
            benchmarkPerformance: {}
        };

        let totalRounds = 0;

        for (const benchmark of benchmarks) {
            if (template.id === benchmark.id) continue;

            const matchupResults = await context.actions.runTemplateMatchup(
                context, template, benchmark, rounds
            );

            results.wins += matchupResults.wins;
            results.losses += matchupResults.losses;
            results.draws += matchupResults.draws;
            results.totalDamage += matchupResults.totalDamage;
            results.damageTaken += matchupResults.damageTaken;
            totalRounds += matchupResults.totalRounds;

            results.benchmarkPerformance[benchmark.id] = {
                winRate: matchupResults.wins / rounds,
                avgDamage: matchupResults.totalDamage / rounds,
                avgRounds: matchupResults.totalRounds / rounds
            };
        }

        results.avgRounds = totalRounds / (benchmarks.length * rounds);
        results.winRate = results.wins / (results.wins + results.losses + results.draws);
        
        return results;
    },

    // 运行模板对战
    async runTemplateMatchup(context, template1, template2, rounds) {
        const results = {
            wins: 0,
            losses: 0,
            draws: 0,
            totalDamage: 0,
            damageTaken: 0,
            totalRounds: 0
        };

        for (let i = 0; i < rounds; i++) {
            const sim = new BattleCore(
                {
                    1: JSON.parse(JSON.stringify(template1.data)),
                    2: JSON.parse(JSON.stringify(template2.data))
                },
                context.state.gameConfig,
                context.actions.getUnitNameStatic,
                'standard'
            );

            while (!sim.checkWinner(true)) {
                sim.runRound(true);
            }

            const stats = sim.getFinalStats();
            
            if (sim.winner === 1) results.wins++;
            else if (sim.winner === 2) results.losses++;
            else results.draws++;

            results.totalDamage += stats.statsByType[1].reduce((sum, type) => sum + type.dmgDealt, 0);
            results.damageTaken += stats.statsByType[1].reduce((sum, type) => sum + type.dmgTaken, 0);
            results.totalRounds += sim.round;

            if (i % 10 === 0) {
                await new Promise(r => setTimeout(r, 0));
            }
        }

        return results;
    },

    // 分配初始层级
    assignInitialTier(performance) {
        const winRate = performance.winRate;
        
        if (winRate >= 0.7) return 'S';
        if (winRate >= 0.55) return 'A';
        if (winRate >= 0.45) return 'B';
        if (winRate >= 0.3) return 'C';
        return 'D';
    },

    // 创建层级
    createTiers(stratificationResults) {
        const tiers = {
            S: [], A: [], B: [], C: [], D: []
        };

        Object.values(stratificationResults).forEach(result => {
            tiers[result.tier].push(result);
        });

        // 按胜率排序
        Object.keys(tiers).forEach(tier => {
            tiers[tier].sort((a, b) => b.performance.winRate - a.performance.winRate);
        });

        return tiers;
    },

    // 阶段2: 精准测试
    async runPrecisionTesting(context, options) {
        const { maxTime, detailedTestRounds, crossTestRounds } = options;
        const startTime = Date.now();
        const tiers = context.state.batchState.tiers;
        
        context.state.batchState.phase = 'precision';
        context.state.batchState.phaseProgress = 0;
        context.state.batchState.detailedResults = {};

        let totalMatchups = 0;
        let completedMatchups = 0;

        // 计算总对战数
        Object.keys(tiers).forEach(tier => {
            const tierTemplates = tiers[tier];
            if (tierTemplates.length > 1) {
                totalMatchups += (tierTemplates.length * (tierTemplates.length - 1)) / 2 * detailedTestRounds;
            }
        });

        // 层内详细测试
        for (const tier of Object.keys(tiers)) {
            const tierTemplates = tiers[tier];
            
            if (tierTemplates.length <= 1) continue;

            for (let i = 0; i < tierTemplates.length; i++) {
                for (let j = i + 1; j < tierTemplates.length; j++) {
                    if (Date.now() - startTime > maxTime) {
                        throw new Error('精准测试阶段超时');
                    }

                    const template1 = tierTemplates[i].template;
                    const template2 = tierTemplates[j].template;
                    
                    context.state.batchState.currentAction = 
                        `测试 ${template1.name} vs ${template2.name}...`;

                    const results = await context.actions.runTemplateMatchup(
                        context, template1, template2, detailedTestRounds
                    );

                    // 保存详细结果
                    const matchupKey = `${template1.id}-${template2.id}`;
                    context.state.batchState.detailedResults[matchupKey] = results;

                    completedMatchups += detailedTestRounds;
                    context.state.batchState.phaseProgress = completedMatchups / totalMatchups * 100;
                    context.state.batchState.progress = 30 + (context.state.batchState.phaseProgress * 0.6);

                    await new Promise(r => setTimeout(r, 0));
                }
            }
        }

        // 层间抽样测试
        await context.actions.runCrossTierTesting(context, {
            maxTime: maxTime * 0.3,
            crossTestRounds,
            startTime
        });
    },

    // 层间抽样测试
    async runCrossTierTesting(context, options) {
        const { maxTime, crossTestRounds, startTime } = options;
        const tiers = context.state.batchState.tiers;
        const tierOrder = ['S', 'A', 'B', 'C', 'D'];

        for (let i = 0; i < tierOrder.length - 1; i++) {
            const currentTier = tiers[tierOrder[i]];
            const nextTier = tiers[tierOrder[i + 1]];

            if (!currentTier.length || !nextTier.length) continue;

            // 测试相邻层级的关键对战
            const sampleSize = Math.min(3, Math.min(currentTier.length, nextTier.length));
            
            for (let j = 0; j < sampleSize; j++) {
                if (Date.now() - startTime > maxTime) {
                    return; // 时间不足，提前结束
                }

                const topTemplate = currentTier[j].template;
                const bottomTemplate = nextTier[nextTier.length - 1 - j].template;

                context.state.batchState.currentAction = 
                    `跨层测试 ${topTemplate.name} vs ${bottomTemplate.name}...`;

                await context.actions.runTemplateMatchup(
                    context, topTemplate, bottomTemplate, crossTestRounds
                );

                await new Promise(r => setTimeout(r, 0));
            }
        }
    },

    // 阶段3: 智能评分
    async runIntelligentScoring(context) {
        context.state.batchState.phase = 'scoring';
        context.state.batchState.phaseProgress = 0;
        context.state.batchState.currentAction = '计算智能评分...';

        const scores = context.actions.calculateIntelligentScores(context);
        const rankings = context.actions.generateRankings(scores);
        
        context.state.batchState.finalScores = scores;
        context.state.batchState.finalRankings = rankings;
        context.state.batchState.progress = 100;
        context.state.batchState.phaseProgress = 100;

        // 保存结果到历史
        context.actions.saveBatchTestResults(context, scores, rankings);
    },

    // 计算智能评分
    calculateIntelligentScores(context) {
        const { stratificationResults, detailedResults, tiers } = context.state.batchState;
        const scores = {};

        Object.values(stratificationResults).forEach(result => {
            const template = result.template;
            const baseScore = result.performance.winRate * 100;
            
            // 考虑战胜强敌的额外权重
            let strengthBonus = 0;
            let qualityWins = 0;

            // 分析详细对战结果
            Object.keys(detailedResults).forEach(matchupKey => {
                if (matchupKey.includes(template.id.toString())) {
                    const otherId = matchupKey.split('-').find(id => id !== template.id.toString());
                    const otherResult = stratificationResults[otherId];
                    
                    if (otherResult && otherResult.tier === 'S') {
                        strengthBonus += 5;
                        qualityWins++;
                    } else if (otherResult && otherResult.tier === 'A') {
                        strengthBonus += 2;
                    }
                }
            });

            // 考虑层级位置
            const tierBonus = {
                'S': 10, 'A': 5, 'B': 0, 'C': -5, 'D': -10
            }[result.tier] || 0;

            // 最终评分
            scores[template.id] = {
                template,
                baseScore: baseScore,
                strengthBonus: strengthBonus,
                tierBonus: tierBonus,
                qualityWins: qualityWins,
                finalScore: Math.min(100, Math.max(0, baseScore + strengthBonus + tierBonus)),
                confidence: context.actions.calculateConfidence(result, detailedResults)
            };
        });

        return scores;
    },

    // 计算置信度
    calculateConfidence(result, detailedResults) {
        let sampleSize = 0;
        let variance = 0;

        // 基于测试样本数量和质量计算置信度
        Object.keys(detailedResults).forEach(matchupKey => {
            if (matchupKey.includes(result.template.id.toString())) {
                sampleSize++;
                // 这里可以添加更复杂的方差计算
            }
        });

        const baseConfidence = Math.min(100, sampleSize * 10);
        return baseConfidence;
    },

    // 生成排名
    generateRankings(scores) {
        return Object.values(scores)
            .sort((a, b) => b.finalScore - a.finalScore)
            .map((score, index) => ({
                rank: index + 1,
                ...score
            }));
    },

    // 保存测试结果
    saveBatchTestResults(context, scores, rankings) {
        const testResult = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            method: 'hierarchical',
            scores,
            rankings,
            metadata: {
                totalTemplates: Object.keys(scores).length,
                testDuration: Date.now() - context.state.batchState.startTime,
                phases: context.state.batchState
            }
        };

        // 保存到历史
        if (!context.state.batchHistory) {
            context.state.batchHistory = [];
        }
        
        context.state.batchHistory.unshift(testResult);
        if (context.state.batchHistory.length > 20) {
            context.state.batchHistory = context.state.batchHistory.slice(0, 20);
        }

        context.actions.saveBatchHistory(context);
    },

    // 保存批量测试历史
    saveBatchHistory(context) {
        localStorage.setItem('sim_batch_history_v2', JSON.stringify(context.state.batchHistory));
    },

    // 加载批量测试历史
    loadBatchHistory(context) {
        context.state.batchHistory = JSON.parse(
            localStorage.getItem('sim_batch_history_v2') || '[]'
        );
    },

    // 取消批量测试
    cancelBatchTest(context) {
        context.state.batchState.running = false;
        context.state.batchState.cancelled = true;
    }
};
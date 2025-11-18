// store/actions/battle-actions.js (完整修复版)
import { BattleCore } from '../../battle-core/index.js';

export const battleActions = {
    startBattle(context) {
        console.group('[battle-actions] 开始战斗');
        this.autoFixBattleData(context);
        // 验证阵容数据
        const army1 = context.state.armies[1];
        const army2 = context.state.armies[2];
        
        console.log('开始战斗前的阵容数据:');
        console.log('军队1:', JSON.parse(JSON.stringify(army1)));
        console.log('军队2:', JSON.parse(JSON.stringify(army2)));
        
        // 检查是否有士兵
        const hasUnits1 = context.state.unitTypes.some(type => {
            const count = army1[type].count;
            return !isNaN(count) && count > 0;
        });
        const hasUnits2 = context.state.unitTypes.some(type => {
            const count = army2[type].count;
            return !isNaN(count) && count > 0;
        });
        
        if (!hasUnits1 || !hasUnits2) {
            alert('错误：至少一方需要有士兵才能开始战斗！');
            console.groupEnd();
            return;
        }
        
        // 继续原有逻辑
        if (context.state.gameMode === 'bearHunt') {
            this.runBearHunt(context);
        } else {
            this.runStandardBattle(context);
        }
        
        console.groupEnd();
    },
autoFixBattleData(context) {
    console.log('[battle-actions] 自动修复战斗数据');
    
    [1, 2].forEach(aid => {
        const army = context.state.armies[aid];
        
        // 确保基础属性存在
        if (!army.mode) army.mode = 'free';
        if (isNaN(army.totalCount)) army.totalCount = 100000;
        
        context.state.unitTypes.forEach(type => {
            const unit = army[type];
            
            // 修复所有可能的 NaN 值
            if (isNaN(unit.count) || unit.count === null) {
                console.warn(`修复军队 ${aid} ${type} count: ${unit.count} -> 10000`);
                unit.count = 10000;
            }
            
            if (isNaN(unit.percentage) || unit.percentage === null) {
                unit.percentage = 25;
            }
            
            if (isNaN(unit.level) || unit.level === null) {
                unit.level = 10;
            }
        });
    });
    
    console.log('自动修复完成:', context.state.armies);
},
    runStandardBattle(context) {
        console.group('[battle-actions] 标准战斗开始 - 详细调试');
        
        // 检查原始数据
        console.log('原始 armies 数据:', context.state.armies);
        
        [1, 2].forEach(aid => {
            const army = context.state.armies[aid];
            console.log(`军队 ${aid} 模式:`, army.mode);
            console.log(`军队 ${aid} 总数:`, army.totalCount);
            
            context.state.unitTypes.forEach(type => {
                const unit = army[type];
                console.log(`军队 ${aid} ${type}: count=${unit.count}, isNaN=${isNaN(unit.count)}, percentage=${unit.percentage}, level=${unit.level}`);
            });
        });
        
        // 检查模式转换
        [1, 2].forEach(aid => {
            if (context.state.armies[aid].mode === 'total') {
                console.log(`军队 ${aid} 需要从百分比转换数量`);
                context.actions.updateCountsFromPercentages(context, aid);
            }
        });
        
        // 修复可能的 NaN 值并准备传递给 BattleCore 的数据
        const finalArmiesData = this.prepareArmiesDataForCore(context);
        console.log('修复后的最终数据:', finalArmiesData);
        
        // 验证每个兵种的数量
        let totalSoldiers1 = 0, totalSoldiers2 = 0;
        context.state.unitTypes.forEach(type => {
            const count1 = finalArmiesData[1][type].count;
            const count2 = finalArmiesData[2][type].count;
            totalSoldiers1 += count1;
            totalSoldiers2 += count2;
            console.log(`军队1 ${type}: ${count1}, 军队2 ${type}: ${count2}`);
        });
        
        console.log(`军队1总士兵: ${totalSoldiers1}, 军队2总士兵: ${totalSoldiers2}`);
        
        if (totalSoldiers1 === 0 || totalSoldiers2 === 0) {
            alert(`错误：士兵数量为0！\n军队1: ${totalSoldiers1} 士兵\n军队2: ${totalSoldiers2} 士兵`);
            console.groupEnd();
            return;
        }
        
        context.state.activeTab = 'battle';
        
        // 创建 BattleCore 实例
        console.log('创建 BattleCore 实例...');
        context.state.core = new BattleCore(
            finalArmiesData,
            context.state.gameConfig,
            context.actions.getUnitNameStatic,
            'standard'
        );
        
        console.log('BattleCore 实例创建完成. 初始小队:', context.state.core.squads);
        
        // 验证战斗核心初始化
        if (!context.state.core || !context.state.core.squads) {
            console.error('BattleCore 初始化失败!');
            alert('战斗核心初始化失败，请检查控制台日志。');
            console.groupEnd();
            return;
        }

        context.state.battleState.inProgress = true;
        context.state.battleState.paused = false;
        context.state.battleState.balanceDebuff = { ...context.state.core.armyFlags };
        context.state.battleLog = [];
        context.state.result = context.actions.createEmptyResult(context);

        console.log('战斗状态初始化完成，开始战斗循环');
        console.groupEnd();

        const run = () => {
            if (!context.state.core || !context.state.battleState.inProgress) {
                console.log('战斗已结束或核心不存在，停止循环');
                return;
            }
            
            if (context.state.battleState.paused) {
                console.log('战斗暂停中...');
                setTimeout(run, 100); 
                return;
            }

            console.log(`执行第 ${context.state.core.round + 1} 回合`);
            const isEnd = context.state.core.runRound();
            context.actions.updateUI(context);

            if (isEnd) {
                console.log('战斗结束，调用 endBattle');
                this.endBattle(context);
            } else {
                if (context.state.battleSpeed > 0) {
                    setTimeout(run, context.state.battleSpeed);
                } else {
                    requestAnimationFrame(run);
                }
            }
        };
        
        run();
    },

    // 准备传递给 BattleCore 的数据，修复 NaN 值
    prepareArmiesDataForCore(context) {
        console.group('[battle-actions] 准备核心数据');
        
        const armiesData = JSON.parse(JSON.stringify(context.state.armies));
        
        [1, 2].forEach(aid => {
            context.state.unitTypes.forEach(type => {
                const unit = armiesData[aid][type];
                
                // 修复 count
                if (isNaN(unit.count) || unit.count === null || unit.count === undefined) {
                    console.warn(`修复军队 ${aid} ${type} 的 count: ${unit.count} -> 0`);
                    unit.count = 0;
                } else {
                    unit.count = Math.max(0, Number(unit.count));
                }
                
                // 修复 percentage
                if (isNaN(unit.percentage) || unit.percentage === null || unit.percentage === undefined) {
                    console.warn(`修复军队 ${aid} ${type} 的 percentage: ${unit.percentage} -> 0`);
                    unit.percentage = 0;
                } else {
                    unit.percentage = Math.max(0, Number(unit.percentage));
                }
                
                // 修复 level
                if (isNaN(unit.level) || unit.level === null || unit.level === undefined) {
                    console.warn(`修复军队 ${aid} ${type} 的 level: ${unit.level} -> 10`);
                    unit.level = 10;
                } else {
                    unit.level = Math.max(1, Math.min(10, Number(unit.level)));
                }
                
                console.log(`军队 ${aid} ${type}: count=${unit.count}, percentage=${unit.percentage}, level=${unit.level}`);
            });
        });
        
        console.log('修复完成的数据:', armiesData);
        console.groupEnd();
        
        return armiesData;
    },

    runBearHunt(context) {
        console.group('[battle-actions] 猎熊行动');
        
        context.state.activeTab = 'analytics';
        context.state.batchState.running = true;
        context.state.batchState.progress = 0;
        context.state.batchState.finished = false;
        let totalDamage = 0;
        const simulations = context.state.gameConfig.bearHunt.simulations;

        console.log(`开始 ${simulations} 次猎熊模拟`);

        const runSimulation = async (i) => {
            if (i >= simulations) {
                const avgDamage = totalDamage / simulations;
                alert(`猎熊行动 ${simulations} 次模拟完成!\n平均总伤害: ${context.actions.formatNum(context, avgDamage)}`);
                context.state.batchState.running = false;
                console.groupEnd();
                return;
            }

            console.log(`执行第 ${i + 1}/${simulations} 次模拟`);
            const armiesData = this.prepareArmiesDataForCore(context);
            const sim = new BattleCore(armiesData, context.state.gameConfig, context.actions.getUnitNameStatic, 'bearHunt');
            
            while (!sim.checkWinner(true)) { 
                sim.runRound(true); 
            }
            
            const stats = sim.getFinalStats();
            const damage = stats.statsByType[1].reduce((sum, typeStat) => sum + typeStat.dmgDealt, 0);
            totalDamage += damage;
            
            context.state.batchState.progress = Math.round(((i + 1) / simulations) * 100);
            await new Promise(r => setTimeout(r, 0));
            runSimulation(i + 1);
        };
        
        runSimulation(0);
    },

    async runBatchTest(context) {
        console.group('[battle-actions] 批量测试');
        
        context.state.batchState.running = true;
        context.state.batchState.progress = 0;
        context.state.batchState.finished = false;
        let wins1 = 0, wins2 = 0, draws = 0, totalRounds = 0, N = 100;

        console.log(`开始 ${N} 次批量测试`);

        for (let i = 0; i < N; i++) {
            const armiesData = this.prepareArmiesDataForCore(context);
            let sim = new BattleCore(armiesData, context.state.gameConfig, context.actions.getUnitNameStatic, 'standard');
            
            while (!sim.checkWinner(true)) { 
                sim.runRound(true); 
            }
            
            if (sim.winner === 1) wins1++;
            else if (sim.winner === 2) wins2++;
            else draws++;
            totalRounds += sim.round;

            if ((i + 1) % 5 === 0) {
                context.state.batchState.progress = Math.round(((i + 1) / N) * 100);
                await new Promise(r => setTimeout(r, 0));
            }
        }

        context.state.batchState = {
            running: false,
            finished: true,
            progress: 100,
            wins1: parseFloat((wins1 / N * 100).toFixed(1)),
            wins2: parseFloat((wins2 / N * 100).toFixed(1)),
            draws: parseFloat((draws / N * 100).toFixed(1)),
            avgRounds: parseFloat((totalRounds / N).toFixed(1))
        };

        const id1 = context.state.selectedTemplates[1];
        const id2 = context.state.selectedTemplates[2];
        if (id1 !== 'custom' && id2 !== 'custom') {
            context.actions.updateMatchupHistory(context, id1, id2, { wins1, wins2, draws });
        }
        
        console.log('批量测试完成:', context.state.batchState);
        console.groupEnd();
    },

    endBattle(context) {
        console.group('[battle-actions] 结束战斗');
        
        context.state.battleState.inProgress = false;
        const winnerText = context.state.core.winner === 1 ? 
            `${context.state.armyNames[1]}获胜` : 
            (context.state.core.winner === 2 ? 
                `${context.state.armyNames[2]}获胜` : 
                '平局');
        
        console.log(`战斗结果: ${winnerText}, 回合数: ${context.state.core.round}`);
        
        context.state.logHistory.push({ 
            id: Date.now(), 
            title: `${context.state.armyNames[1]} vs ${context.state.armyNames[2]} (${context.state.core.round}回合)`, 
            result: winnerText, 
            logData: context.state.core.log 
        });
        
        context.actions.saveLogHistory(context);
        const finalStats = context.state.core.getFinalStats();
        Object.assign(context.state.result, finalStats);
        context.state.result.winner = context.state.core.winner;
        context.state.result.totalRounds = context.state.core.round;
        context.state.activeTab = 'analytics';
        
        console.log('战斗结束处理完成');
        console.groupEnd();
    },

    resetBattle(context) {
        console.log('[battle-actions] 重置战斗');
        context.state.battleState.inProgress = false;
        context.state.battleState.paused = false;
        context.state.core = null;
        context.state.battleLog = [];
        context.state.battleUnits = { 1: [], 2: [] };
        context.state.result = context.actions.createEmptyResult(context);
    },

    viewLog(context, id) {
        const logItem = context.state.logHistory.find(l => l.id === id);
        if (logItem) {
            context.state.battleLog = logItem.logData;
            context.state.activeTab = 'battle';
            context.actions.closeModal(context);
        }
    },

    deleteLog(context, id) {
        if (confirm("确定删除这条历史日志吗？")) {
            context.state.logHistory = context.state.logHistory.filter(l => l.id !== id);
            context.actions.saveLogHistory(context);
        }
    },

    togglePause(context) {
        if (context.state.battleState.inProgress) {
            context.state.battleState.paused = !context.state.battleState.paused;
            if (!context.state.battleState.paused) {
                this.runStandardBattle(context); 
            }
        }
    },

    toggleAnimation(context) {
        context.state.battleState.animationEnabled = !context.state.battleState.animationEnabled;
    },

    updateBattleSpeed(context, speed) {
        context.state.battleSpeed = speed;
    }
};
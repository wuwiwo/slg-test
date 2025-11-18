// store/state.js (完整修复版)
import { createDefaultGameConfig, LABELS } from '../config.js';

export function createInitialState() {
    console.group('[state.js] 创建初始状态');
    
    const unitTypes = ['shield', 'spear', 'archer', 'mage'];
    
    const createInitialArmies = () => {
        console.log('[state.js] 创建初始军队数据');
        const emptyArmy = () => {
            const army = { mode: 'free', totalCount: 100000 };
            unitTypes.forEach(type => {
                army[type] = { 
                    level: 10, 
                    count: 0, 
                    percentage: 0 
                };
                console.log(`[state.js] 初始化 ${type}: count=0, percentage=0, level=10`);
            });
            return army;
        };
        return { 1: emptyArmy(), 2: emptyArmy() };
    };

    // 尝试从本地存储加载上次的阵容
    const loadLastArmies = () => {
        try {
            const saved = localStorage.getItem('sim_last_armies_v2');
            if (saved) {
                const parsed = JSON.parse(saved);
                console.log('[state.js] 从本地存储加载阵容:', parsed);
                
                // 验证数据结构并修复可能的 NaN 值
                if (parsed[1] && parsed[2]) {
                    const fixedArmies = fixLoadedArmiesData(parsed);
                    console.log('[state.js] 修复后的阵容数据:', fixedArmies);
                    return fixedArmies;
                } else {
                    console.warn('[state.js] 本地存储数据格式无效，使用默认数据');
                }
            } else {
                console.log('[state.js] 没有找到本地存储数据，使用默认数据');
            }
        } catch (e) {
            console.warn('[state.js] 加载本地存储数据失败:', e);
        }
        return createInitialArmies();
    };

    // 修复从本地存储加载的数据
    const fixLoadedArmiesData = (armies) => {
        console.group('[state.js] 修复加载的军队数据');
        const fixed = {};
        
        [1, 2].forEach(aid => {
            if (!armies[aid]) {
                console.warn(`[state.js] 军队 ${aid} 数据不存在，创建默认数据`);
                fixed[aid] = createInitialArmies()[aid];
                return;
            }
            
            fixed[aid] = { ...armies[aid] };
            
            // 确保 mode 和 totalCount 存在
            if (!fixed[aid].mode) fixed[aid].mode = 'free';
            if (isNaN(fixed[aid].totalCount) || fixed[aid].totalCount === null) {
                fixed[aid].totalCount = 100000;
            }
            
            // 修复每个兵种的数据
            unitTypes.forEach(type => {
                if (!fixed[aid][type]) {
                    console.warn(`[state.js] 军队 ${aid} ${type} 数据不存在，创建默认数据`);
                    fixed[aid][type] = { level: 10, count: 0, percentage: 0 };
                } else {
                    const unit = fixed[aid][type];
                    
                    // 修复 level
                    if (isNaN(unit.level) || unit.level === null || unit.level === undefined) {
                        console.warn(`[state.js] 修复军队 ${aid} ${type} level: ${unit.level} -> 10`);
                        unit.level = 10;
                    } else {
                        unit.level = Math.max(1, Math.min(10, Number(unit.level)));
                    }
                    
                    // 修复 count
                    if (isNaN(unit.count) || unit.count === null || unit.count === undefined) {
                        console.warn(`[state.js] 修复军队 ${aid} ${type} count: ${unit.count} -> 0`);
                        unit.count = 0;
                    } else {
                        unit.count = Math.max(0, Number(unit.count));
                    }
                    
                    // 修复 percentage
                    if (isNaN(unit.percentage) || unit.percentage === null || unit.percentage === undefined) {
                        console.warn(`[state.js] 修复军队 ${aid} ${type} percentage: ${unit.percentage} -> 0`);
                        unit.percentage = 0;
                    } else {
                        unit.percentage = Math.max(0, Math.min(100, Number(unit.percentage)));
                    }
                }
                
                console.log(`[state.js] 军队 ${aid} ${type}:`, fixed[aid][type]);
            });
        });
        
        console.groupEnd();
        return fixed;
    };

    // 尝试从本地存储加载其他状态
    const loadLastState = (key, defaultValue) => {
        try {
            const saved = localStorage.getItem(`sim_last_${key}_v2`);
            if (saved) {
                const parsed = JSON.parse(saved);
                console.log(`[state.js] 加载 ${key}:`, parsed);
                return parsed;
            }
        } catch (e) {
            console.warn(`[state.js] 加载 ${key} 失败:`, e);
        }
        console.log(`[state.js] 使用默认 ${key}:`, defaultValue);
        return defaultValue;
    };

    const initialState = {
        activeTab: loadLastState('activeTab', 'setup'),
        configSubTab: 'global',
        unitTypes: unitTypes,
        gameConfig: createDefaultGameConfig(),
        labels: LABELS,
        armyNames: loadLastState('armyNames', { 1: '进攻方', 2: '防守方' }),
        armies: loadLastArmies(),
        armyTemplates: [], 
        selectedTemplates: loadLastState('selectedTemplates', { 1: 'custom', 2: 'custom' }),
        battleState: { 
            inProgress: false, 
            balanceDebuff: { 1: false, 2: false },
            paused: false,
            animationEnabled: true
        },
        battleSpeed: 1000,
        battleLog: [],
        battleUnits: { 1: [], 2: [] },
        core: null,
        result: { 
            winner: 0, 
            totalRounds: 0, 
            survivors: { 1: 0, 2: 0 }, 
            statsBySquad: { 1: [], 2: [] }, 
            statsByType: { 1: [], 2: [] }, 
            killRate: null, 
            survivabilityRate: null 
        },
        logHistory: [],
        matchupHistory: {},
        selectedAnalyticsTemplate: null,
        batchState: { 
            running: false, 
            progress: 0, 
            finished: false, 
            wins1: 0, 
            wins2: 0, 
            draws: 0, 
            avgRounds: 0 
        },
        batchHistory: [],
        gameMode: loadLastState('gameMode', 'standard'),
        modal: { active: false, type: '', title: '' },
    };

    // 最终验证初始状态
    console.log('[state.js] 最终初始状态:', initialState);
    console.groupEnd();
    
    return initialState;
}

// 添加全局调试方法到 window
if (typeof window !== 'undefined') {
    window.debugState = () => {
        console.group('[全局调试] 状态检查');
        if (window.app) {
            console.log('app.armies:', window.app.armies);
            [1, 2].forEach(aid => {
                console.log(`军队 ${aid}:`, window.app.armies[aid]);
                ['shield', 'spear', 'archer', 'mage'].forEach(type => {
                    const unit = window.app.armies[aid][type];
                    console.log(`军队 ${aid} ${type}: count=${unit.count}, isNaN=${isNaN(unit.count)}, percentage=${unit.percentage}`);
                });
            });
        } else {
            console.log('app 未定义');
        }
        console.groupEnd();
    };

    window.fixStateData = () => {
        console.group('[全局调试] 修复状态数据');
        if (window.app && window.app.armies) {
            [1, 2].forEach(aid => {
                ['shield', 'spear', 'archer', 'mage'].forEach(type => {
                    const unit = window.app.armies[aid][type];
                    if (isNaN(unit.count) || unit.count === null) {
                        console.log(`修复军队 ${aid} ${type} count: ${unit.count} -> 10000`);
                        unit.count = 10000;
                    }
                    if (isNaN(unit.percentage) || unit.percentage === null) {
                        console.log(`修复军队 ${aid} ${type} percentage: ${unit.percentage} -> 25`);
                        unit.percentage = 25;
                    }
                });
            });
            console.log('修复完成:', window.app.armies);
            alert('状态数据修复完成！');
        } else {
            console.log('无法修复：app 或 armies 未定义');
        }
        console.groupEnd();
    };
}
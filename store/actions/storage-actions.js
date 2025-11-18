// store/actions/storage-actions.js (最终合并修复版)

import { createDefaultGameConfig } from '../../config.js';

export const storageActions = {
    // 1. 包含能正常工作的 saveCurrentState
    saveCurrentState(context) {
        try {
            // 使用简单的 JSON.parse/stringify 清理响应式代理
            const cleanArmies = JSON.parse(JSON.stringify(context.state.armies));
            localStorage.setItem('sim_last_armies_v2', JSON.stringify(cleanArmies));
            localStorage.setItem('sim_last_activeTab_v2', JSON.stringify(context.state.activeTab));
            localStorage.setItem('sim_last_armyNames_v2', JSON.stringify(context.state.armyNames));
            localStorage.setItem('sim_last_selectedTemplates_v2', JSON.stringify(context.state.selectedTemplates));
            localStorage.setItem('sim_last_gameMode_v2', JSON.stringify(context.state.gameMode));
        } catch (e) {
            console.error("Failed to save state to localStorage:", e);
        }
    },

    loadGameConfig(context) {
        const savedConfig = localStorage.getItem('sim_gameConfig_v2');
        if (savedConfig) {
            context.state.gameConfig = context.actions.deepMerge(context, createDefaultGameConfig(), JSON.parse(savedConfig));
        }
    },
    
    // 2. 包含你提供的、能正确处理 Vue 代理的 saveGameConfig
    saveGameConfig: _.debounce(function(context, configToSave) {
        try {
            const safeStringify = (obj) => {
                const seen = new WeakSet();
                return JSON.stringify(obj, (key, value) => {
                    if (typeof value !== 'object' || value === null) {
                        return value;
                    }
                    if (seen.has(value)) {
                        return; // 返回 undefined 会让 JSON.stringify 忽略这个属性
                    }
                    seen.add(value);
                    if (value && (value._vnode || value.__v_isRef || value.__v_skip)) {
                        const simpleObj = {};
                        for (const prop in value) {
                            if (prop.startsWith('_') || prop.startsWith('__v')) {
                                continue;
                            }
                            if (typeof value[prop] !== 'function' && !(value[prop] instanceof HTMLElement)) {
                                simpleObj[prop] = value[prop];
                            }
                        }
                        return simpleObj;
                    }
                    return value;
                });
            };
            
            const configString = safeStringify(configToSave);
            localStorage.setItem('sim_gameConfig_v2', configString);
            
        } catch (e) {
            console.error("Failed to save game config:", e);
        }
    }, 500),

    resetGameConfig(context) {
        if (confirm("确定要将所有战斗参数、技能和单位属性恢复到默认值吗？此操作不可逆。")) {
            context.state.gameConfig = createDefaultGameConfig();
        }
    },

    loadArmyTemplates(context) {
        context.state.armyTemplates = JSON.parse(localStorage.getItem('sim_armyTemplates_v2') || '[]');
    },

    saveArmyTemplates(context) {
        localStorage.setItem('sim_armyTemplates_v2', JSON.stringify(context.state.armyTemplates));
    },

    loadMatchupHistory(context) {
        context.state.matchupHistory = JSON.parse(localStorage.getItem('sim_matchup_history_v1') || '{}');
    },

    saveMatchupHistory(context) {
        localStorage.setItem('sim_matchup_history_v1', JSON.stringify(context.state.matchupHistory));
    },

    loadLogHistory(context) {
        context.state.logHistory = JSON.parse(localStorage.getItem('sim_log_history_v4') || '[]');
    },

    saveLogHistory(context) {
        if (context.state.logHistory.length > 50) {
            context.state.logHistory.splice(0, context.state.logHistory.length - 50);
        }
        localStorage.setItem('sim_log_history_v4', JSON.stringify(context.state.logHistory));
    },

    updateMatchupHistory(context, id1, id2, results) {
        if (!context.state.matchupHistory[id1]) context.state.matchupHistory[id1] = {};
        if (!context.state.matchupHistory[id1][id2]) {
            context.state.matchupHistory[id1][id2] = { wins: 0, losses: 0, draws: 0 };
        }

        context.state.matchupHistory[id1][id2].wins += results.wins1;
        context.state.matchupHistory[id1][id2].losses += results.wins2;
        context.state.matchupHistory[id1][id2].draws += results.draws;
        context.actions.saveMatchupHistory(context);
    },

    exportArmyTemplates(context) {
        const exportData = { version: '2.0', timestamp: new Date().toISOString(), templates: context.state.armyTemplates };
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `army_templates_${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        URL.revokeObjectURL(link.href);
    },

    importArmyTemplates(context, file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const importData = JSON.parse(e.target.result);
                    if (!importData.templates || !Array.isArray(importData.templates)) throw new Error('无效的模板文件格式');
                    const validTemplates = importData.templates.filter(t => t.id && t.name && t.data);
                    if (validTemplates.length === 0) throw new Error('文件中没有有效的模板数据');
                    const existingIds = new Set(context.state.armyTemplates.map(t => t.id));
                    const newTemplates = validTemplates.filter(t => !existingIds.has(t.id));
                    if (newTemplates.length === 0) {
                        alert('所有模板都已存在，没有新的模板被导入。');
                        resolve();
                        return;
                    }
                    context.state.armyTemplates.push(...newTemplates);
                    context.actions.saveArmyTemplates(context);
                    alert(`成功导入 ${newTemplates.length} 个模板`);
                    resolve(newTemplates);
                } catch (error) {
                    alert(`导入失败: ${error.message}`);
                    reject(error);
                }
            };
            reader.onerror = () => reject(new Error('文件读取失败'));
            reader.readAsText(file);
        });
    },

    exportSingleTemplate(context, templateId) {
        const template = context.state.armyTemplates.find(t => t.id === templateId);
        if (!template) { alert('模板不存在'); return; }
        const exportData = { version: '2.0', timestamp: new Date().toISOString(), template: template };
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `template_${template.name}_${template.id}.json`;
        link.click();
        URL.revokeObjectURL(link.href);
    },

    exportUnitConfig(context) {
        const exportData = { version: '2.0', timestamp: new Date().toISOString(), gameConfig: context.state.gameConfig };
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `unit_config_${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        URL.revokeObjectURL(link.href);
    },

    importUnitConfig(context, file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const importData = JSON.parse(e.target.result);
                    if (!importData.gameConfig) throw new Error('无效的配置文件格式');
                    if (!confirm('导入配置将覆盖当前的兵种属性设置，确定要继续吗？')) { resolve(); return; }
                    context.state.gameConfig = context.actions.deepMerge(context, context.state.gameConfig, importData.gameConfig);
                    alert('兵种属性配置导入成功');
                    resolve(importData.gameConfig);
                } catch (error) {
                    alert(`导入失败: ${error.message}`);
                    reject(error);
                }
            };
            reader.onerror = () => reject(new Error('文件读取失败'));
            reader.readAsText(file);
        });
    },

    exportCurrentSetup(context) {
        const exportData = { version: '2.0', timestamp: new Date().toISOString(), armies: context.state.armies, armyNames: context.state.armyNames, gameMode: context.state.gameMode };
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `current_setup_${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        URL.revokeObjectURL(link.href);
    },

    importCurrentSetup(context, file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const importData = JSON.parse(e.target.result);
                    if (!importData.armies || !importData.armyNames) throw new Error('无效的阵容文件格式');
                    if (!confirm('导入阵容将覆盖当前的设置，确定要继续吗？')) { resolve(); return; }
                    context.state.armies = importData.armies;
                    context.state.armyNames = importData.armyNames;
                    context.state.gameMode = importData.gameMode || 'standard';
                    context.state.selectedTemplates = { 1: 'custom', 2: 'custom' };
                    context.actions.saveCurrentState(context);
                    alert('阵容设置导入成功');
                    resolve(importData);
                } catch (error) {
                    alert(`导入失败: ${error.message}`);
                    reject(error);
                }
            };
            reader.onerror = () => reject(new Error('文件读取失败'));
            reader.readAsText(file);
        });
    }
};
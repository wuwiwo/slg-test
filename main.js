// main.js (Final version with SyntaxError fix)
import {
    createInitialState
} from './store/state.js';
import {
    actions
} from './store/actions/index.js';
import {
    getters
} from './store/getters.js';
import {
    watchers
} from './store/watchers.js';

// Import UI Components
import {
    CompactArmyPanel
} from './components/CompactArmyPanel.js';
import {
    ImportExportModal
} from './components/ImportExportModal.js';
import {
    SetupTab
} from './components/SetupTab.js';
import {
    ExtendedConfigTab
} from './components/ExtendedConfigTab.js';
import {
    EnhancedBattleTab
} from './components/EnhancedBattleTab.js';
import {
    EnhancedAnalyticsTab
} from './components/EnhancedAnalyticsTab.js';
import {
    BatchTestPanel
} from './components/BatchTestPanel.js';

const {
    createApp,
    nextTick
} = Vue;

const app = createApp({
    data() {
        return createInitialState();
    },

    computed: {
        formattedBattleLog() {
            return getters.formattedBattleLog(this, getters, this);
        }
    },

    watch: watchers,

    created() {
        window.forceFixAllData = () => {
            console.group('[强制修复] 所有数据');
            // --- CRITICAL SYNTAX FIX: Added [1, 2] back ---
            [1, 2].forEach(aid => {
                this.unitTypes.forEach(type => {
                    const unit = this.armies[aid][type];
                    if (isNaN(unit.count) || unit.count === null || unit.count === undefined) {
                        console.log(`修复军队 ${aid} ${type} count: ${unit.count} -> 10000`);
                        unit.count = 10000;
                    }
                    if (isNaN(unit.percentage) || unit.percentage === null || unit.percentage === undefined) {
                        console.log(`修复军队 ${aid} ${type} percentage: ${unit.percentage} -> 25`);
                        unit.percentage = 25;
                    }
                    if (isNaN(unit.level) || unit.level === null || unit.level === undefined) {
                        console.log(`修复军队 ${aid} ${type} level: ${unit.level} -> 10`);
                        unit.level = 10;
                    }
                });
                if (isNaN(this.armies[aid].totalCount)) this.armies[aid].totalCount = 30000;
                if (!this.armies[aid].mode) this.armies[aid].mode = 'free';
            });
            console.log('修复完成:', this.armies);
            alert('所有数据修复完成！现在可以开始战斗。');
            console.groupEnd();
        };

        window.validateCurrentData = () => {
            console.group('[验证] 当前数据状态');
            if (this.armies) {
                // --- CRITICAL SYNTAX FIX: Added [1, 2] back ---
                [1, 2].forEach(aid => {
                    console.log(`=== 军队 ${aid} ===`);
                    console.log('模式:', this.armies[aid].mode);
                    console.log('总数:', this.armies[aid].totalCount);
                    this.unitTypes.forEach(type => {
                        const unit = this.armies[aid][type];
                        console.log(`${type}: count=${unit.count}, isNaN=${isNaN(unit.count)}, percentage=${unit.percentage}, level=${unit.level}`);
                    });
                });
            } else {
                console.error('armies 数据不存在！');
            }
            console.groupEnd();
        };
        
        console.log('全局方法已加载: forceFixAllData(), validateCurrentData()');

        this.debouncedSaveState = _.debounce(() => {
            this.saveCurrentState();
        }, 1000);

        this.loadGameConfig();
        this.loadArmyTemplates();
        this.loadLogHistory();
        this.loadMatchupHistory();
        this.loadBatchHistory();
    },

    methods: {
        _getContext() {
            return {
                state: this,
                actions: this,
                getters: getters,
                root: this,
                nextTick: nextTick
            };
        },

        autoSaveState() {
            this.debouncedSaveState();
        },

        saveCurrentState() {
            actions.saveCurrentState(this._getContext());
        },

        // --- Action Dispatchers ---
        handlePercentageChange(payload) {
            actions.handlePercentageUpdate(this._getContext(), payload);
        },
        handleGameConfigUpdate(payload) {
            actions.handleGameConfigUpdate(this._getContext(), payload);
        },
        updateCountsFromPercentages(aid, changedType) {
            actions.updateCountsFromPercentages(this._getContext(), aid, changedType);
        },
        handleLevelChange(payload) {
            actions.handleLevelChange(this._getContext(), payload);
        },
        handleCountChange(payload) {
            actions.handleCountChange(this._getContext(), payload);
        },
        handleModeChange(payload) {
            actions.handleModeChange(this._getContext(), payload);
        },
        promptToSaveTemplate(aid) {
            actions.promptToSaveTemplate(this._getContext(), aid);
        },
        loadArmyTemplate(payload) {
            actions.loadArmyTemplate(this._getContext(), payload);
        },
        updateArmyTemplate(templateId, newName) {
            actions.updateArmyTemplate(this._getContext(), templateId, newName);
        },
        deleteArmyTemplate(templateId) {
            actions.deleteArmyTemplate(this._getContext(), templateId);
        },
        loadGameConfig() {
            actions.loadGameConfig(this._getContext());
        },
        saveGameConfig(config) {
            actions.saveGameConfig(this._getContext(), config);
        },
        resetGameConfig() {
            actions.resetGameConfig(this._getContext());
        },
        loadArmyTemplates() {
            actions.loadArmyTemplates(this._getContext());
        },
        saveArmyTemplates() {
            actions.saveArmyTemplates(this._getContext());
        },
        loadMatchupHistory() {
            actions.loadMatchupHistory(this._getContext());
        },
        saveMatchupHistory() {
            actions.saveMatchupHistory(this._getContext());
        },
        loadLogHistory() {
            actions.loadLogHistory(this._getContext());
        },
        saveLogHistory() {
            actions.saveLogHistory(this._getContext());
        },
        startBattle() {
            actions.startBattle(this._getContext());
        },
        resetBattle() {
            actions.resetBattle(this._getContext());
        },
        viewLog(id) {
            actions.viewLog(this._getContext(), id);
        },
        deleteLog(id) {
            actions.deleteLog(this._getContext(), id);
        },
        openModal(type, title) {
            actions.openModal(this._getContext(), type, title);
        },
        closeModal() {
            actions.closeModal(this._getContext());
        },
        updateUI() {
            actions.updateUI(this._getContext());
        },
        createEmptyResult() {
            return actions.createEmptyResult(this._getContext());
        },
        copyBattleLog() {
            actions.copyBattleLog(this._getContext());
        },
        togglePause() {
            actions.togglePause(this._getContext());
        },
        toggleAnimation() {
            actions.toggleAnimation(this._getContext());
        },
        updateBattleSpeed(speed) {
            actions.updateBattleSpeed(this._getContext(), speed);
        },
        loadBatchHistory() {
            actions.loadBatchHistory(this._getContext());
        },

        // --- UTILS & FORMATTERS DISPATCHERS ---
        getUnitNameStatic(type) {
            return actions.getUnitNameStatic(type);
        },
        formatNum(n) {
            return actions.formatNum(this._getContext(), n);
        },
        deepMerge(target, source) {
            return actions.deepMerge(this._getContext(), target, source);
        },
        formatLogToHTML(log) {
            return actions.formatLogToHTML(this._getContext(), log);
        },
        generateDetailedCombatLog(log) {
            return actions.generateDetailedCombatLog(this._getContext(), log);
        },
        generateCombatDetailHTML(data) {
            return actions.generateCombatDetailHTML(this._getContext(), data);
        },

        // Batch Test Methods
        startHierarchicalTest(config) {
            actions.runHierarchicalBatchTest(this._getContext(), config);
        },
        cancelTest() {
            actions.cancelBatchTest(this._getContext());
        },
        exportResults() {
            if (!this.batchState.finalRankings) {
                alert('没有可导出的测试结果。');
                return;
            }
            const data = {
                rankings: this.batchState.finalRankings,
                timestamp: new Date().toISOString()
            };
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `batch_test_results_${Date.now()}.json`;
            link.click();
            URL.revokeObjectURL(url);
        },
        resetBatchState() {
            this.batchState = createInitialState().batchState;
        },

        // Import/Export Methods
        exportTemplates() {
            actions.exportArmyTemplates(this._getContext());
        },
        exportUnitConfig() {
            actions.exportUnitConfig(this._getContext());
        },
        exportCurrentSetup() {
            actions.exportCurrentSetup(this._getContext());
        },
        exportSingleTemplate(templateId) {
            actions.exportSingleTemplate(this._getContext(), templateId);
        },
        importTemplates(file) {
            actions.importArmyTemplates(this._getContext(), file);
        },
        importUnitConfig(file) {
            actions.importUnitConfig(this._getContext(), file);
        },
        importCurrentSetup(file) {
            actions.importCurrentSetup(this._getContext(), file);
        },

        // Global Reset
        resetToDefault() {
            if (confirm('确定要重置所有设置为默认值吗？这将清除当前的阵容、模板和所有历史记录。')) {
                const initialState = createInitialState();
                Object.assign(this, initialState);
                localStorage.clear();
                alert('已重置为默认设置');
            }
        }
    }
});

// Register Components
app.component('compact-army-panel', CompactArmyPanel);
app.component('import-export-modal', ImportExportModal);
app.component('setup-tab', SetupTab);
app.component('extended-config-tab', ExtendedConfigTab);
app.component('enhanced-battle-tab', EnhancedBattleTab);
app.component('enhanced-analytics-tab', EnhancedAnalyticsTab);
app.component('batch-test-panel', BatchTestPanel);

app.mount('#app');
// components/SetupTab.js
export const SetupTab = {
    template: `
        <div class="page active" v-if="active">
            <!-- 数据管理 -->
            <div class="card">
                <div class="card-title">
                    <i>📁</i> 数据管理
                </div>
                <div class="battle-controls">
                    <button @click="openImportExport('export')" class="btn btn-secondary">
                        <i>📤</i> 导出数据
                    </button>
                    <button @click="openImportExport('import')" class="btn btn-secondary">
                        <i>📥</i> 导入数据
                    </button>
                    <button @click="resetToDefault" class="btn btn-danger">
                        <i>🔄</i> 重置所有
                    </button>
                </div>
            </div>

            <!-- 阵容配置 -->
            <div class="card">
                <div class="card-title">
                    <i>⚔️</i> 阵容配置
                </div>
                
                <div class="compact-grid">
                    <compact-army-panel
                        :army-id="1"
                        :army="armies[1]"
                        :army-name="armyNames[1]"
                        :unit-types="unitTypes"
                        :labels="labels"
                        :selected-template="selectedTemplates[1]"
                        :army-templates="armyTemplates"
                        :game-config="gameConfig"
                        @update-army-name="$emit('update-army-name', $event)"
                        @level-change="$emit('level-change', $event)"
                        @percentage-change="$emit('percentage-change', $event)"
                        @count-change="$emit('count-change', $event)"
                        @mode-change="$emit('mode-change', $event)"
                        @template-change="$emit('template-change', $event)"
                        @save-template="$emit('save-template', $event)"
                    />
                    
                    <compact-army-panel
                        :army-id="2"
                        :army="armies[2]"
                        :army-name="armyNames[2]"
                        :unit-types="unitTypes"
                        :labels="labels"
                        :selected-template="selectedTemplates[2]"
                        :army-templates="armyTemplates"
                        :game-config="gameConfig"
                        @update-army-name="$emit('update-army-name', $event)"
                        @level-change="$emit('level-change', $event)"
                        @percentage-change="$emit('percentage-change', $event)"
                        @count-change="$emit('count-change', $event)"
                        @mode-change="$emit('mode-change', $event)"
                        @template-change="$emit('template-change', $event)"
                        @save-template="$emit('save-template', $event)"
                    />
                </div>
            </div>

            <!-- 战斗控制 -->
            <div class="card">
                <div class="card-title">
                    <i>🎮</i> 战斗控制
                </div>
                <div class="battle-controls">
                    <button @click="startBattle" class="btn" :disabled="battleState.inProgress">
                        <i>⚔️</i> 开始战斗
                    </button>
                    <button @click="runBatchTest" class="btn btn-secondary" :disabled="batchState.running">
                        <i>📊</i> 批量测试
                    </button>
                     <button @click="goToBearHunt" class="btn btn-success">
                        <i>🐻</i> 猎熊行动
                    </button>
                </div>
            </div>
        </div>
    `,
    props: [
        'active', 'armies', 'armyNames', 'unitTypes', 'labels', 
        'selectedTemplates', 'armyTemplates', 'gameConfig', 'battleState', 'batchState'
    ],
    emits: [
        'update-army-name', 'level-change', 'percentage-change', 'count-change', 'mode-change', 
        'template-change', 'save-template', 'start-battle', 'run-batch-test', 'open-modal', 'reset-to-default'
    ],
    methods: {
        openImportExport(mode) {
            const title = mode === 'export' ? '导出数据' : '导入数据';
            this.$emit('open-modal', mode, title);
        },
        startBattle() {
            this.$emit('start-battle');
        },
        runBatchTest() {
            this.$emit('run-batch-test');
        },
        goToBearHunt() {
            window.location.href = 'bear.html';
        },
        resetToDefault() {
            this.$emit('reset-to-default');
        }
    }
};
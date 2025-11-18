// components/SetupTab.js (with debugging)
export const SetupTab = {
    template: `
        <div class="page active" v-if="active">
            <!-- ... (template content remains the same) ... -->
            <!-- 数据管理 -->
            <div class="card">
                <div class="card-title">
                    <i>📁</i> 数据管理
                </div>
                <div class="battle-controls">
                    <button @click="openModal('export', '导出数据')" class="btn btn-secondary">
                        <i>📤</i> 导出数据
                    </button>
                    <button @click="openModal('import', '导入数据')" class="btn btn-secondary">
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

            <!-- Import/Export Modal is now inside SetupTab -->
            <import-export-modal
                :active="isModalActive"
                :mode="modalType"
                :title="modalTitle"
                :army-templates="armyTemplates"
                @close="closeModal"
                @export-templates="$emit('export-templates')"
                @export-unit-config="$emit('export-unit-config')"
                @export-current-setup="$emit('export-current-setup')"
                @export-single-template="$emit('export-single-template', $event)"
                @import-templates="$emit('import-templates', $event)"
                @import-unit-config="$emit('import-unit-config', $event)"
                @import-current-setup="$emit('import-current-setup', $event)"
            ></import-export-modal>
        </div>
    `,
    props: [
        'active', 'armies', 'armyNames', 'unitTypes', 'labels', 
        'selectedTemplates', 'armyTemplates', 'gameConfig', 'battleState', 'batchState'
    ],
    emits: [
        'update-army-name', 'level-change', 'percentage-change', 'count-change', 'mode-change', 
        'template-change', 'save-template', 'start-battle', 'run-batch-test', 'reset-to-default',
        'export-templates', 'export-unit-config', 'export-current-setup', 'export-single-template',
        'import-templates', 'import-unit-config', 'import-current-setup'
    ],
    data() {
        // --- DEBUGGING ---
        console.log('[SetupTab] Data function is called. Initializing local state.');
        return {
            isModalActive: false,
            modalType: '',
            modalTitle: ''
        }
    },
    created() {
        // --- DEBUGGING ---
        console.log('[SetupTab] CREATED hook fired. At this point, isModalActive is:', this.isModalActive);
    },
    mounted() {
        // --- DEBUGGING ---
        console.log('[SetupTab] MOUNTED hook fired. At this point, isModalActive is:', this.isModalActive);
    },
    methods: {
        openModal(type, title) {
            // --- DEBUGGING ---
            console.group('[SetupTab] openModal method CALLED');
            console.log('  - Arguments received:', { type, title });
            console.log('  - isModalActive BEFORE change:', this.isModalActive);
            
            this.modalType = type;
            this.modalTitle = title;
            this.isModalActive = true;

            console.log('  - isModalActive AFTER change:', this.isModalActive);
            console.groupEnd();
        },
        closeModal() {
            // --- DEBUGGING ---
            console.log('[SetupTab] closeModal CALLED. Setting isModalActive to false.');
            this.isModalActive = false;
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
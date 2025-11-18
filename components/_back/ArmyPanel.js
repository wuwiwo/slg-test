// components/CompactArmyPanel.js
export const CompactArmyPanel = {
    props: ['armyId', 'army', 'armyName', 'unitTypes', 'labels', 'selectedTemplate', 'armyTemplates', 'gameConfig'],
    template: `
        <div class="army-panel-compact">
            <!-- 面板头部 -->
            <div class="army-panel-header">
                <h3 style="margin: 0; font-size: 1.1rem;">{{ armyName }}</h3>
                <div style="display: flex; gap: 8px; align-items: center;">
                    <select :value="selectedTemplate" @change="onTemplateChange" style="padding: 4px 8px; font-size: 0.8rem;">
                        <option value="custom">自定义阵容</option>
                        <option v-for="t in armyTemplates" :key="t.id" :value="t.id">{{ t.name }}</option>
                    </select>
                    <button @click="saveTemplate" class="btn btn-sm" style="padding: 4px 8px;">💾保存</button>
                </div>
            </div>

            <!-- 模式选择 -->
            <div class="army-mode-selector" style="margin: 10px 0;">
                <label style="display: flex; align-items: center; gap: 4px; font-size: 0.8rem;">
                    <input type="radio" value="free" v-model="army.mode" @change="onModeChange" />
                    <span>自由模式</span>
                </label>
                <label style="display: flex; align-items: center; gap: 4px; font-size: 0.8rem;">
                    <input type="radio" value="total" v-model="army.mode" @change="onModeChange" />
                    <span>固定总量</span>
                </label>
            </div>

            <!-- 统计信息 -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin-bottom: 10px; font-size: 0.8rem;">
                <div style="text-align: center; background: rgba(0,0,0,0.3); padding: 6px; border-radius: 4px;">
                    <div>总兵力</div>
                    <div style="font-weight: bold; color: var(--accent);">{{ formatNum(army.totalCount) }}</div>
                </div>
                <div v-if="army.mode === 'total'" style="text-align: center; background: rgba(0,0,0,0.3); padding: 6px; border-radius: 4px;">
                    <div>已分配</div>
                    <div style="font-weight: bold; color: var(--warning);">{{ totalPercentage.toFixed(1) }}%</div>
                </div>
                <div style="text-align: center; background: rgba(0,0,0,0.3); padding: 6px; border-radius: 4px;">
                    <div>集中度</div>
                    <div style="font-weight: bold; color: var(--success);">{{ hhi.toFixed(0) }}</div>
                </div>
                <div v-if="selectedUnitCount > 0" style="text-align: center; background: rgba(0,0,0,0.3); padding: 6px; border-radius: 4px;">
                    <div>兵种数</div>
                    <div style="font-weight: bold; color: #9b59b6;">{{ selectedUnitCount }}/3</div>
                </div>
            </div>

            <!-- 警告信息 -->
            <div v-if="showHHIWarning" class="hhi-warning">
                ⚠️ 阵容过于集中！(HHI: {{ hhi.toFixed(0) }} > {{ gameConfig.balance.hhiThreshold }})
            </div>
            
            <div v-if="selectedUnitCount > 3" class="unit-limit-warning">
                ❌ 最多选择3个兵种！请取消选择一些兵种。
            </div>

            <!-- 兵种配置 -->
            <div class="unit-configs">
                <div v-for="type in unitTypes" :key="type" class="unit-config-compact" :class="type">
                    <!-- 兵种头部 -->
                    <div class="unit-header">
                        <span class="unit-icon">{{ getUnitIcon(type) }}</span>
                        <span style="font-weight: bold;">{{ getUnitName(type) }}</span>
                        <span v-if="army.mode === 'total' && army[type].percentage > 0" 
                              style="font-size: 0.8rem; color: var(--warning);">
                            ({{ army[type].percentage.toFixed(1) }}%)
                        </span>
                    </div>

                    <!-- 等级选择 -->
                    <select class="unit-level-select" 
                            :value="army[type].level" 
                            @change="onLevelChange(type, $event)"
                            :disabled="!isTypeEnabled(type)">
                        <option v-for="lvl in 10" :key="lvl" :value="lvl">Lv.{{ lvl }}</option>
                    </select>

                    <!-- 数量控制 -->
                    <div class="unit-controls">
                        <template v-if="army.mode === 'total'">
                            <input type="range" class="unit-percentage-slider"
                                   min="0" max="100" step="0.1" 
                                   :value="army[type].percentage" 
                                   @input="onPercentageChange(type, $event)"
                                   :disabled="!isTypeEnabled(type)" />
                            <input type="number" class="unit-count-input"
                                   min="0" max="100" step="0.1"
                                   :value="army[type].percentage"
                                   @input="onPercentageChange(type, $event)"
                                   :disabled="!isTypeEnabled(type)" />
                        </template>
                        <template v-else>
                            <input type="number" class="unit-count-input"
                                   min="0" :max="army.totalCount"
                                   :value="army[type].count"
                                   @input="onCountChange(type, $event)"
                                   :disabled="!isTypeEnabled(type)" />
                        </template>
                    </div>
                </div>

                <!-- 单位统计信息 -->
                <div class="unit-stats" v-if="army.mode === 'free'">
                    <div v-for="type in unitTypes" :key="type" v-if="army[type].count > 0">
                        {{ getUnitName(type) }}: {{ formatNum(army[type].count) }} ({{ getUnitPercentage(type).toFixed(1) }}%)
                    </div>
                </div>
            </div>
        </div>
    `,
    computed: {
        selectedUnitCount() {
            return this.unitTypes.filter(type => {
                if (this.army.mode === 'free') {
                    return this.army[type].count > 0;
                } else {
                    return this.army[type].percentage > 0;
                }
            }).length;
        },
        totalPercentage() {
            return this.unitTypes.reduce((sum, type) => 
                sum + (this.army[type].percentage || 0), 0
            );
        },
        hhi() {
            const total = this.unitTypes.reduce((sum, type) => {
                const count = this.army.mode === 'free' ? 
                    this.army[type].count : 
                    (this.army.totalCount * this.army[type].percentage / 100);
                return sum + count;
            }, 0);
            
            if (total === 0) return 0;
            
            return this.unitTypes.reduce((sum, type) => {
                const count = this.army.mode === 'free' ? 
                    this.army[type].count : 
                    (this.army.totalCount * this.army[type].percentage / 100);
                const percentage = (count / total) * 100;
                return sum + Math.pow(percentage, 2);
            }, 0);
        },
        showHHIWarning() {
            return this.hhi > this.gameConfig.balance.hhiThreshold;
        }
    },
    methods: {
        getUnitIcon(type) {
            const icons = { shield: '🛡️', spear: '⚔️', archer: '🏹', mage: '🔮' };
            return icons[type] || '❓';
        },
        getUnitName(type) {
            return { shield: '盾兵', spear: '矛兵', archer: '弓兵', mage: '魔兵' }[type];
        },
        getUnitPercentage(type) {
            if (this.army.totalCount === 0) return 0;
            return (this.army[type].count / this.army.totalCount) * 100;
        },
        isTypeEnabled(type) {
            // 检查是否已经达到兵种数量限制
            const currentSelected = this.selectedUnitCount;
            const isCurrentlySelected = this.army.mode === 'free' ? 
                this.army[type].count > 0 : 
                this.army[type].percentage > 0;
            
            // 如果已经选了3个兵种，且当前兵种未被选中，则禁用
            if (currentSelected >= 3 && !isCurrentlySelected) {
                return false;
            }
            return true;
        },
        onLevelChange(type, event) {
            this.$emit('level-change', {
                armyId: this.armyId,
                type: type,
                value: parseInt(event.target.value)
            });
        },
        onPercentageChange(type, event) {
            if (!this.isTypeEnabled(type)) return;
            
            const value = parseFloat(event.target.value) || 0;
            this.$emit('percentage-change', {
                armyId: this.armyId,
                type: type,
                value: Math.min(100, Math.max(0, value)) // 限制在0-100
            });
        },
        onCountChange(type, event) {
            if (!this.isTypeEnabled(type)) return;
            
            const value = parseInt(event.target.value) || 0;
            this.$emit('count-change', {
                armyId: this.armyId,
                type: type,
                value: Math.min(this.army.totalCount, Math.max(0, value)) // 限制在0-总兵力
            });
        },
        onModeChange() {
            this.$emit('mode-change', {
                armyId: this.armyId,
                mode: this.army.mode
            });
        },
        onTemplateChange(event) {
            this.$emit('template-change', {
                armyId: this.armyId,
                value: event.target.value
            });
        },
        saveTemplate() {
            this.$emit('save-template', this.armyId);
        },
        formatNum(n) {
            return Math.round(n || 0).toLocaleString();
        }
    }
};
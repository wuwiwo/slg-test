// components/BattleTab.js

export const BattleTab = {
    template: `
    <div class="page" :class="{ active: active }">
        <div class="battle-controls">
            <button class="btn btn-success" @click="$emit('start-battle')" :disabled="battleState.inProgress"><i class="fas fa-play"></i> 开始</button>
            <button class="btn btn-danger" @click="$emit('reset-battle')" :disabled="!battleState.inProgress"><i class="fas fa-stop"></i> 结束</button>
            <select :value="battleSpeed" @change="$emit('update:battleSpeed', Number($event.target.value))" style="width:auto;" :disabled="battleState.inProgress">
                <option value="1000">速度 1x</option>
                <option value="500">速度 2x</option>
                <option value="50">极速</option>
            </select>
            <button class="btn btn-secondary" @click="$emit('copy-log')"><i class="fas fa-copy"></i> 复制日志</button>
        </div>
        <div v-if="battleState.balanceDebuff[1]" class="balance-warning">军队1因阵容高度集中，受到平衡性调整：造成伤害-{{balanceDebuffDamageDealt}}%，承受伤害+{{balanceDebuffDamageTaken}}%</div>
        <div v-if="battleState.balanceDebuff[2]" class="balance-warning">军队2因阵容高度集中，受到平衡性调整：造成伤害-{{balanceDebuffDamageDealt}}%，承受伤害+{{balanceDebuffDamageTaken}}%</div>
        <div class="army-display">
            <div class="army-panel" v-for="aid in [1,2]" :key="'battle-army-'+aid">
                <div style="text-align:center; font-weight:bold; margin-bottom:5px; color:var(--accent)">{{armyNames[aid]}} (军队{{aid}})</div>
                <div v-for="squad in battleUnits[aid]" :key="squad.id" class="squad-bar" :class="squad.type">
                    <div class="bar-info">
                        <span><span class="unit-icon" :class="squad.type" style="width:16px;height:16px;font-size:0.7rem;display:inline-flex;margin-right:4px;"></span>{{squad.id}}</span>
                        <span>{{formatNum(squad.count)}}</span>
                    </div>
                    <div class="progress-track"><div class="progress-fill" :style="{width: squad.hpPercent + '%'}"></div></div>
                    <div class="debuff-icons">
                        <span v-if="squad.debuffs.some(d => d.type === 'silenced')" title="沉默中">🤫</span>
                        <span v-if="squad.debuffs.find(d => d.type === 'arcaneMark')" class="arcane-mark-icon" :title="'奥术印记 x'+squad.debuffs.find(d => d.type === 'arcaneMark').stacks">🔮{{squad.debuffs.find(d => d.type === 'arcaneMark').stacks}}</span>
                    </div>
                </div>
            </div>
        </div>
        <div class="card">
            <div class="card-title"><i class="fas fa-align-left"></i> 战斗日志</div>
            <div class="battle-log" ref="logContainer" v-html="formattedBattleLog"></div>
        </div>
    </div>
    `,
    props: {
        active: Boolean,
        battleState: Object,
        battleSpeed: Number,
        armyNames: Object,
        battleUnits: Object,
        formattedBattleLog: String,
        balanceDebuffDamageDealt: Number,
        balanceDebuffDamageTaken: Number
    },
    emits: ['start-battle', 'reset-battle', 'update:battleSpeed', 'copy-log'],
    methods: {
        formatNum(n) { return Math.round(n || 0).toLocaleString(); }
    },
    watch: {
        // This watcher is now scoped to this component and ensures the log scrolls automatically.
        formattedBattleLog(newValue, oldValue) {
            // Only scroll if new content was added
            if (newValue.length > oldValue.length) {
                // nextTick waits for the DOM to update before trying to scroll
                this.$nextTick(() => {
                    const container = this.$refs.logContainer;
                    if (container) {
                        container.scrollTop = container.scrollHeight;
                    }
                });
            }
        }
    }
};
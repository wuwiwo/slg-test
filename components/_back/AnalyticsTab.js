// components/AnalyticsTab.js

export const AnalyticsTab = {
    template: `
    <div class="page" :class="{ active: active }">
         <div class="battle-controls">
             <button class="btn btn-secondary" @click="$emit('open-modal', 'logs', '历史日志')"><i class="fas fa-history"></i> 查看历史日志</button>
         </div>
         <div class="config-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); margin-bottom:20px;" v-if="result.winner !== 0">
            <div class="stat-box"><div class="stat-num" :style="{color: result.winner===3 ? '#95a5a6' : (result.winner===1 ? 'var(--accent)' : 'var(--danger)')}">{{getWinnerText()}}</div><div class="stat-desc">战斗结果</div></div>
            <div class="stat-box"><div class="stat-num">{{result.totalRounds}}</div><div class="stat-desc">总回合数</div></div>
            <div class="stat-box"><div class="stat-num">{{formatNum(result.survivors[1])}}</div><div class="stat-desc">{{armyNames[1]}}幸存</div></div>
            <div class="stat-box"><div class="stat-num">{{formatNum(result.survivors[2])}}</div><div class="stat-desc">{{armyNames[2]}}幸存</div></div>
        </div>
        <div v-if="result.killRate" class="config-grid" style="grid-template-columns: 1fr 1fr; margin-bottom:20px;">
             <div class="stat-box"><div class="stat-num percent-dmg">{{result.killRate[1]}}%</div><div class="stat-desc">{{armyNames[1]}} 击杀率</div></div>
             <div class="stat-box"><div class="stat-num percent-tank">{{result.survivabilityRate[1]}}%</div><div class="stat-desc">{{armyNames[1]}} 幸存率</div></div>
             <div class="stat-box"><div class="stat-num percent-dmg">{{result.killRate[2]}}%</div><div class="stat-desc">{{armyNames[2]}} 击杀率</div></div>
             <div class="stat-box"><div class="stat-num percent-tank">{{result.survivabilityRate[2]}}%</div><div class="stat-desc">{{armyNames[2]}} 幸存率</div></div>
        </div>
        
        <div class="card">
            <div class="card-title"><i class="fas fa-trophy"></i> 阵容强度排行榜</div>
            <div v-if="leaderboardData.length === 0" class="empty-state">
                暂无排行数据。请使用已保存的阵容模板进行“快速批量测试”以生成数据。
            </div>
            <div style="overflow-x:auto" v-else>
                <table class="data-table">
                   <thead><tr><th>#</th><th>阵容名称</th><th>性能积分</th><th>总战绩 (胜-负-平)</th><th>总场次</th></tr></thead>
                    <tbody>
                       <tr v-for="(item, index) in leaderboardData" :key="item.id">
                          <td>{{ index + 1 }}</td>
                          <td>{{ item.name }}</td>
                          <td class="percent-dmg">{{ item.score }}</td>
                          <td>{{ item.record }}</td>
                          <td>{{ item.games }}</td>
                       </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <div class="card">
            <div class="card-title"><i class="fas fa-chess"></i> 阵容对决分析</div>
            <div class="control-group" style="margin-bottom: 15px;">
                <label>选择一个阵容来查看其详细对战胜率：</label>
                <select :value="selectedAnalyticsTemplate" @change="$emit('update:selectedAnalyticsTemplate', $event.target.value)">
                    <option :value="null">-- 请选择 --</option>
                    <option v-for="template in armyTemplates" :key="template.id" :value="template.id">{{ template.name }}</option>
                </select>
            </div>
            <div v-if="!selectedAnalyticsTemplate" class="empty-state">请先选择一个阵容</div>
            <div v-else-if="selectedMatchupDetails.length === 0" class="empty-state">该阵容暂无有效的对战数据</div>
            <div style="overflow-x:auto" v-else>
                 <table class="data-table">
                   <thead><tr><th>对手阵容</th><th>胜率</th><th>战绩 (胜-负-平)</th><th>总场次</th></tr></thead>
                    <tbody>
                       <tr v-for="item in selectedMatchupDetails" :key="item.opponentName">
                          <td>{{ item.opponentName }}</td>
                          <td :class="{'percent-dmg': item.winRate >= 50, 'percent-tank': item.winRate < 50}">{{ item.winRate }}%</td>
                          <td>{{ item.record }}</td>
                          <td>{{ item.games }}</td>
                       </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <div class="card" v-if="result.winner !== 0">
            <div class="card-title"><i class="fas fa-chart-pie"></i> 伤害与承伤分析</div>
             <div style="height:250px;"><canvas ref="analyticsChart"></canvas></div>
        </div>
        <div v-for="aid in [1,2]" :key="'res-'+aid" class="card" v-if="result.winner !== 0">
            <div class="card-title"><i class="fas fa-list-alt"></i> {{armyNames[aid]}} (军队 {{aid}}) 详细数据统计</div>
            <div style="overflow-x:auto">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th rowspan="2">方阵ID</th>
                            <th colspan="2">造成伤害</th>
                            <th colspan="2">承受伤害</th>
                            <th rowspan="2">技能贡献(伤害/减伤)</th>
                            <th rowspan="2" style="width: 25%">技能/天赋统计</th>
                        </tr>
                        <tr><th>总值</th><th>占比</th><th>总值</th><th>占比</th></tr>
                    </thead>
                    <tbody>
                        <tr v-for="squad in result.statsBySquad[aid]" :key="squad.id">
                            <td>{{squad.id}}</td>
                            <td>{{formatNum(squad.dmgDealt)}}</td>
                            <td class="percent-dmg">{{squad.dmgDealtPercent}}%</td>
                            <td>{{formatNum(squad.dmgTaken)}}</td>
                            <td class="percent-tank">{{squad.dmgTakenPercent}}%</td>
                            <td style="text-align:left; font-size:0.75rem;" v-html="formatContributionStats(squad)"></td>
                            <td style="text-align:left; font-size:0.75rem;" v-html="formatSkillStats(squad)"></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div v-if="result.statsByType[aid].length" style="overflow-x:auto; margin-top: 15px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 15px;">
                 <h4 style="margin-bottom:10px; font-size:1rem;">兵种汇总统计</h4>
                 <table class="data-table">
                    <thead>
                        <tr><th>兵种</th><th>造成总伤害</th><th>团队伤害占比</th><th>承受总伤害</th><th>团队承伤占比</th></tr>
                    </thead>
                     <tbody>
                        <tr v-for="summary in result.statsByType[aid]" :key="summary.type">
                           <td><div style="display:flex; align-items:center; justify-content:center; gap: 5px;"><div class="unit-icon" :class="summary.type"></div>{{getUnitName(summary.type)}}</div></td>
                           <td>{{formatNum(summary.dmgDealt)}}</td>
                           <td class="percent-dmg">{{summary.dmgDealtPercent}}%</td>
                           <td>{{formatNum(summary.dmgTaken)}}</td>
                           <td class="percent-tank">{{summary.dmgTakenPercent}}%</td>
                        </tr>
                     </tbody>
                 </table>
            </div>
        </div>
        <div class="card">
            <div class="card-title"><i class="fas fa-flask"></i> 快速批量测试 (100次)</div>
            <div v-if="!batchState.running" style="text-align:center; padding:20px;">
                <button class="btn btn-success" style="font-size:1.2rem; padding:15px 30px; margin:0 auto;" @click="$emit('run-batch-test')">
                    <i class="fas fa-rocket"></i> 开始 100 次模拟
                </button>
            </div>
            <div v-else style="text-align:center; padding:20px;">
                <i class="fas fa-spinner fa-spin" style="font-size:2rem; color:var(--accent)"></i>
                <div style="margin-top:10px;">正在模拟... ({{batchState.progress}}%)</div>
            </div>
            <div v-if="batchState.finished" style="display:flex; justify-content:space-around; margin-top:20px; padding-top:20px; border-top:1px solid rgba(255,255,255,0.1);">
                <div class="stat-box"><div class="stat-num" style="color:#3498db">{{batchState.wins1}}%</div><div class="stat-desc">{{armyNames[1]}}胜率</div></div>
                <div class="stat-box"><div class="stat-num" style="color:#95a5a6">{{batchState.draws}}%</div><div class="stat-desc">平局率</div></div>
                <div class="stat-box"><div class="stat-num" style="color:#e74c3c">{{batchState.wins2}}%</div><div class="stat-desc">{{armyNames[2]}}胜率</div></div>
                <div class="stat-box"><div class="stat-num">{{batchState.avgRounds}}</div><div class="stat-desc">平均回合</div></div>
            </div>
        </div>
    </div>
    `,
    props: {
        active: Boolean,
        result: Object,
        armyNames: Object,
        leaderboardData: Array,
        armyTemplates: Array,
        selectedAnalyticsTemplate: [String, Number, null],
        selectedMatchupDetails: Array,
        batchState: Object,
        labels: Object
    },
    emits: ['open-modal', 'update:selectedAnalyticsTemplate', 'run-batch-test'],
    data() {
        return {
            chart: null // Each component can have its own local state
        }
    },
    watch: {
        // When the result data changes, update the chart
        result: {
            handler() {
                // We must also check if the tab is active to avoid trying to draw on a hidden canvas
                if (this.active) {
                    this.updateChart();
                }
            },
            deep: true
        },
        // When the tab becomes active, if there's data, draw the chart
        active(isActive) {
            if (isActive && this.result.winner !== 0) {
                this.updateChart();
            }
        }
    },
    methods: {
        formatNum(n) { return Math.round(n || 0).toLocaleString(); },
        getUnitName(t) { return { shield: '盾兵', spear: '矛兵', archer: '弓兵', mage: '魔兵' }[t]; },
        getWinnerText() { 
            if (this.result.winner === 1) return `${this.armyNames[1]}获胜`;
            if (this.result.winner === 2) return `${this.armyNames[2]}获胜`;
            return '平局';
        },
        formatSkillStats(squad) {
            if(!squad || !squad.skills || Object.keys(squad.skills).length === 0) return '-'; 
            let output = [];
            Object.entries(squad.skills).forEach(([key, value]) => {
                if (value > 0) output.push(`${this.labels.skills[squad.type]?.[key] || key}: ${this.formatNum(value)}次`);
            });
            return output.join('<br>');
        },
        formatContributionStats(squad) {
            let output = [];
            if (squad.bonusSkillDamage > 0) output.push(`增伤: +${this.formatNum(squad.bonusSkillDamage)}`);
            if (squad.mitigatedDamage > 0) output.push(`减伤: -${this.formatNum(squad.mitigatedDamage)}`);
            return output.length > 0 ? output.join('<br>') : '-';
        },
        updateChart() {
            // Wait for the DOM to be ready
            this.$nextTick(() => {
                if ((!this.result.statsByType[1] && !this.result.statsByType[2]) || (this.result.statsByType[1]?.length === 0 && this.result.statsByType[2]?.length === 0)) return;

                if (this.chart) {
                    this.chart.destroy();
                }
                
                const ctx = this.$refs.analyticsChart;
                if (!ctx) return;

                const labels = [...new Set([...(this.result.statsByType[1] || []), ...(this.result.statsByType[2] || [])].map(s => this.getUnitName(s.type)))];
                const datasets = [
                    { label: `${this.armyNames[1]} 造成伤害`, data: labels.map(l => this.result.statsByType[1]?.find(s => this.getUnitName(s.type) === l)?.dmgDealt || 0), backgroundColor: '#3498db', stack: 'dealt' },
                    { label: `${this.armyNames[2]} 造成伤害`, data: labels.map(l => this.result.statsByType[2]?.find(s => this.getUnitName(s.type) === l)?.dmgDealt || 0), backgroundColor: '#e74c3c', stack: 'dealt' },
                    { label: `${this.armyNames[1]} 承受伤害`, data: labels.map(l => this.result.statsByType[1]?.find(s => this.getUnitName(s.type) === l)?.dmgTaken || 0), backgroundColor: 'rgba(52, 152, 219, 0.5)', stack: 'taken' },
                    { label: `${this.armyNames[2]} 承受伤害`, data: labels.map(l => this.result.statsByType[2]?.find(s => this.getUnitName(s.type) === l)?.dmgTaken || 0), backgroundColor: 'rgba(231, 76, 60, 0.5)', stack: 'taken' },
                ];
                this.chart = new Chart(ctx, {
                    type: 'bar', data: { labels, datasets },
                    options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } } }
                });
            });
        }
    }
};
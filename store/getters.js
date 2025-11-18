// store/getters.js

export const getters = {
    leaderboardData(state) {
        if (Object.keys(state.matchupHistory).length === 0) return [];
        
        const scores = state.armyTemplates.map(template => {
            const stats = { wins: 0, losses: 0, draws: 0, games: 0 };
            
            // 统计作为进攻方的战绩
            if (state.matchupHistory[template.id]) {
                Object.values(state.matchupHistory[template.id]).forEach(matchup => {
                    stats.wins += matchup.wins;
                    stats.losses += matchup.losses;
                    stats.draws += matchup.draws;
                });
            }
            
            // 统计作为防守方的战绩（胜负关系互换）
            Object.values(state.matchupHistory).forEach(p1History => {
                if (p1History[template.id]) {
                    const matchup = p1History[template.id];
                    stats.wins += matchup.losses;
                    stats.losses += matchup.wins;
                    stats.draws += matchup.draws;
                }
            });
            
            stats.games = stats.wins + stats.losses + stats.draws;
            const score = stats.games > 0 ? ((stats.wins * 2 + stats.draws) / (stats.games * 2)) * 100 : 0;

            return {
                id: template.id, 
                name: template.name,
                score: parseFloat(score.toFixed(1)),
                record: `${stats.wins}-${stats.losses}-${stats.draws}`,
                games: stats.games,
            };
        });
        
        return scores.filter(s => s.games > 0).sort((a, b) => b.score - a.score);
    },

    selectedMatchupDetails(state) {
        if (!state.selectedAnalyticsTemplate) return [];
        const templateId = state.selectedAnalyticsTemplate;
        const details = [];

        state.armyTemplates.forEach(opponent => {
            if (opponent.id === templateId) return;
            let wins = 0, losses = 0, draws = 0;
            
            // 统计作为进攻方对阵该对手
            if (state.matchupHistory[templateId] && state.matchupHistory[templateId][opponent.id]) {
                const matchup = state.matchupHistory[templateId][opponent.id];
                wins += matchup.wins;
                losses += matchup.losses;
                draws += matchup.draws;
            }
            
            // 统计作为防守方对阵该对手（胜负关系互换）
            if (state.matchupHistory[opponent.id] && state.matchupHistory[opponent.id][templateId]) {
                const matchup = state.matchupHistory[opponent.id][templateId];
                wins += matchup.losses;
                losses += matchup.wins;
                draws += matchup.draws;
            }
            
            const games = wins + losses + draws;
            if (games > 0) {
                details.push({
                    opponentName: opponent.name,
                    winRate: parseFloat(((wins / games) * 100).toFixed(1)),
                    record: `${wins}-${losses}-${draws}`,
                    games: games,
                });
            }
        });
        
        return details.sort((a, b) => b.winRate - a.winRate);
    },

    // store/getters.js - 修复 formattedBattleLog
    // store/getters.js - 修复调用方式

formattedBattleLog(state, getters, root) {
    // 通过 root 参数访问组件实例的方法，确保传递正确的参数
    return state.battleLog.map(log => {
        // 确保 log 是有效的日志对象
        if (!log || typeof log !== 'object' || !log.type) {
            console.warn('[formattedBattleLog] 无效的日志对象:', log);
            return '';
        }
        
        // 直接调用 root 的方法，而不是通过 actions
        try {
            return root.formatLogToHTML(log);
        } catch (error) {
            console.error('[formattedBattleLog] 格式化日志时出错:', error, log);
            return '<div class="log-item">[日志格式化错误]</div>';
        }
    }).join('');
}
};
// === GETTERS_END ===
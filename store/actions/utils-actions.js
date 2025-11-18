// store/actions/utils-actions.js (完整版)

export const utilsActions = {
    getUnitNameStatic(type) {
        return { shield: '盾兵', spear: '矛兵', archer: '弓兵', mage: '魔兵' }[type];
    },
    getUnitName(context, type) {
        return { shield: '盾兵', spear: '矛兵', archer: '弓兵', mage: '魔兵' }[type];
    },
    createEmptyResult(context) {
        return {
            winner: 0, totalRounds: 0, survivors: { 1: 0, 2: 0 },
            statsBySquad: { 1: [], 2: [] }, statsByType: { 1: [], 2: [] },
            killRate: null, survivabilityRate: null
        };
    },
    
    formatNum(context, n) {
        console.log(`[formatNum] 输入值: ${n}, 类型: ${typeof n}`);
        const num = Number(n);
        if (isNaN(num) || !isFinite(num)) {
            console.warn(`[formatNum] 无效数字: ${n}`);
            return '0';
        }
        const result = Math.round(num).toLocaleString();
        console.log(`[formatNum] 格式化结果: ${n} -> ${result}`);
        return result;
    },

    formatLogToHTML(context, log) {
        console.log('[formatLogToHTML] 接收到日志:', log);
        if (!log || typeof log !== 'object' || !log.type) {
            console.warn('[formatLogToHTML] 无效的日志参数:', log);
            return '';
        }
        const sideClass = log.aid ? `aid-${log.aid}` : 'system';
        switch (log.type) {
            case 'round_start': 
                return `<div class="log-item log-round">--- 第 ${log.round} 回合 开始 ---</div>`;
            case 'phase': 
                return `<div class="log-item log-phase">${log.text}</div>`;
            case 'action': 
                return `<div class="log-item ${sideClass}">${log.text}</div>`;
            case 'calculation':
                if (!log.data || typeof log.data !== 'object' || !log.data.attacker || !log.data.defender) {
                    console.warn('[formatLogToHTML] 无效的计算日志数据:', log);
                    return '<div class="log-item">[战斗数据不完整]</div>';
                }
                console.log('[formatLogToHTML] 调用 generateDetailedCombatLog');
                return this.generateDetailedCombatLog(context, log);
            case 'summary': 
                return `<div class="log-item log-summary">${log.text.replace(/\n/g, '<br>')}</div>`;
            case 'final': 
                return `<div class="log-item log-final">${log.text}</div>`;
            default: 
                return `<div class="log-item">${log.text || ''}</div>`;
        }
    },

    generateDetailedCombatLog(context, log) {
        console.log('[generateDetailedCombatLog] 接收到日志:', log);
        if (!log || typeof log !== 'object' || !log.data || typeof log.data !== 'object') {
            console.error('[generateDetailedCombatLog] 无效的日志参数:', log);
            return '<div class="log-item">[战斗详情数据错误]</div>';
        }
        
        const { data } = log;
        if (!data.attacker || !data.defender) {
            console.error('[generateDetailedCombatLog] 缺失必要的数据属性:', data);
            return '<div class="log-item">[战斗详情数据不完整]</div>';
        }
        
        const sideClass = `aid-${log.aid}`;
        const isPhysical = data.attacker.type !== 'mage';
        const damageType = isPhysical ? '物理' : '魔法';
        const damageTypeClass = isPhysical ? 'physical' : 'magic';

        const attackerCount = Math.max(0, Number(data.attacker.count) || 0);
        const defenderCount = Math.max(0, Number(data.defender.count) || 0);
        const attackerCountStr = this.formatNum(context, attackerCount);
        const defenderCountStr = this.formatNum(context, defenderCount);
        const finalDamageStr = this.formatNum(context, data.finalDamage);
        
        const theoreticalDamage = data.theoreticalDamage > 0 ? data.theoreticalDamage : 1;
        const efficiency = theoreticalDamage > 0 ? (data.finalDamage / theoreticalDamage) * 100 : 100;
        const efficiencyClass = efficiency >= 100 ? 'positive' : 'negative';
        const efficiencyStr = `${efficiency.toFixed(0)}%`;

        let highlightIcon = '';
        let highlightClass = '';
        const offensiveKeywords = ['迅猛战矛', '烈焰火炮', '大轰炸', '小轰炸', '连射'];
        const defensiveKeywords = ['钢铁盾牌', '防护力场'];

        for (const mod of data.mods) {
            if (offensiveKeywords.some(keyword => mod.includes(keyword))) {
                highlightIcon = '💥';
                highlightClass = 'offensive-skill-highlight';
                break;
            }
            if (defensiveKeywords.some(keyword => mod.includes(keyword))) {
                highlightIcon = '🛡️';
                highlightClass = 'defensive-skill-highlight';
            }
        }
        
        const detailHTML = this.generateCombatDetailHTML(context, data);

        let html = `
            <div class="log-item ${sideClass} detailed-combat-log ${highlightClass}">
                <div class="combat-header">
                    <span class="attacker-info">[${data.attacker.id}] <span class="unit-count">(${attackerCountStr})</span></span>
                    <span class="combat-icon">⚔️</span>
                    <span class="defender-info">[${data.defender.id}] <span class="unit-count">(${defenderCountStr})</span></span>
                </div>
                
                <div class="combat-result">
                    <span class="highlight-icon">${highlightIcon}</span>
                    造成 <strong class="damage-value">${finalDamageStr}</strong> ${damageType}伤害
                    <span class="efficiency-badge ${efficiencyClass}" title="伤害效率 (实际/理论)">
                        ${efficiencyStr}
                    </span>
                </div>

                <div class="damage-type-badge ${damageTypeClass}">${damageType}</div>
                <div class="log-toggler" onclick="this.nextElementSibling.style.display = this.nextElementSibling.style.display === 'block' ? 'none' : 'block'">[战斗详情]</div>
                <div class="log-detail combat-detail" style="display:none;">${detailHTML}</div>
            </div>`;
        
        console.log(`[generateDetailedCombatLog] 生成的HTML: attackerCount=${attackerCountStr}, defenderCount=${defenderCountStr}, finalDamage=${finalDamageStr}`);
        return html;
    },

    generateCombatDetailHTML(context, data) {
        console.log('[generateCombatDetailHTML] 接收到数据:', data);
        if (!data || typeof data !== 'object') {
            console.error('[generateCombatDetailHTML] 无效的数据参数:', data);
            return '<div class="combat-breakdown">[数据错误]</div>';
        }
        
        const { attacker, defender, mods, finalDamage, theoreticalDamage, calc } = data;
        if (!attacker || !defender) {
            console.error('[generateCombatDetailHTML] 缺失必要的数据属性:', {
                hasAttacker: !!attacker,
                hasDefender: !!defender,
                data: data
            });
            return '<div class="combat-breakdown">[数据不完整]</div>';
        }
        
        const safeAttacker = {
            type: attacker.type || 'unknown',
            count: Math.max(0, Number(attacker.count) || 0),
            base_patk: Number(attacker.base_patk) || 0,
            base_matk: Number(attacker.base_matk) || 0,
            id: attacker.id || '未知攻击者'
        };
        
        const safeDefender = {
            type: defender.type || 'unknown', 
            count: Math.max(0, Number(defender.count) || 0),
            base_pdef: Number(defender.base_pdef) || 0,
            base_mdef: Number(defender.base_mdef) || 0,
            id: defender.id || '未知防御者'
        };
        
        const isPhysical = safeAttacker.type !== 'mage';
        const atk_val = isPhysical ? safeAttacker.base_patk : safeAttacker.base_matk;
        const def_val = isPhysical ? safeDefender.base_pdef : safeDefender.base_mdef;
        const red_val = isPhysical ? (calc?.pRed || 0) : (calc?.mRed || 0);
        const singleDamage = atk_val * (1 - red_val);
        const theoreticalTotalRaw = singleDamage * safeAttacker.count;
        const displayTheoreticalDamage = theoreticalDamage > 0 ? theoreticalDamage : theoreticalTotalRaw;
        const efficiency = displayTheoreticalDamage > 0 ? (finalDamage / displayTheoreticalDamage) : 1;

        let html = `
            <div class="combat-breakdown">
                <div class="breakdown-section">
                    <h4>🏹 ${isPhysical ? '物理攻击' : '魔法攻击'}计算</h4>
                    <div class="calc-step"><span class="calc-label">攻方基础${isPhysical ? '攻击' : '魔法'}:</span><span class="calc-value">${atk_val.toFixed(1)}</span></div>
                    <div class="calc-step"><span class="calc-label">守方基础${isPhysical ? '防御' : '魔防'}:</span><span class="calc-value">${def_val.toFixed(1)}</span></div>
                    <div class="calc-step"><span class="calc-label">减伤率:</span><span class="calc-value">${(red_val * 100).toFixed(1)}%</span></div>
                    <div class="calc-step"><span class="calc-label">单兵伤害:</span><span class="calc-value">${singleDamage.toFixed(2)}</span></div>
                    <div class="calc-step"><span class="calc-label">理论总伤:</span><span class="calc-value">${this.formatNum(context, theoreticalTotalRaw)}</span></div>
                    <div class="calc-step final-step"><span class="calc-label">最终理论伤害 (缩放后):</span><span class="calc-value">${this.formatNum(context, displayTheoreticalDamage)}</span></div>
                </div>`;
                
        if (mods && mods.length > 0) {
            html += `<div class="breakdown-section"><h4>📊 伤害修正</h4>${mods.map(mod => `<div class="mod-item"><span class="mod-icon">📈</span><span class="mod-text">${mod}</span></div>`).join('')}</div>`;
        }
        
        html += `
                <div class="breakdown-section final-result">
                    <h4>🎯 最终结果</h4>
                    <div class="final-damage"><span class="final-label">实际造成伤害:</span><span class="final-value">${this.formatNum(context, finalDamage)}</span></div>
                    <div class="efficiency"><span class="efficiency-label">伤害效率:</span><span class="efficiency-value ${ efficiency >= 1 ? 'positive' : 'negative'}">${(efficiency * 100).toFixed(1)}%</span></div>
                </div>
            </div>`;
        
        console.log('[generateCombatDetailHTML] 生成的HTML长度:', html.length);
        return html;
    },

    copyBattleLog(context) {
        console.group('[copyBattleLog] 开始复制战斗日志');
        let text = context.state.battleLog.map((log, index) => {
            if (!log || !log.type) {
                console.log(`[copyBattleLog] 跳过无效日志 ${index}:`, log);
                return '';
            }
            console.log(`[copyBattleLog] 处理日志 ${index}:`, log.type, log);
            
            try {
                const cleanHTML = (html) => {
                    if (!html) return '';
                    return html
                        .replace(/<br\s*\/?>/gi, '\n')
                        .replace(/<[^>]+>/g, '')
                        .replace(/&nbsp;/g, ' ')
                        .replace(/\s\s+/g, ' ')
                        .replace(/\[战斗详情\]/g, '')
                        .trim();
                };
                
                let htmlContent = this.formatLogToHTML(context, log);
                let line = cleanHTML(htmlContent);
                
                if (log.type === 'calculation') {
                    console.log(`[copyBattleLog] 处理计算日志 ${index}:`, log.data);
                    if (log.data && typeof log.data === 'object') {
                        const hasRequiredData = log.data.attacker && log.data.defender;
                        console.log(`[copyBattleLog] 数据完整性检查:`, {
                            hasAttacker: !!log.data.attacker,
                            hasDefender: !!log.data.defender,
                            attacker: log.data.attacker,
                            defender: log.data.defender
                        });
                        
                        if (hasRequiredData) {
                            try {
                                let detailHTML = this.generateCombatDetailHTML(context, log.data);
                                let detailText = cleanHTML(detailHTML);
                                if (detailText && detailText !== '[数据不完整]') {
                                    line += `\n--- 详情 ---\n${detailText}\n-------------`;
                                    console.log(`[copyBattleLog] 成功生成详情 ${index}`);
                                } else {
                                    line += `\n--- 详情 ---\n[详情生成失败]\n-------------`;
                                    console.log(`[copyBattleLog] 详情生成失败 ${index}`);
                                }
                            } catch (error) {
                                console.error(`[copyBattleLog] 生成战斗详情时出错 ${index}:`, error, log.data);
                                line += `\n--- 详情 ---\n[详情生成错误]\n-------------`;
                            }
                        } else {
                            line += `\n--- 详情 ---\n[战斗数据缺失: attacker=${!!log.data.attacker}, defender=${!!log.data.defender}]\n-------------`;
                            console.log(`[copyBattleLog] 数据缺失 ${index}`);
                        }
                    } else {
                        line += `\n--- 详情 ---\n[无数据]\n-------------`;
                        console.log(`[copyBattleLog] 无数据 ${index}`);
                    }
                }
                return line;
            } catch (error) {
                console.error(`[copyBattleLog] 处理日志时出错 ${index}:`, error, log);
                return `[日志处理错误: ${log.type}]`;
            }
        }).filter(line => line && line.trim()).join('\n\n');
        
        console.log('[copyBattleLog] 最终文本长度:', text.length);
        console.groupEnd();
        
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(() => { 
                alert('详细战斗日志已复制到剪贴板'); 
            }, () => { 
                alert('复制失败'); 
            });
        } else {
            const textArea = document.createElement("textarea");
            textArea.value = text;
            textArea.style.position = "absolute";
            textArea.style.left = "-9999px";
            document.body.appendChild(textArea);
            textArea.select();
            try { 
                document.execCommand('copy'); 
                alert('详细战斗日志已复制到剪贴板 (后备模式)'); 
            } catch (err) { 
                alert('复制失败'); 
            }
            document.body.removeChild(textArea);
        }
    },

    deepMerge(context, target, source) {
        if (source === null || typeof source !== 'object') {
            return source;
        }
        if (Array.isArray(source)) {
            return [...source];
        }
        const output = { ...target };
        if (target instanceof Object && source instanceof Object) {
            Object.keys(source).forEach(key => {
                if (source[key] instanceof Object && key in target && target[key] instanceof Object) {
                    output[key] = this.deepMerge(context, target[key], source[key]); 
                } else { 
                    output[key] = source[key];
                }
            });
        }
        return output;
    }
};
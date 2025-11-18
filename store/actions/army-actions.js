// store/actions/army-actions.js (完整修复版)
export const armyActions = {
    updateCountsFromPercentages(context, aid, changedType) {
        console.group(`[army-actions] 更新军队 ${aid} 数量从百分比`);
        
        const army = context.state.armies[aid];
        if (!army) {
            console.error(`[army-actions] 军队 ${aid} 不存在`);
            console.groupEnd();
            return;
        }

        console.log(`军队 ${aid} 原始数据:`, JSON.parse(JSON.stringify(army)));

        context.nextTick(() => {
            let totalPercentage = context.state.unitTypes.reduce((sum, type) => {
                const percentage = Number(army[type]?.percentage || 0);
                console.log(`兵种 ${type} 百分比: ${percentage}`);
                return sum + (isNaN(percentage) ? 0 : percentage);
            }, 0);

            console.log(`总百分比: ${totalPercentage}`);

            if (totalPercentage > 100) {
                const excess = totalPercentage - 100;
                console.log(`百分比超过100%，超出: ${excess}`);
                if (army[changedType]) {
                    const newPercentage = Math.max(0, army[changedType].percentage - excess);
                    console.log(`调整 ${changedType} 百分比: ${army[changedType].percentage} -> ${newPercentage}`);
                    army[changedType].percentage = newPercentage;
                }
            }

            // 重新计算总百分比
            totalPercentage = context.state.unitTypes.reduce((sum, type) => {
                const percentage = Number(army[type]?.percentage || 0);
                return sum + (isNaN(percentage) ? 0 : percentage);
            }, 0);

            console.log(`调整后总百分比: ${totalPercentage}`);

            // 计算每个兵种的数量
            context.state.unitTypes.forEach(type => {
                if (army[type]) {
                    // 确保百分比是有效数字
                    let percentage = Number(army[type].percentage || 0);
                    if (isNaN(percentage)) {
                        console.warn(`兵种 ${type} 百分比无效: ${army[type].percentage}, 重置为0`);
                        percentage = 0;
                    }
                    percentage = Math.max(0, Math.min(100, percentage));
                    
                    // 确保总数是有效数字
                    let totalCount = Number(army.totalCount || 0);
                    if (isNaN(totalCount) || totalCount < 0) {
                        console.warn(`军队 ${aid} 总数无效: ${army.totalCount}, 重置为100000`);
                        totalCount = 100000;
                    }
                    
                    // 计算数量
                    const count = Math.round(totalCount * (percentage / 100));
                    
                    console.log(`兵种 ${type}: 百分比=${percentage}, 总数=${totalCount}, 计算数量=${count}`);
                    
                    army[type].percentage = parseFloat(percentage.toFixed(1));
                    army[type].count = count;
                }
            });

            console.log(`军队 ${aid} 更新后数据:`, JSON.parse(JSON.stringify(army)));
            console.groupEnd();
        });
    },

    handleLevelChange(context, { armyId, type, value }) {
        console.log(`[army-actions] 处理等级变化: 军队${armyId} ${type} -> ${value}`);
        
        const army = context.state.armies[armyId];
        if (army?.[type]) {
            const validValue = Math.max(1, Math.min(10, Number(value) || 10));
            console.log(`设置等级: ${army[type].level} -> ${validValue}`);
            army[type].level = validValue;
            context.actions.autoSaveState(context);
        } else {
            console.error(`[army-actions] 军队 ${armyId} ${type} 不存在`);
        }
    },

    handleCountChange(context, { armyId, type, value }) {
        console.log(`[army-actions] 处理数量变化: 军队${armyId} ${type} -> ${value}`);
        
        const army = context.state.armies[armyId];
        if (army?.[type]) {
            const validValue = Math.max(0, Number(value) || 0);
            console.log(`设置数量: ${army[type].count} -> ${validValue}`);
            army[type].count = validValue;
            context.actions.autoSaveState(context);
        } else {
            console.error(`[army-actions] 军队 ${armyId} ${type} 不存在`);
        }
    },

    handleModeChange(context, { armyId, mode }) {
        console.log(`[army-actions] 处理模式变化: 军队${armyId} -> ${mode}`);
        
        const army = context.state.armies[armyId];
        if (army) {
            console.log(`设置模式: ${army.mode} -> ${mode}`);
            army.mode = mode;
            context.actions.autoSaveState(context);
        } else {
            console.error(`[army-actions] 军队 ${armyId} 不存在`);
        }
    },

    promptToSaveTemplate(context, aid) {
        console.log(`[army-actions] 保存模板: 军队${aid}`);
        
        const name = prompt("请输入新阵容模板的名称：", `自定义阵容 #${context.state.armyTemplates.length + 1}`);
        if (name) {
            // 深拷贝并验证数据
            const templateData = this.validateTemplateData(JSON.parse(JSON.stringify(context.state.armies[aid])));
            
            const newTemplate = {
                id: Date.now(),
                name: name,
                data: templateData
            };
            
            console.log(`创建新模板:`, newTemplate);
            context.state.armyTemplates.push(newTemplate);
            context.actions.saveArmyTemplates(context);
            context.state.selectedTemplates[aid] = newTemplate.id;
        }
    },

    loadArmyTemplate(context, payload) {
        const { armyId, value } = payload;
        console.log(`[army-actions] 加载模板: 军队${armyId} -> ${value}`);
        
        context.state.selectedTemplates[armyId] = value === 'custom' ? 'custom' : Number(value);
        
        if (value === 'custom') {
            console.log(`军队 ${armyId} 切换到自定义模式`);
            return;
        }
        
        const template = context.state.armyTemplates.find(t => t.id === Number(value));
        if (template) {
            console.log(`找到模板:`, template);
            // 验证并修复模板数据
            const validatedData = this.validateTemplateData(JSON.parse(JSON.stringify(template.data)));
            context.state.armies[armyId] = validatedData;
            console.log(`军队 ${armyId} 加载模板完成:`, validatedData);
        } else {
            console.error(`[army-actions] 模板 ${value} 未找到`);
        }
    },

    updateArmyTemplate(context, templateId, newName) {
        console.log(`[army-actions] 更新模板: ${templateId} -> ${newName}`);
        
        const template = context.state.armyTemplates.find(t => t.id === templateId);
        if (template && newName) {
            console.log(`更新模板名称: ${template.name} -> ${newName}`);
            template.name = newName;
            context.actions.saveArmyTemplates(context);
        } else {
            console.error(`[army-actions] 模板 ${templateId} 未找到或名称无效`);
        }
    },

    deleteArmyTemplate(context, templateId) {
        console.log(`[army-actions] 删除模板: ${templateId}`);
        
        if (confirm("确定要删除这个阵容模板吗？相关的对战历史不会被删除，但可能无法正常显示。")) {
            const beforeLength = context.state.armyTemplates.length;
            context.state.armyTemplates = context.state.armyTemplates.filter(t => t.id !== templateId);
            const afterLength = context.state.armyTemplates.length;
            
            console.log(`删除模板: 数量 ${beforeLength} -> ${afterLength}`);
            
            if (context.state.selectedTemplates[1] === templateId) {
                context.state.selectedTemplates[1] = 'custom';
                console.log('军队1切换回自定义模式');
            }
            if (context.state.selectedTemplates[2] === templateId) {
                context.state.selectedTemplates[2] = 'custom';
                console.log('军队2切换回自定义模式');
            }
            context.actions.saveArmyTemplates(context);
        }
    },

    sortTemplates(context, sortBy = 'name') {
        console.log(`[army-actions] 排序模板: ${sortBy}`);
        
        const templates = [...context.state.armyTemplates];
        console.log(`排序前:`, templates.map(t => t.name));
        
        switch(sortBy) {
            case 'name':
                templates.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case 'date':
                templates.sort((a, b) => b.id - a.id);
                break;
            case 'winRate':
                templates.sort((a, b) => {
                    const aStats = context.actions.calculateTemplateStats(context, a.id);
                    const bStats = context.actions.calculateTemplateStats(context, b.id);
                    return bStats.winRate - aStats.winRate;
                });
                break;
            default:
                break;
        }
        
        console.log(`排序后:`, templates.map(t => t.name));
        context.state.armyTemplates = templates;
        context.actions.saveArmyTemplates(context);
    },

    calculateTemplateStats(context, templateId) {
        console.log(`[army-actions] 计算模板统计: ${templateId}`);
        
        let wins = 0, losses = 0, draws = 0, games = 0;
        
        if (context.state.matchupHistory[templateId]) {
            Object.values(context.state.matchupHistory[templateId]).forEach(matchup => {
                wins += matchup.wins;
                losses += matchup.losses;
                draws += matchup.draws;
            });
        }
        
        Object.values(context.state.matchupHistory).forEach(p1History => {
            if (p1History[templateId]) {
                const matchup = p1History[templateId];
                wins += matchup.losses;
                losses += matchup.wins;
                draws += matchup.draws;
            }
        });
        
        games = wins + losses + draws;
        const winRate = games > 0 ? (wins / games) * 100 : 0;
        
        console.log(`模板 ${templateId} 统计: 胜${wins} 负${losses} 平${draws} 胜率${winRate.toFixed(1)}%`);
        
        return { wins, losses, draws, games, winRate };
    },

    reorderTemplates(context, fromIndex, toIndex) {
        console.log(`[army-actions] 重新排序模板: ${fromIndex} -> ${toIndex}`);
        
        const templates = [...context.state.armyTemplates];
        const [moved] = templates.splice(fromIndex, 1);
        templates.splice(toIndex, 0, moved);
        
        console.log(`排序完成:`, templates.map(t => t.name));
        context.state.armyTemplates = templates;
        context.actions.saveArmyTemplates(context);
    },

    // 辅助方法：验证模板数据
    validateTemplateData(templateData) {
        console.group('[army-actions] 验证模板数据');
        
        if (!templateData) {
            console.warn('模板数据为空，返回默认数据');
            return { mode: 'free', totalCount: 100000 };
        }

        // 确保 mode 和 totalCount 存在
        if (!templateData.mode) templateData.mode = 'free';
        if (isNaN(templateData.totalCount) || templateData.totalCount === null) {
            templateData.totalCount = 100000;
        }

        // 验证每个兵种数据
        ['shield', 'spear', 'archer', 'mage'].forEach(type => {
            if (!templateData[type]) {
                console.warn(`兵种 ${type} 数据不存在，创建默认数据`);
                templateData[type] = { level: 10, count: 0, percentage: 0 };
            } else {
                const unit = templateData[type];
                
                // 修复 level
                if (isNaN(unit.level) || unit.level === null) {
                    console.warn(`修复 ${type} level: ${unit.level} -> 10`);
                    unit.level = 10;
                }
                
                // 修复 count
                if (isNaN(unit.count) || unit.count === null) {
                    console.warn(`修复 ${type} count: ${unit.count} -> 0`);
                    unit.count = 0;
                }
                
                // 修复 percentage
                if (isNaN(unit.percentage) || unit.percentage === null) {
                    console.warn(`修复 ${type} percentage: ${unit.percentage} -> 0`);
                    unit.percentage = 0;
                }
            }
            
            console.log(`兵种 ${type}:`, templateData[type]);
        });

        console.log('验证后的模板数据:', templateData);
        console.groupEnd();
        
        return templateData;
    }
};
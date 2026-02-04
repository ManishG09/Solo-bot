/**
 * Skill Service
 * Handles signature skill assignment and management
 */

const fs = require('fs');
const path = require('path');
const formulaParser = require('../utils/formulaParser');

let SIGNATURE_SKILLS = [];

// Load signature skills from data file
const loadSkills = () => {
    try {
        const skillsPath = path.join(__dirname, '../data/signatureSkills.json');
        const rawData = fs.readFileSync(skillsPath, 'utf-8');
        SIGNATURE_SKILLS = JSON.parse(rawData);
        console.log(`✅ Loaded ${SIGNATURE_SKILLS.length} signature skills`);
    } catch (error) {
        console.error('[SkillService] Error loading signature skills:', error.message);
        SIGNATURE_SKILLS = [];
    }
};

/**
 * Get all signature skills
 * @returns {Array} - All signature skills
 */
const getAllSkills = () => {
    if (SIGNATURE_SKILLS.length === 0) loadSkills();
    return SIGNATURE_SKILLS;
};

/**
 * Get skills available for a specific job class
 * @param {string} jobClass - Hunter's job class
 * @returns {Array} - Skills available for this class
 */
const getSkillsByClass = (jobClass) => {
    if (SIGNATURE_SKILLS.length === 0) loadSkills();

    return SIGNATURE_SKILLS.filter(skill =>
        skill.jobClass.includes(jobClass)
    );
};

/**
 * Get a specific skill by ID
 * @param {number|string} skillId - Skill ID
 * @returns {Object|null} - Skill data or null
 */
const getSkillById = (skillId) => {
    if (SIGNATURE_SKILLS.length === 0) loadSkills();

    const normalizedId = (typeof skillId === 'string' && skillId.startsWith('skill_'))
        ? parseInt(skillId.replace('skill_', ''), 10)
        : skillId;

    return SIGNATURE_SKILLS.find(skill => skill.skillId === normalizedId) || null;
};

/**
 * Assign a legacy signature skill to a hunter (compatibility)
 * @param {Object} hunter - Hunter object from user's hunters array
 * @returns {Object|null} - Assigned skill or null if conditions not met
 */
const assignSkillToHunter = (hunter) => {
    // Check if hunter is Level 10 or higher
    if ((hunter.level || 1) < 10) {
        return null;
    }

    // Check if hunter already has a skill
    if (hunter.signatureSkill && hunter.signatureSkill.skillId) {
        return getSkillById(hunter.signatureSkill.skillId);
    }

    // Get available skills for this class
    const availableSkills = getSkillsByClass(hunter.jobClass || 'Fighter');

    if (availableSkills.length === 0) {
        console.log(`[SkillService] No skills available for ${hunter.jobClass}`);
        return null;
    }

    // Assign a random skill from available options
    const selectedSkill = availableSkills[Math.floor(Math.random() * availableSkills.length)];

    // Update hunter's signature skill (legacy field)
    hunter.signatureSkill = {
        skillId: selectedSkill.skillId,
        name: selectedSkill.name,
        unlockedAt: new Date()
    };

    console.log(`[SkillService] Assigned ${selectedSkill.name} to ${hunter.name}`);
    return selectedSkill;
};

/**
 * Get primary stat key by class
 */
const getPrimaryStatKey = (jobClass = 'Fighter') => {
    const map = {
        Assassin: 'agi',
        Fighter: 'str',
        Mage: 'int',
        Tank: 'vit'
    };
    return map[jobClass] || 'str';
};

/**
 * Get equipped active skill for a hunter
 * @param {Object} hunter - Hunter object from user's hunters array
 * @returns {Object|null} - Equipped skill or null
 */
const getEquippedSkill = (hunter) => {
    if (!hunter || !hunter.skills || hunter.skills.length === 0) return null;
    if (!hunter.equippedSkillSlot) return null;

    const slotEntry = hunter.skills.find(s => s.slot === hunter.equippedSkillSlot);
    if (!slotEntry || !slotEntry.skillId) return null;

    return getSkillById(slotEntry.skillId);
};

/**
 * Check if a hunter can use their equipped active skill
 * @param {Object} hunter - Hunter object
 * @param {number} currentMana - Hunter's current mana
 * @returns {Object} - { canUse: boolean, reason: string, skill: Object }
 */
const canUseEquippedSkill = (hunter, currentMana) => {
    const skill = getEquippedSkill(hunter);
    if (!skill) {
        return { canUse: false, reason: 'No equipped skill', skill: null };
    }

    if (currentMana < (skill.manaCost || 100)) {
        return { canUse: false, reason: `Insufficient mana (${currentMana}/${skill.manaCost})`, skill };
    }

    return { canUse: true, reason: 'Ready', skill };
};

/**
 * Calculate active skill damage based on primary stat scaling only.
 * @param {Object} skill - Skill data
 * @param {Object} combatant - Combatant with attributes
 * @returns {number} - Base damage before defense calculation
 */
const calculateSkillDamage = (skill, combatant) => {
    const attr = combatant.attributes || {
        str: combatant.str || 10,
        vit: combatant.vit || 10,
        agi: combatant.agi || 10,
        int: combatant.int || 10,
        per: combatant.per || 10
    };

    const primaryKey = getPrimaryStatKey(combatant.jobClass || 'Fighter');
    const primaryVal = attr[primaryKey] || 10;
    const multiplier = (skill.formula && skill.formula.multiplier) ? skill.formula.multiplier : 1.0;

    return Math.floor(primaryVal * multiplier);
};

/**
 * Format combat log for signature skill
 * @param {Object} skill - Skill data
 * @param {string} userName - Caster's name
 * @param {string} targetName - Target's name
 * @param {number} hitCount - Number of hits (for multi-hit skills)
 * @returns {string} - Formatted combat log
 */
const formatSkillLog = (skill, userName, targetName, hitCount = 0) => {
    let log = skill.combatLog
        .replace('{user}', userName)
        .replace('{target}', targetName)
        .replace('{hitCount}', hitCount);

    return log;
};

module.exports = {
    loadSkills,
    getAllSkills,
    getSkillsByClass,
    getSkillById,
    assignSkillToHunter,
    getPrimaryStatKey,
    getEquippedSkill,
    canUseEquippedSkill,
    calculateSkillDamage,
    formatSkillLog
};

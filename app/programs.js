/* Đăng ký các chương trình tập & bộ phân giải dụng cụ linh hoạt.
 * Mã dụng cụ theo docs/HOP_DONG_GYM_YOGA.md: gym lấy từ program_rules.json (gymEquipmentLabels), yoga từ yoga.json (propLabels).
 */
(() => {
  'use strict';

  const DATA = window.APP_DATA || {};
  const toPool = labels => Object.entries(labels || {}).map(([id, label]) => ({ id, label }));

  const PROGRAMS = [
    {
      id: 'tet-2027',
      status: 'active',
      category: 'home',
      title: 'Tập tại nhà',
      subtitle: 'Tay không, tạ đơn, tạ đòn hoặc dây. Chọn số ngày và mục tiêu của bạn',
      genders: ['male', 'female'],
      equipmentPool: [
        { id: 'dumbbell', label: '1 quả tạ đơn' },
        { id: 'dumbbell_pair', label: '2 quả tạ đơn' },
        { id: 'barbell', label: 'Tạ đòn' },
        { id: 'bench', label: 'Ghế / sofa' },
        { id: 'mat', label: 'Thảm tập' },
      ],
    },
    {
      id: 'gym',
      status: 'active',
      category: 'gym',
      title: 'Phòng gym (nam và nữ)',
      subtitle: 'Máy, cáp, tạ đòn. Thiếu máy nào app tự đổi bài đó',
      genders: ['male', 'female'],
      equipmentPool: [
        { id: 'dumbbell_pair', label: 'Tạ đơn đủ cặp' },
        { id: 'barbell', label: 'Thanh đòn' },
        { id: 'bench', label: 'Ghế phẳng' },
        ...toPool((DATA.program_rules || {}).gymEquipmentLabels),
        { id: 'pullup_bar', label: 'Xà đơn' },
        { id: 'band', label: 'Dây kháng lực' },
        { id: 'mat', label: 'Thảm tập' },
      ],
    },
    {
      id: 'yoga',
      status: 'active',
      category: 'yoga',
      title: 'Yoga (nam và nữ)',
      subtitle: 'Chuỗi tư thế có dẫn nhịp thở, 15 đến 60 phút mỗi buổi',
      genders: ['male', 'female'],
      equipmentPool: toPool((DATA.yoga || {}).propLabels),
    },
  ];

  const MODE_TO_EQUIPMENT = {
    one_dumbbell: ['bodyweight', 'dumbbell', 'bench', 'mat'],
    full_kit: ['bodyweight', 'dumbbell', 'dumbbell_pair', 'barbell', 'bench', 'mat'],
  };

  function mapModeToEquipment(mode) {
    return MODE_TO_EQUIPMENT[mode] || MODE_TO_EQUIPMENT.one_dumbbell;
  }

  /**
   * Chọn biến thể bài tập phù hợp nhất theo dụng cụ đang có và giới tính.
   * Hỗ trợ cả schema hiện tại (`block.one_dumbbell` / `block.full_kit`)
   * lẫn schema mở rộng cho Gym/Yoga (`block.variants` kèm `requires: [...]`).
   */
  function resolveExerciseVariant(block, ctx = {}) {
    const mode = ctx.mode || 'one_dumbbell';
    const available = new Set(ctx.availableEquipment || mapModeToEquipment(mode));
    const gender = ctx.gender || 'male';

    if (Array.isArray(block.variants) && block.variants.length) {
      const genderMatch = v => !v.gender || v.gender === 'all' || v.gender === gender;
      const reqMatch = v => !Array.isArray(v.requires) || v.requires.every(eq => available.has(eq));
      const picked = block.variants.find(v => genderMatch(v) && reqMatch(v))
        || block.variants.find(v => reqMatch(v))
        || block.variants[block.variants.length - 1];
      return Object.assign({}, picked, { _adapted: !reqMatch(picked) });
    }

    return block[mode] || block.one_dumbbell || block.full_kit || null;
  }

  window.APP_PROGRAMS = PROGRAMS;
  window.EquipmentResolver = {
    mapModeToEquipment,
    resolveExerciseVariant,
  };
})();

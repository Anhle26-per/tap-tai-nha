/* Đăng ký các chương trình tập & bộ phân giải dụng cụ linh hoạt.
 * Thiết kế sẵn để dễ dàng mở rộng thêm:
 *   - Gym (Nam / Nữ): tự động đổi hoặc phân bổ lại bài khi thiếu bất kỳ dụng cụ nào.
 *   - Yoga (Nam / Nữ): bài chuỗi (flow), giữ tư thế (pose_hold) và hít thở.
 */
(() => {
  'use strict';

  const PROGRAMS = [
    {
      id: 'tet-2027',
      status: 'active',
      category: 'home',
      title: 'Tập tại nhà đến Tết 2027',
      subtitle: '55 ngày · Thân trên, tay, bụng & chân vừa phải',
      genders: ['male', 'female'],
      equipmentPool: [
        { id: 'dumbbell_1', label: '1 quả tạ đơn' },
        { id: 'dumbbell_2', label: '2 quả tạ đơn' },
        { id: 'barbell', label: 'Tạ đòn' },
        { id: 'chair', label: 'Ghế / sofa' },
        { id: 'mat', label: 'Thảm tập' },
      ],
    },
    {
      id: 'gym',
      status: 'planned',
      category: 'gym',
      title: 'Gym (Nam & Nữ)',
      subtitle: 'Tự động đổi & sắp xếp lại bài nếu thiếu bất kỳ dụng cụ nào',
      genders: ['male', 'female'],
      equipmentPool: [
        { id: 'barbell', label: 'Thanh đòn & Rack' },
        { id: 'dumbbells', label: 'Tạ đơn đủ mức' },
        { id: 'bench', label: 'Ghế tập điều chỉnh' },
        { id: 'cable', label: 'Máy kéo cáp' },
        { id: 'pullup_bar', label: 'Xà đơn' },
        { id: 'machines', label: 'Máy tập chuyên biệt' },
        { id: 'band', label: 'Dây kháng lực' },
      ],
    },
    {
      id: 'yoga',
      status: 'planned',
      category: 'yoga',
      title: 'Yoga (Nam & Nữ)',
      subtitle: 'Chuỗi tư thế (Flow), giữ tĩnh & điều hòa hơi thở',
      genders: ['male', 'female'],
      equipmentPool: [
        { id: 'mat', label: 'Thảm Yoga' },
        { id: 'block', label: 'Gạch Yoga (2 viên)' },
        { id: 'strap', label: 'Dây hỗ trợ giãn cơ' },
      ],
    },
  ];

  const MODE_TO_EQUIPMENT = {
    one_dumbbell: ['dumbbell_1', 'chair', 'mat'],
    full_kit: ['dumbbell_1', 'dumbbell_2', 'barbell', 'chair', 'mat'],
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

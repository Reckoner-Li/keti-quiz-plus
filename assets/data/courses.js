/* ==========================================================================
   [数据] 内置科目注册表（window.KETI_COURSES）
   内容：把上面各科目的题库(QUIZ_DATA)与背知识(KNOWLEDGE_DATA)绑定成内置科目清单。
   修改方式：想新增一门内置科目，先在 assets/data/ 放入数据文件、在 index.html 引入，再在此处追加一项。
            （注意：不要轻易改动已有科目的 id 字段，否则会和已保存的 localStorage 进度脱钩。）
   ========================================================================== */
(function () {
  function emptyQuiz(name) {
    return {
      meta: {
        title: '公差 60⁺⁴⁰₀ · ' + name + ' 刷题题库', course: name, version: '0.1', generatedAt: '2026-12-19',
        total: 0, counts: {}, withExplain: 0, bySource: {}, sources: [], referenceDocs: [], revisions: [],
        dedupe: { rawTotal: 0, finalTotal: 0, removed: 0 }
      },
      categories: [], questions: []
    };
  }
  function emptyKnowledge(name) {
    return {
      meta: { title: '公差 60⁺⁴⁰₀ · 背知识清单（' + name + '）', version: '0.1', generatedAt: '2026-12-19', total: 0, byCategory: {}, note: '' },
      categories: [], cards: []
    };
  }
  var aiName = '人工智能与计算科学A';
  var mechName = '机械工程基础';
  window.KETI_COURSES = [
    {
      id: 'ai', name: aiName, builtin: true,
      questions: window.QUIZ_DATA || emptyQuiz(aiName),
      knowledge: window.KNOWLEDGE_DATA || emptyKnowledge(aiName)
    },
    {
      id: 'mech', name: mechName, builtin: true,
      questions: window.MECH_QUIZ_DATA || emptyQuiz(mechName),
      knowledge: window.MECH_KNOWLEDGE_DATA || emptyKnowledge(mechName)
    }
  ];
})();

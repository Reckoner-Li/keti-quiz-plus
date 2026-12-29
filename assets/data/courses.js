/* 科目清单：内置科目在这里登记；用户新建的科目另存在浏览器的 localStorage 里。
   以后给“机械工程基础”补题库和知识点，直接改 mech-questions.js 和 mech-knowledge.js。 */
(function () {
  function emptyQuiz(name) {
    return {
      meta: {
        title: '刻题 · ' + name + ' 刷题题库', course: name, version: '0.1', generatedAt: '2026-12-19',
        total: 0, counts: {}, withExplain: 0, bySource: {}, sources: [], referenceDocs: [], revisions: [],
        dedupe: { rawTotal: 0, finalTotal: 0, removed: 0 }
      },
      categories: [], questions: []
    };
  }
  function emptyKnowledge(name) {
    return {
      meta: { title: '刻题 · 背知识清单（' + name + '）', version: '0.1', generatedAt: '2026-12-19', total: 0, byCategory: {}, note: '' },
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

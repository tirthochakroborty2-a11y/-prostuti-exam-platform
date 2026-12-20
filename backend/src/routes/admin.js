const express = require("express");
const adminCtrl = require("../controllers/adminController");
const adminUserCtrl = require("../controllers/adminUserController");
const qCtrl = require("../controllers/questionController");
const exCtrl = require("../controllers/dynamicExamController");
const examFromBankCtrl = require("../controllers/examFromBankController");
const fCtrl = require("../controllers/adminFilterController");
const { authRequired, adminRequired } = require("../middleware/auth");

const router = express.Router();
router.use(authRequired, adminRequired);

router.get("/dashboard", adminCtrl.dashboard);
router.get("/users", adminUserCtrl.listUsersWithStats);
router.get("/users/:id", adminUserCtrl.getUserDetail);
router.put("/users/:id/block", adminCtrl.blockUser);
router.put("/users/:id/unblock", adminCtrl.unblockUser);
router.delete("/users/:id", adminCtrl.deleteUser);

router.get("/education-levels", fCtrl.listEducationLevels);
router.post("/classes", fCtrl.createClass);
router.put("/classes/:id", fCtrl.updateClass);
router.get("/groups", fCtrl.listAllGroups);
router.put("/groups/:id", fCtrl.updateGroup);
router.get("/subjects-full", fCtrl.listAllSubjects);

router.get("/class-groups", fCtrl.listClassGroups);
router.post("/class-groups", fCtrl.createClassGroup);
router.delete("/class-groups/:id", fCtrl.deleteClassGroup);

router.post("/subject-parts", fCtrl.createSubjectPart);
router.get("/subject-parts", fCtrl.listSubjectParts);
router.put("/subject-parts/:id", fCtrl.updateSubjectPart);
router.delete("/subject-parts/:id", fCtrl.deleteSubjectPart);

router.post("/subject-mappings", fCtrl.createSubjectMapping);
router.get("/subject-mappings", fCtrl.listSubjectMappings);
router.delete("/subject-mappings/:id", fCtrl.deleteSubjectMapping);

router.post("/chapters", qCtrl.createChapter);
router.get("/chapters", qCtrl.listChapters);
router.delete("/chapters/:id", qCtrl.deleteChapter);

router.post("/questions", qCtrl.createQuestion);
router.post("/questions/bulk", qCtrl.bulkImportQuestions);
router.get("/questions", qCtrl.listQuestions);
router.put("/questions/:id", qCtrl.updateQuestion);
router.delete("/questions/:id", qCtrl.deleteQuestion);

router.post("/exams/dynamic", exCtrl.createDynamicExam);
router.post("/exams/from-question-bank", examFromBankCtrl.createExamFromQuestionBank);
router.get("/exams", exCtrl.listAdminExams);
router.put("/exams/:id", exCtrl.updateExam);
router.delete("/exams/:id", exCtrl.deleteExam);
router.post("/exams/:id/publish-result", exCtrl.publishResult);

module.exports = router;

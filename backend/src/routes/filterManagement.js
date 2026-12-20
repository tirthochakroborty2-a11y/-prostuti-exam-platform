const express = require("express");
const ctrl = require("../controllers/filterManagementController");
const { authRequired, adminRequired } = require("../middleware/auth");

const router = express.Router();
router.use(authRequired, adminRequired);

// Levels
router.get("/levels", ctrl.listLevels);
router.post("/levels", ctrl.createLevel);
router.put("/levels/:id", ctrl.updateLevel);
router.delete("/levels/:id", ctrl.deleteLevel);

// Classes
router.get("/classes", ctrl.listClasses);
router.post("/classes", ctrl.createClass);
router.put("/classes/:id", ctrl.updateClass);
router.delete("/classes/:id", ctrl.deleteClass);

// Groups
router.get("/groups", ctrl.listGroups);
router.post("/groups", ctrl.createGroup);
router.put("/groups/:id", ctrl.updateGroup);
router.delete("/groups/:id", ctrl.deleteGroup);

// Class-Group mapping
router.get("/class-groups", ctrl.listClassGroups);
router.post("/class-groups", ctrl.createClassGroup);
router.delete("/class-groups/:id", ctrl.deleteClassGroup);

// Subjects
router.get("/subjects", ctrl.listSubjects);
router.post("/subjects", ctrl.createSubject);
router.put("/subjects/:id", ctrl.updateSubject);
router.delete("/subjects/:id", ctrl.deleteSubject);

// Subject mapping
router.get("/subject-mappings", ctrl.listSubjectMappings);
router.post("/subject-mappings", ctrl.createSubjectMapping);
router.delete("/subject-mappings/:id", ctrl.deleteSubjectMapping);

// Subject Parts (Paper)
router.get("/subject-parts", ctrl.listSubjectParts);
router.post("/subject-parts", ctrl.createSubjectPart);
router.put("/subject-parts/:id", ctrl.updateSubjectPart);
router.delete("/subject-parts/:id", ctrl.deleteSubjectPart);

// Chapters
router.get("/chapters", ctrl.listChapters);
router.post("/chapters", ctrl.createChapter);
router.put("/chapters/:id", ctrl.updateChapter);
router.delete("/chapters/:id", ctrl.deleteChapter);

module.exports = router;

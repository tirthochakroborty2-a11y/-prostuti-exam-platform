const express = require("express");
const ctrl = require("../controllers/filterController");
const { authRequired } = require("../middleware/auth");

const router = express.Router();

router.get("/classes", ctrl.getClasses);
router.get("/groups", ctrl.getGroups);
router.get("/subjects", ctrl.getSubjects);
router.get("/chapters", ctrl.getChapters);
router.get("/boards", ctrl.getBoards);
router.get("/years", ctrl.getYears);
router.get("/content-categories", ctrl.getContentCategories);

module.exports = router;

const express = require("express");
const ctrl = require("../controllers/advancedImportController");
const { authRequired, adminRequired } = require("../middleware/auth");

const router = express.Router();
router.use(authRequired, adminRequired);

router.post("/word", ctrl.importWord);
router.post("/pdf", ctrl.importPDF);
router.post("/ocr", ctrl.importOCR);

module.exports = router;

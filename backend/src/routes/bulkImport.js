const express = require("express");
const ctrl = require("../controllers/bulkImportController");
const { authRequired, adminRequired } = require("../middleware/auth");

const router = express.Router();
router.use(authRequired, adminRequired);

router.post("/excel-csv", ctrl.importExcelCSV);
router.post("/text", ctrl.importText);
router.post("/json", ctrl.importJSON);
router.post("/confirm", ctrl.confirmImport);
router.get("/history", ctrl.importHistory);

module.exports = router;

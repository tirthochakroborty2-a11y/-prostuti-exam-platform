const express = require("express");
const ctrl = require("../controllers/miscController");
const { authRequired, adminRequired } = require("../middleware/auth");

const router = express.Router();
router.use(authRequired, adminRequired);

router.get("/notices", ctrl.listAdminNotices);
router.post("/notices", ctrl.createNotice);
router.put("/notices/:id", ctrl.updateNotice);
router.delete("/notices/:id", ctrl.deleteNotice);

module.exports = router;

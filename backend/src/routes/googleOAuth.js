const express = require("express");
const ctrl = require("../controllers/googleOAuthController");

const router = express.Router();

// PUBLIC — no auth required
router.get("/google", ctrl.getGoogleAuthUrl);
router.get("/google/callback", ctrl.googleCallback);

module.exports = router;

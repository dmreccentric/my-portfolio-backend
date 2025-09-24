const express = require("express");
const {
  register,
  login,
  logout,
  me,
} = require("../controllers/authControllers");
const authMiddleware = require("../middlewares/authMiddleware");
const router = express.Router();

// Public
router.post("/register", register);
router.post("/login", login);

// Protected user endpoints
router.post("/logout", logout);
router.get("/me", authMiddleware, me);

module.exports = router;

const express = require("express");
const multer = require("multer");
const {
  createPost,
  getPosts,
  getPost,
  updatePost,
  deletePost,
} = require("../controllers/postControllers");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

// configure multer
const upload = multer({ storage: multer.memoryStorage() });
// (or diskStorage, then pipe to Cloudinary)

router.get("/", getPosts);
router.get("/:id", getPost);
router.post("/", authMiddleware, upload.single("image"), createPost);
router.put("/:id", authMiddleware, upload.single("image"), updatePost);
router.delete("/:id", authMiddleware, deletePost);

module.exports = router;

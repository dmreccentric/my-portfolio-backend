const express = require("express");
const {
  createProject,
  updateProject,
  getProjects,
  getProjectBySlug,
  addBlock,
  updateBlock,
  removeBlock,
} = require("../controllers/projectController");

const Project = require("../models/Project");
const upload = require("../middlewares/upload");

const router = express.Router();

// Get all projects
router.get("/", getProjects);

// Get project by slug
router.get("/slug/:slug", getProjectBySlug);

// Get project by id
router.get("/:id", async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });
    }
    res.json({ success: true, project });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ✅ Create project (support main + block images)
router.post(
  "/",
  upload.fields([
    { name: "image", maxCount: 1 }, // project main image
    { name: "blockImages", maxCount: 10 }, // content block images
  ]),
  createProject
);

// ✅ Update project (support main + block images)
router.put(
  "/:id",
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "blockImages", maxCount: 10 },
  ]),
  updateProject
);

// Delete project
router.delete("/:id", async (req, res) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });
    }
    res.json({ success: true, message: "Project deleted" });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Failed to delete project" });
  }
});

// Blocks (each block may have its own image upload)
router.post("/:id/blocks", upload.single("image"), addBlock);
router.put("/:id/blocks/:blockId", upload.single("image"), updateBlock);
router.delete("/:id/blocks/:blockId", removeBlock);

module.exports = router;

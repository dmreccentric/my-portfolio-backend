const Project = require("../models/Project");
const slugify = require("slugify");
const cloudinary = require("cloudinary").v2;

// ✅ configure cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ========== CREATE PROJECT ==========
const createProject = async (req, res) => {
  try {
    let {
      title,
      subtitle,
      shortDescription,
      technologies,
      githubLink,
      liveDemo,
      contentBlocks,
    } = req.body;

    // ✅ Parse blocks if JSON string
    if (typeof contentBlocks === "string") {
      contentBlocks = JSON.parse(contentBlocks);
    }

    if (!title || !subtitle || !shortDescription) {
      return res
        .status(400)
        .json({ success: false, message: "Missing Required Fields" });
    }

    // ✅ Handle main image upload
    let imageUrl = null;
    if (req.files && req.files.image) {
      const uploadRes = await cloudinary.uploader.upload(
        req.files.image[0].path,
        { folder: "projects" }
      );
      imageUrl = uploadRes.secure_url;
    }

    // ✅ Handle block images
    if (req.files && req.files.blockImages) {
      req.files.blockImages.forEach((file, idx) => {
        if (contentBlocks[idx] && contentBlocks[idx].type === "image") {
          contentBlocks[idx].value = file.path
            ? file.path
            : file.secure_url || file.url;
        }
      });
    }

    const slug = slugify(title, { lower: true, strict: true });

    const project = await Project.create({
      title,
      subtitle,
      shortDescription,
      image: imageUrl,
      slug,
      contentBlocks: contentBlocks || [],
      technologies,
      githubLink,
      liveDemo,
    });

    res
      .status(201)
      .json({ success: true, message: "Project Created", project });
  } catch (error) {
    console.log("❌ Error creating Project:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// ========== UPDATE PROJECT ==========
const updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    let {
      title,
      subtitle,
      shortDescription,
      technologies,
      githubLink,
      liveDemo,
      contentBlocks,
    } = req.body;

    const project = await Project.findById(id);
    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });
    }

    // ✅ Update slug if title changes
    if (title && title !== project.title) {
      project.slug = slugify(title, { lower: true, strict: true });
      project.title = title;
    }

    if (subtitle) project.subtitle = subtitle;
    if (shortDescription) project.shortDescription = shortDescription;

    if (technologies) {
      project.technologies = Array.isArray(technologies)
        ? technologies
        : JSON.parse(technologies);
    }
    if (githubLink) project.githubLink = githubLink;
    if (liveDemo) project.liveDemo = liveDemo;

    // ✅ Handle main image upload
    if (req.files && req.files.image && req.files.image[0]) {
      const uploadRes = await cloudinary.uploader.upload(
        req.files.image[0].path,
        { folder: "projects" }
      );
      project.image = uploadRes.secure_url;
    }

    // ✅ Handle content blocks
    if (contentBlocks) {
      let parsedBlocks = [];
      try {
        parsedBlocks = JSON.parse(contentBlocks);
      } catch (err) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid contentBlocks JSON" });
      }

      // Attach block images (in order)
      let blockImageIndex = 0;
      for (let i = 0; i < parsedBlocks.length; i++) {
        if (parsedBlocks[i].type === "image" && parsedBlocks[i].value === "") {
          if (
            req.files &&
            req.files.blockImages &&
            req.files.blockImages[blockImageIndex]
          ) {
            const uploadRes = await cloudinary.uploader.upload(
              req.files.blockImages[blockImageIndex].path,
              { folder: "project-blocks" }
            );
            parsedBlocks[i].value = uploadRes.secure_url;
            blockImageIndex++;
          }
        }
      }

      project.contentBlocks = parsedBlocks;
    }

    await project.save();
    res.json({ success: true, project });
  } catch (error) {
    console.log("Updating failed", error);
    res.status(500).json({ success: false, message: "Failed to Update" });
  }
};

// ========== GET ALL PROJECTS ==========
const getProjects = async (req, res) => {
  try {
    const projects = await Project.find();
    res.status(200).json({ success: true, projects, NBHits: projects.length });
  } catch (error) {
    console.error("❌ Error fetching projects:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ========== GET BY SLUG ==========
const getProjectBySlug = async (req, res) => {
  try {
    const project = await Project.findOne({ slug: req.params.slug });
    if (!project)
      return res
        .status(404)
        .json({ success: false, message: "Failed to Fetch Project" });
    res.json({ success: true, project });
  } catch (error) {
    console.error("❌ Error fetching project:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ========== BLOCKS ==========
const addBlock = async (req, res) => {
  try {
    const { type, value } = req.body;

    const project = await Project.findById(req.params.id);
    if (!project)
      return res
        .status(404)
        .json({ message: "Failed To Find Project", success: false });

    let finalValue = value;

    if (type === "image" && req.file) {
      const uploadRes = await cloudinary.uploader.upload(req.file.path, {
        folder: "project-blocks",
      });
      finalValue = uploadRes.secure_url;
    }

    project.contentBlocks.push({ type, value: finalValue });
    await project.save();

    res.json({ success: true, project });
  } catch (error) {
    console.error("❌ Error adding block:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const updateBlock = async (req, res) => {
  try {
    const { blockId } = req.params;
    const { type, value } = req.body;

    const project = await Project.findById(req.params.id);
    if (!project)
      return res
        .status(404)
        .json({ success: false, message: "Failed To Fetch Block" });

    const block = project.contentBlocks.id(blockId);
    if (!block)
      return res
        .status(404)
        .json({ success: false, message: "Failed To Fetch Block" });

    block.type = type || block.type;

    if (type === "image" && req.file) {
      const uploadRes = await cloudinary.uploader.upload(req.file.path, {
        folder: "project-blocks",
      });
      block.value = uploadRes.secure_url;
    } else {
      block.value = value || block.value;
    }

    await project.save();
    res.json({ success: true, project });
  } catch (error) {
    console.error("❌ Error updating block:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const removeBlock = async (req, res) => {
  try {
    const { blockId } = req.params;

    const project = await Project.findById(req.params.id);
    if (!project)
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });

    const block = project.contentBlocks.id(blockId);
    if (!block)
      return res
        .status(404)
        .json({ success: false, message: "Block Not Found" });

    block.remove();
    await project.save();

    res.json({ success: true, project });
  } catch (error) {
    console.error("❌ Error Deleting block:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = {
  createProject,
  updateProject,
  getProjects,
  getProjectBySlug,
  addBlock,
  updateBlock,
  removeBlock,
};

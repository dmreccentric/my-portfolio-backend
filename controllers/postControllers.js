const Post = require("../models/Post");
const cloudinary = require("cloudinary").v2;
const streamifier = require("streamifier");

// Helper: upload file buffer to Cloudinary
const uploadToCloudinary = (fileBuffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "posts" },
      (error, result) => {
        if (error) reject(error);
        else resolve(result.secure_url);
      }
    );
    streamifier.createReadStream(fileBuffer).pipe(stream);
  });
};

// Create Post
const createPost = async (req, res) => {
  try {
    let imageUrl = "";

    if (req.file) {
      imageUrl = await uploadToCloudinary(req.file.buffer);
    }

    const post = await Post.create({
      title: req.body.title,
      body: req.body.body,
      subtitle: req.body.subtitle,
      author: req.user.id,
      image: imageUrl,
    });

    res.status(201).json(post);
  } catch (err) {
    console.error("❌ Failed to create post:", err);
    res.status(400).json({ message: err.message });
  }
};

// Update Post
const updatePost = async (req, res) => {
  try {
    let imageUrl = null;

    if (req.file) {
      imageUrl = await uploadToCloudinary(req.file.buffer);
    }

    const updateData = {
      title: req.body.title,
      body: req.body.body,
      subtitle: req.body.subtitle,
    };

    if (imageUrl) updateData.image = imageUrl;

    const post = await Post.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
    });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    res.json(post);
  } catch (err) {
    console.error("❌ Failed to update post:", err);
    res.status(400).json({ message: err.message });
  }
};

const getPosts = async (req, res) => {
  const posts = await Post.find().populate("author", "username");
  res.json(posts);
};

const getPost = async (req, res) => {
  const post = await Post.findById(req.params.id).populate(
    "author",
    "username"
  );
  res.json(post);
};

const deletePost = async (req, res) => {
  await Post.findByIdAndDelete(req.params.id);
  res.json({ message: "Post deleted" });
};

module.exports = { createPost, getPosts, getPost, updatePost, deletePost };

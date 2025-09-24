const mongoose = require("mongoose");

const contentBlockSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["paragraph", "image", "heading", "list"],
      required: true,
    },
    value: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { _id: true }
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    subtitle: { type: String },
    shortDescription: { type: String, required: true },
    image: { type: String, required: true },
    date: { type: Date, default: Date.now },
    slug: { type: String, unique: true },
    contentBlocks: [contentBlockSchema],
    technologies: [String],
    githubLink: String,
    liveDemo: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Project", projectSchema);

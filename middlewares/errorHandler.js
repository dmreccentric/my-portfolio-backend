const { StatusCodes } = require("http-status-codes");

// Custom error handler middleware
const errorHandler = (err, req, res, next) => {
  console.error("❌ Error:", err);

  let statusCode = err.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
  let message = err.message || "Something went wrong, please try again later";

  // Handle Mongoose validation errors
  if (err.name === "ValidationError") {
    statusCode = StatusCodes.BAD_REQUEST;
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(", ");
  }

  // Handle duplicate key error (like unique email/username)
  if (err.code && err.code === 11000) {
    statusCode = StatusCodes.BAD_REQUEST;
    const field = Object.keys(err.keyValue);
    message = `Duplicate value for field: ${field}. Please use another value.`;
  }

  // Handle CastError (invalid MongoDB ObjectId)
  if (err.name === "CastError") {
    statusCode = StatusCodes.NOT_FOUND;
    message = `No item found with id: ${err.value}`;
  }

  res.status(statusCode).json({
    success: false,
    message,
    // Only send stack trace in development
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

module.exports = errorHandler;

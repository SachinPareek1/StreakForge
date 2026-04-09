const mongoose = require("mongoose");

/**
 * Validate that a string is a valid MongoDB ObjectId.
 * @param {string} id
 * @returns {boolean}
 */
function isValidObjectId(id) {
  return typeof id === "string" && mongoose.isValidObjectId(id);
}

/**
 * Express middleware to validate :id route param as ObjectId.
 */
function validateParamId(req, res, next) {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid ID format" });
  }
  next();
}

/**
 * Sanitize user input before injecting into AI prompts.
 * Strips control characters and wraps in delimiters.
 */
function sanitizeForPrompt(input, maxLength = 500) {
  if (typeof input !== "string") return "";
  return input
    .replace(/[\x00-\x1F\x7F]/g, "") // Remove control characters
    .replace(/```/g, "'''")           // Prevent markdown code block injection
    .slice(0, maxLength)
    .trim();
}

module.exports = { isValidObjectId, validateParamId, sanitizeForPrompt };

function errorHandler(err, req, res, next) {
  console.error("Error:", err);
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  return res.status(status).json({
    success: false,
    message: err.message || "Internal server error",
    errors: err.errors || [],
  });
}

module.exports = errorHandler;

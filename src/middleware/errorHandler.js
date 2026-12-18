// Convert application and unexpected errors into consistent API responses.
export function errorHandler(error, req, res, next) {
  const status = error.status || 500;
  if (req.accepts(["html", "json"]) === "html") {
    return res.status(status).render("pages/error", {
      title: "Something went wrong",
      message: error.message || "Unexpected error",
      status,
    });
  }
  return res.status(status).json({
    success: false,
    message: status === 500 ? "An unexpected error occurred" : error.message,
    error: { code: error.code || "SERVER_ERROR" },
  });
}

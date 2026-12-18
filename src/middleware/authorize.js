// Restrict a route to one or more permitted roles.
export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user)
      return res.status(401).json({
        success: false,
        message: "Authentication required",
        error: { code: "AUTH_REQUIRED" },
      });
    if (!roles.includes(req.user.role))
      return res.status(403).json({
        success: false,
        message: "Permission denied",
        error: { code: "PERMISSION_DENIED" },
      });
    return next();
  };
}

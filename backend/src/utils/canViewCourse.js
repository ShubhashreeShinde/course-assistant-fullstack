// Draft courses are visible only to their owner and to admins.
module.exports = function canViewCourse(course, req) {
  if (course.status !== "draft" || req.userRole === "admin") return true;
  return Boolean(req.userId && course.facultyId && String(course.facultyId) === req.userId);
};
